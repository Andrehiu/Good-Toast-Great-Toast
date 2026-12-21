// Waffle's numbers. PLACEHOLDERS for the owner to approve; none touch money or timers.
import type { RegularId } from '../../game/types';

export const NAME = 'Waffle';
/** Seconds the ears stay up waiting for a second tap. */
export const EARS_WINDOW = 3;
/** Seconds Waffle purrs. */
export const PURR_SECONDS = 4;
/** Chance a leaving regular asks about Waffle. */
export const ASK_CHANCE = 0.3;
/** Seconds a regular's line stays on screen. */
export const LINE_SECONDS = 4;
/** Hearts shown per purr. */
export const HEARTS = 3;

// PLACEHOLDER dialogue, owner approves the words.
export const CAT_LINES: Record<RegularId, string> = {
  fox: 'Is Waffle awake? I only have a minute.',
  owl: 'How is Waffle? I brought a treat for her.',
  panda: 'Waffle has the best seat in the café.',
};
