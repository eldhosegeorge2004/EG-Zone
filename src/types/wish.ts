export type OrnamentColor = 'crimson' | 'forest' | 'gold' | 'icy' | 'pearl';
export type OrnamentStyle = 'glossy' | 'matte';

export interface WishReply {
  id: string;
  wishId: string;
  senderName: string;
  message: string;
  createdAt: string;
}

export interface WishRecord {
  id: string;
  slug: string;
  senderName: string;
  isAnonymous: boolean;
  recipientName?: string | null;
  message: string;
  tag: string;
  color: OrnamentColor;
  style: OrnamentStyle;
  posX: number; // percentage 0..100 inside tree canopy
  posY: number; // percentage 0..100 inside tree canopy
  unlockAt: string; // ISO 8601 UTC timestamp
  recoveryHint?: string | null;
  viewCount: number;
  createdAt: string;
  replies: WishReply[];
}

/**
 * Public tree ornament payload for `/christmas-wish-tree`.
 * Never exposes `slug`, `message`, or `replies` so only people with the shared
 * secret link can open or read a wish.
 */
export interface PublicTreeOrnament {
  id: string;
  senderName: string;
  isAnonymous: boolean;
  recipientName?: string | null;
  tag: string;
  color: OrnamentColor;
  style: OrnamentStyle;
  posX: number;
  posY: number;
  unlockAt: string;
  isLocked: boolean;
  viewCount: number;
  createdAt: string;
}

/**
 * Full wish payload returned ONLY to the creator on creation or to a visitor
 * who already possesses the secret `/wish/[slug]` link.
 * When `isLocked` is true, `message` and `replies` are omitted by the server.
 */
export interface PublicWish extends PublicTreeOrnament {
  slug: string;
  message: string | null;
  replies: WishReply[];
}

export interface CreateWishInput {
  senderName?: string;
  isAnonymous?: boolean;
  recipientName?: string;
  message: string;
  tag?: string;
  color: OrnamentColor;
  style: OrnamentStyle;
  recoveryHint?: string;
  unlockAt?: string;
}
