/** Puerto de tiempo: el dominio nunca invoca new Date() directamente. */
export interface Clock {
  now(): Date;
}
