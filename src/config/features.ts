/**
 * Feature switches. Flip a value and redeploy to turn a feature on or off;
 * the code behind it stays in place.
 */
export const FEATURES = {
  /** Bookmarks on course cards, the Saved link and the #/saved page. Off for now. */
  savedCourses: false,
} as const
