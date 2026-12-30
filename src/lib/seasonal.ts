/**
 * Seasonal feature toggle for the Christmas Wish Tree.
 *
 * - Set `WISH_TREE_TEMPORARILY_DISABLED` to `false` when you want it to
 *   automatically appear every December (month index 11).
 * - While `true`, the Wish Tree stays hidden from navigation, sitemap,
 *   and displays a friendly "Back in December" notice.
 */
export const WISH_TREE_TEMPORARILY_DISABLED = true;

export function isDecember(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

export function isWishTreeAvailable(date: Date = new Date()): boolean {
  if (WISH_TREE_TEMPORARILY_DISABLED) return false;
  return isDecember(date);
}
