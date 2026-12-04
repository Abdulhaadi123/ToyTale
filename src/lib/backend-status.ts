/**
 * Which parts of the shop are served by Firebase. The admin shows what is still demo data in the browser while the
 * backend is being connected; once everything is true the notice disappears by itself.
 */
export const BACKEND_CONNECTED = {
  login: true,
  products: false,
  orders: false,
  reviews: false,
  coupons: false,
} as const;

export function notConnectedYet(c: Record<string, boolean>): string[] {
  return Object.entries(c)
    .filter(([, on]) => !on)
    .map(([name]) => name);
}
