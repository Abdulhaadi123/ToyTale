/**
 * How long the cached product, settings, category and page-text lists may be reused before they are read again. Saving
 * in the admin (and every order) refreshes them at once; this is only the safety net for changes made outside the
 * website, for example by hand in the Firebase console.
 */
export const CACHE_SECONDS = 300;
