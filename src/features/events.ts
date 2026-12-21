// Game events for features. The game loop emits; features listen. No behaviour of the game depends on it.
export type FeatureEvent = 'dayStart' | 'dayEnd' | 'customerServed' | 'customerLeft' | 'tick';
type Cb = (arg?: unknown) => void;

const listeners = new Map<FeatureEvent, Cb[]>();

export const on = (event: FeatureEvent, cb: Cb): void => {
  listeners.set(event, [...(listeners.get(event) ?? []), cb]);
};
export const emit = (event: FeatureEvent, arg?: unknown): void => {
  for (const cb of listeners.get(event) ?? []) cb(arg);
};
