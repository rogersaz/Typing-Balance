import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };
const rateLimitWindowMs = 60_000;
const maxAttemptsPerWindow = 5;
const maximumScoreByLevel: Record<number, number> = {
  1: 600,
  2: 1800,
  3: 1200,
};
const gameModes = new Set(["focus", "falling"]);

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

function getClientAddress(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || req.headers.get("x-real-ip")
    || "unknown";
}

async function hashClientIdentifier(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 2048) return jsonResponse({ error: "Request is too large" }, 413);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) throw new Error("Missing server configuration");

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const clientHash = await hashClientIdentifier(
      `${getClientAddress(req)}:${serviceRoleKey}`,
    );
    const now = new Date();
    const { data: limit, error: limitReadError } = await supabase
      .from("score_submission_limits")
      .select("window_started_at, attempt_count")
      .eq("client_hash", clientHash)
      .maybeSingle();

    if (limitReadError) throw limitReadError;

    const windowExpired = !limit
      || now.getTime() - new Date(limit.window_started_at).getTime() >= rateLimitWindowMs;
    const nextCount = windowExpired ? 1 : limit.attempt_count + 1;

    const { error: limitWriteError } = await supabase
      .from("score_submission_limits")
      .upsert({
        client_hash: clientHash,
        window_started_at: windowExpired ? now.toISOString() : limit.window_started_at,
        attempt_count: nextCount,
        updated_at: now.toISOString(),
      });

    if (limitWriteError) throw limitWriteError;
    if (nextCount > maxAttemptsPerWindow) {
      return new Response(
        JSON.stringify({ error: "Too many submissions. Please wait one minute and try again." }),
        { status: 429, headers: { ...jsonHeaders, "Retry-After": "60" } },
      );
    }

    const body = await req.json();
    const name = typeof body.name === "string"
      ? body.name.replace(/[\u0000-\u001F\u007F]/g, "").trim()
      : "";
    const level = body.level;
    const score = body.score;
    const durationMs = body.duration_ms;
    const gameMode = body.game_mode ?? "focus";

    if (name.length < 1 || name.length > 12) {
      return jsonResponse({ error: "Name must be between 1 and 12 characters" }, 400);
    }
    if (!Number.isInteger(level) || !(level in maximumScoreByLevel)) {
      return jsonResponse({ error: "Invalid level" }, 400);
    }
    if (!Number.isInteger(score) || score < 0 || score > maximumScoreByLevel[level]) {
      return jsonResponse({ error: "Invalid score" }, 400);
    }
    if (typeof gameMode !== "string" || !gameModes.has(gameMode)) {
      return jsonResponse({ error: "Invalid game mode" }, 400);
    }
    const minimumDurationMs = gameMode === "falling" ? 3_000 : 55_000;
    if (!Number.isFinite(durationMs) || durationMs < minimumDurationMs || durationMs > 300_000) {
      return jsonResponse({ error: "Invalid game duration" }, 400);
    }

    const { data, error } = await supabase
      .from("scores")
      .insert({ name, level, score, game_mode: gameMode })
      .select("name, level, score, game_mode, created_at")
      .single();

    if (error) throw error;
    return jsonResponse({ success: true, data }, 200);
  } catch (error) {
    console.error("Score submission failed", error);
    return jsonResponse({ error: "Score could not be saved" }, 500);
  }
});
