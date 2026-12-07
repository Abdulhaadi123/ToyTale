/**
 * Joining the toys a browser has saved with the toys saved on the customer's account. The account list is the one that
 * lasts, so a toy saved in either place ends up in both. Nothing is saved again when both lists already agree: every save
 * is a write to the database.
 */
export interface WishlistMerge {
  /** Every toy from both lists, this browser's order first. */
  all: string[];
  /** This browser's list is missing toys that the account had, so the browser's list has to change. */
  changesBrowser: boolean;
  /** The account's list is missing toys that this browser had, so the account has to be saved. */
  changesAccount: boolean;
}

export function mergeWishlists(browser: readonly string[], account: readonly string[]): WishlistMerge {
  const all = [...new Set([...browser, ...account])];
  return {
    all,
    changesBrowser: all.length !== browser.length,
    changesAccount: all.length !== account.length,
  };
}
