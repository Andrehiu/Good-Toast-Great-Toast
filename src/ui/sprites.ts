// Sprites come from the art kit (src/art). The UI asks for them by name.
import { sprites, customerSprite as artCustomer, type SpriteName } from '../art';
import type { Animal, Mood, RegularId } from '../game/types';

export type { SpriteName };
export const sprite = (name: SpriteName): string => sprites[name];
export const customerSprite = (a: Animal | RegularId, m: Mood): string => artCustomer(a, m);
export const eggSprite = (stage: 'runny' | 'ready' | 'crispy' | 'burnt'): string => sprites[`egg-${stage === 'runny' ? 'frying' : stage}`];

// Inlined SVG data URLs contain quotes, so these helpers quote with &quot; to sit safely inside an HTML style="..." attribute.
/** CSS for a sprite used as a background. */
export const bg = (name: SpriteName, size = '100% 100%'): string => `background:url(&quot;${sprites[name]}&quot;) center/${size} no-repeat`;

/** CSS mask that cuts an element to the shape of a sprite (used to tint the bread). */
export const mask = (name: SpriteName): string => `-webkit-mask:url(&quot;${sprites[name]}&quot;) center/100% 100% no-repeat;mask:url(&quot;${sprites[name]}&quot;) center/100% 100% no-repeat`;
