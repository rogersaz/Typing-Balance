export type GameMode = 'focus' | 'falling';

export const GAME_LEVELS = {
  1: {
    keys: ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b'],
    correctPoints: 1,
    incorrectPoints: -2,
    name: 'Left Hand Basic',
    shortName: 'Left hand',
    description: 'Build control and accuracy with the left side of the keyboard.'
  },
  2: {
    keys: ['1', '2', '3', '4', '5', '!', '@', '#', '$', '%'],
    correctPoints: 3,
    incorrectPoints: -3,
    name: 'Numbers & Symbols',
    shortName: 'Symbols',
    description: 'Sharpen number-row speed and confident Shift-key combinations.',
    requiresShift: ['!', '@', '#', '$', '%']
  },
  3: {
    keys: ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', 'n', 'm'],
    correctPoints: 2,
    incorrectPoints: -2,
    name: 'Full Keyboard',
    shortName: 'Full board',
    description: 'Bring both hands together for a complete keyboard challenge.'
  }
};
