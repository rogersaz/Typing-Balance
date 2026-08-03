-- The service role already bypasses RLS, but this explicit policy documents
-- the table's intended access model and keeps the security advisor quiet.
create policy "Service role manages score submission limits"
on public.score_submission_limits
for all
to service_role
using (true)
with check (true);
