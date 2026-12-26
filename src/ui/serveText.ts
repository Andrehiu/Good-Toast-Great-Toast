// Words shown when a plate reaches a customer. Pure, so they can be tested without a screen.
import type { Customer } from '../game/types';

/** An order is paid once, with its last toast. Until then say what is left instead of a payout of $0.00. */
export const serveText = (label: string, pay: number, left: number): string =>
  left > 0 ? `${label} · ${left} more to go` : `${label} +$${pay.toFixed(2)}`;

/** Why a customer did not take a plate. */
export const serveRefusal = (state: Customer['state'] | undefined): string =>
  state === 'talking' ? 'Accept the order first' : 'This customer is leaving';
