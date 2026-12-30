import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { supabase } from '@/lib/supabase';
import type {
  CreateWishInput,
  OrnamentColor,
  OrnamentStyle,
  PublicTreeOrnament,
  PublicWish,
  WishRecord,
  WishReply,
} from '@/types/wish';

const LOCAL_STORE_PATH = path.join(process.cwd(), '.data', 'christmas-wishes.json');

const SEED_WISHES: WishRecord[] = [
  {
    id: 'seed-1',
    slug: 'starlight-hopes',
    senderName: 'Clara',
    isAnonymous: false,
    recipientName: 'Everyone reading this',
    message:
      'May your winter nights be warm, your coffee never go cold, and every quiet dream you carried through this year bloom in the next.',
    tag: '2027 Hopes',
    color: 'crimson',
    style: 'glossy',
    posX: 48,
    posY: 26,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 14,
    createdAt: '2026-12-01T18:30:00.000Z',
    replies: [
      {
        id: 'seed-reply-1',
        wishId: 'seed-1',
        senderName: 'Julian',
        message: 'Thank you Clara! Wishing you the brightest Christmas morning.',
        createdAt: '2026-12-02T10:15:00.000Z',
      },
    ],
  },
  {
    id: 'seed-2',
    slug: 'evergreen-peace',
    senderName: 'Anonymous',
    isAnonymous: true,
    recipientName: 'Mom & Dad',
    message:
      'Thank you for being my steady harbor in every storm. I cannot wait to be home around the table on Christmas morning.',
    tag: 'Family',
    color: 'gold',
    style: 'glossy',
    posX: 39,
    posY: 42,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 9,
    createdAt: '2026-12-02T14:20:00.000Z',
    replies: [],
  },
  {
    id: 'seed-3',
    slug: 'winter-lantern',
    senderName: 'Mateo',
    isAnonymous: false,
    recipientName: 'Sofia',
    message:
      'Here is to another year of late-night walks, shared playlists, and laughing until our ribs hurt. Merry Christmas!',
    tag: 'Friendship',
    color: 'icy',
    style: 'matte',
    posX: 61,
    posY: 45,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 7,
    createdAt: '2026-12-03T20:05:00.000Z',
    replies: [],
  },
  {
    id: 'seed-4',
    slug: 'pinecone-gratitude',
    senderName: 'Nadia',
    isAnonymous: false,
    recipientName: null,
    message:
      'Grateful for small mercies, unexpected kindnesses from strangers, and the courage to start fresh.',
    tag: 'Gratitude',
    color: 'forest',
    style: 'matte',
    posX: 33,
    posY: 61,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 11,
    createdAt: '2026-12-04T09:45:00.000Z',
    replies: [],
  },
  {
    id: 'seed-5',
    slug: 'snowfall-promise',
    senderName: 'Liam',
    isAnonymous: false,
    recipientName: 'My Future Self',
    message:
      'Remember how hard you worked to get here. Take a deep breath, enjoy the lights, and be gentle with yourself.',
    tag: 'Self',
    color: 'pearl',
    style: 'glossy',
    posX: 54,
    posY: 59,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 5,
    createdAt: '2026-12-05T21:10:00.000Z',
    replies: [],
  },
  {
    id: 'seed-6',
    slug: 'crimson-hearth',
    senderName: 'Elena',
    isAnonymous: false,
    recipientName: 'The Whole Crew',
    message:
      'No matter how far apart our cities are this December, we are looking at the same winter sky. Love you all!',
    tag: 'Love',
    color: 'crimson',
    style: 'matte',
    posX: 68,
    posY: 67,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 8,
    createdAt: '2026-12-06T16:40:00.000Z',
    replies: [],
  },
  {
    id: 'seed-7',
    slug: 'gilded-bough',
    senderName: 'Anonymous',
    isAnonymous: true,
    recipientName: 'A',
    message:
      'I still keep the ticket stub from last December. Wishing you a season full of quiet magic.',
    tag: 'Love',
    color: 'gold',
    style: 'matte',
    posX: 27,
    posY: 74,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 12,
    createdAt: '2026-12-07T11:00:00.000Z',
    replies: [],
  },
  {
    id: 'seed-8',
    slug: 'frost-bells',
    senderName: 'Sora',
    isAnonymous: false,
    recipientName: null,
    message:
      'May peace find every tired heart this Christmas Eve, and may the new year bring gentle mornings.',
    tag: 'Holiday Wish',
    color: 'icy',
    style: 'glossy',
    posX: 46,
    posY: 75,
    unlockAt: '2026-12-25T00:00:00.000Z',
    viewCount: 6,
    createdAt: '2026-12-07T22:30:00.000Z',
    replies: [],
  },
];

let memoryFallbackStore: WishRecord[] | null = null;

function getDefaultUnlockIso(): string {
  const now = new Date();
  const year = now.getUTCMonth() === 11 && now.getUTCDate() > 25 ? now.getUTCFullYear() + 1 : now.getUTCFullYear();
  return new Date(Date.UTC(year, 11, 25, 0, 0, 0, 0)).toISOString();
}

export function isWishUnlocked(wish: Pick<WishRecord, 'unlockAt'>, previewMode = false): boolean {
  if (previewMode) return true;
  const unlockMs = Date.parse(wish.unlockAt);
  if (Number.isNaN(unlockMs)) return false;
  return Date.now() >= unlockMs;
}

export function toTreeOrnament(wish: WishRecord, previewMode = false): PublicTreeOrnament {
  const unlocked = isWishUnlocked(wish, previewMode);
  return {
    id: wish.id,
    senderName: wish.isAnonymous ? 'Anonymous' : wish.senderName,
    isAnonymous: wish.isAnonymous,
    recipientName: wish.recipientName ?? null,
    tag: wish.tag,
    color: wish.color,
    style: wish.style,
    posX: wish.posX,
    posY: wish.posY,
    unlockAt: wish.unlockAt,
    isLocked: !unlocked,
    viewCount: wish.viewCount,
    createdAt: wish.createdAt,
  };
}

export function toPublicWish(wish: WishRecord, previewMode = false): PublicWish {
  const unlocked = isWishUnlocked(wish, previewMode);
  return {
    id: wish.id,
    slug: wish.slug,
    senderName: wish.isAnonymous ? 'Anonymous' : wish.senderName,
    isAnonymous: wish.isAnonymous,
    recipientName: wish.recipientName ?? null,
    message: unlocked ? wish.message : null,
    tag: wish.tag,
    color: wish.color,
    style: wish.style,
    posX: wish.posX,
    posY: wish.posY,
    unlockAt: wish.unlockAt,
    isLocked: !unlocked,
    viewCount: wish.viewCount,
    createdAt: wish.createdAt,
    replies: unlocked ? wish.replies : [],
  };
}

function generateSlug(): string {
  return `wish-${crypto.randomBytes(5).toString('base64url').toLowerCase()}`;
}

/**
 * Generates coordinates inside a triangular evergreen canopy so ornaments hang
 * naturally on branches without clustering in one spot.
 */
function pickTreePosition(existing: Pick<WishRecord, 'posX' | 'posY'>[]): { posX: number; posY: number } {
  let best = { posX: 50, posY: 55 };
  let bestMinDist = -1;

  for (let attempt = 0; attempt < 28; attempt++) {
    // Y between 18% (near top) and 80% (lower boughs)
    const posY = 18 + Math.random() * 62;
    // Triangle width widens as Y increases
    const t = (posY - 14) / 70; // ~0.05 to 0.94
    const halfSpread = 6 + t * 28; // 7.5% at top -> 32% at bottom
    const posX = 50 + (Math.random() * 2 - 1) * halfSpread;

    let minDist = Infinity;
    for (const item of existing) {
      const dx = item.posX - posX;
      const dy = item.posY - posY;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) minDist = dist;
    }

    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      best = {
        posX: Math.round(posX * 10) / 10,
        posY: Math.round(posY * 10) / 10,
      };
    }
  }

  return best;
}

async function readLocalStore(): Promise<WishRecord[]> {
  if (memoryFallbackStore) return memoryFallbackStore;
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as WishRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      memoryFallbackStore = parsed;
      return parsed;
    }
  } catch {
    // File does not exist yet — initialize with curated seed wishes
  }

  memoryFallbackStore = [...SEED_WISHES];
  await writeLocalStore(memoryFallbackStore);
  return memoryFallbackStore;
}

async function writeLocalStore(wishes: WishRecord[]): Promise<void> {
  memoryFallbackStore = wishes;
  try {
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(wishes, null, 2), 'utf8');
  } catch {
    // Ignore filesystem errors in read-only serverless environments
  }
}

function mapSupabaseRow(row: Record<string, unknown>, replies: WishReply[] = []): WishRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    senderName: String(row.sender_name || 'Anonymous'),
    isAnonymous: Boolean(row.is_anonymous),
    recipientName: row.recipient_name ? String(row.recipient_name) : null,
    message: String(row.message || ''),
    tag: String(row.tag || 'Holiday Wish'),
    color: (row.color as OrnamentColor) || 'crimson',
    style: (row.style as OrnamentStyle) || 'glossy',
    posX: Number(row.pos_x ?? 50),
    posY: Number(row.pos_y ?? 50),
    unlockAt: String(row.unlock_at || getDefaultUnlockIso()),
    recoveryHint: row.recovery_hint ? String(row.recovery_hint) : null,
    viewCount: Number(row.view_count ?? 0),
    createdAt: String(row.created_at || new Date().toISOString()),
    replies,
  };
}

export async function listWishes(previewMode = false): Promise<{ wishes: PublicTreeOrnament[]; storage: 'supabase' | 'local' }> {
  try {
    const { data, error } = await supabase
      .from('christmas_wishes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(120);

    if (!error && data) {
      const wishes = data.map((row) => toTreeOrnament(mapSupabaseRow(row), previewMode));
      return { wishes, storage: 'supabase' };
    }
  } catch {
    // Fallback to local store
  }

  const local = await readLocalStore();
  const sorted = [...local].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return {
    wishes: sorted.map((w) => toTreeOrnament(w, previewMode)),
    storage: 'local',
  };
}

export async function getWishBySlug(
  slug: string,
  previewMode = false,
  incrementView = false
): Promise<PublicWish | null> {
  try {
    const { data, error } = await supabase
      .from('christmas_wishes')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      let viewCount = Number(data.view_count ?? 0);
      if (incrementView) {
        viewCount += 1;
        await supabase
          .from('christmas_wishes')
          .update({ view_count: viewCount })
          .eq('id', data.id);
      }

      const { data: replyRows } = await supabase
        .from('christmas_wish_replies')
        .select('*')
        .eq('wish_id', data.id)
        .order('created_at', { ascending: true });

      const replies: WishReply[] = (replyRows || []).map((r) => ({
        id: String(r.id),
        wishId: String(r.wish_id),
        senderName: String(r.sender_name || 'A Friend'),
        message: String(r.message || ''),
        createdAt: String(r.created_at || new Date().toISOString()),
      }));

      const record = mapSupabaseRow({ ...data, view_count: viewCount }, replies);
      return toPublicWish(record, previewMode);
    }
  } catch {
    // Fallback to local store
  }

  const local = await readLocalStore();
  const found = local.find((w) => w.slug === slug || w.id === slug);
  if (!found) return null;

  if (incrementView) {
    found.viewCount += 1;
    await writeLocalStore(local);
  }

  return toPublicWish(found, previewMode);
}

export async function createWish(input: CreateWishInput, previewMode = false): Promise<PublicWish> {
  const isAnonymous = Boolean(input.isAnonymous);
  const senderName = isAnonymous ? 'Anonymous' : (input.senderName?.trim() || 'A Friend').slice(0, 48);
  const recipientName = input.recipientName?.trim() ? input.recipientName.trim().slice(0, 48) : null;
  const message = input.message.trim().slice(0, 800);
  const tag = (input.tag?.trim() || 'Holiday Wish').slice(0, 28);
  const color: OrnamentColor = ['crimson', 'forest', 'gold', 'icy', 'pearl'].includes(input.color)
    ? input.color
    : 'crimson';
  const style: OrnamentStyle = input.style === 'matte' ? 'matte' : 'glossy';
  const recoveryHint = input.recoveryHint?.trim() ? input.recoveryHint.trim().slice(0, 120) : null;

  let unlockAt = getDefaultUnlockIso();
  if (input.unlockAt && !Number.isNaN(Date.parse(input.unlockAt))) {
    unlockAt = new Date(input.unlockAt).toISOString();
  }

  const slug = generateSlug();

  // Try Supabase first
  try {
    const { data: existingRows } = await supabase
      .from('christmas_wishes')
      .select('pos_x, pos_y')
      .limit(100);

    const existingCoords = (existingRows || []).map((r) => ({
      posX: Number(r.pos_x ?? 50),
      posY: Number(r.pos_y ?? 50),
    }));
    const { posX, posY } = pickTreePosition(existingCoords);

    const { data, error } = await supabase
      .from('christmas_wishes')
      .insert({
        slug,
        sender_name: senderName,
        is_anonymous: isAnonymous,
        recipient_name: recipientName,
        message,
        tag,
        color,
        style,
        pos_x: posX,
        pos_y: posY,
        unlock_at: unlockAt,
        recovery_hint: recoveryHint,
      })
      .select('*')
      .single();

    if (!error && data) {
      return toPublicWish(mapSupabaseRow(data, []), previewMode);
    }
  } catch {
    // Fallback to local store
  }

  const local = await readLocalStore();
  const { posX, posY } = pickTreePosition(local);
  const newRecord: WishRecord = {
    id: crypto.randomUUID(),
    slug,
    senderName,
    isAnonymous,
    recipientName,
    message,
    tag,
    color,
    style,
    posX,
    posY,
    unlockAt,
    recoveryHint,
    viewCount: 0,
    createdAt: new Date().toISOString(),
    replies: [],
  };

  local.unshift(newRecord);
  await writeLocalStore(local);
  return toPublicWish(newRecord, previewMode);
}

export async function addWishReply(
  slug: string,
  senderNameRaw: string,
  messageRaw: string,
  previewMode = false
): Promise<WishReply | null> {
  const senderName = (senderNameRaw.trim() || 'A Friend').slice(0, 48);
  const message = messageRaw.trim().slice(0, 400);
  if (!message) return null;

  try {
    const { data: wishRow, error: wishErr } = await supabase
      .from('christmas_wishes')
      .select('id, unlock_at')
      .eq('slug', slug)
      .maybeSingle();

    if (!wishErr && wishRow) {
      if (!isWishUnlocked({ unlockAt: String(wishRow.unlock_at) }, previewMode)) {
        return null;
      }

      const { data: inserted, error: replyErr } = await supabase
        .from('christmas_wish_replies')
        .insert({
          wish_id: wishRow.id,
          sender_name: senderName,
          message,
        })
        .select('*')
        .single();

      if (!replyErr && inserted) {
        return {
          id: String(inserted.id),
          wishId: String(inserted.wish_id),
          senderName: String(inserted.sender_name),
          message: String(inserted.message),
          createdAt: String(inserted.created_at),
        };
      }
    }
  } catch {
    // Fallback to local store
  }

  const local = await readLocalStore();
  const found = local.find((w) => w.slug === slug || w.id === slug);
  if (!found || !isWishUnlocked(found, previewMode)) return null;

  const reply: WishReply = {
    id: crypto.randomUUID(),
    wishId: found.id,
    senderName,
    message,
    createdAt: new Date().toISOString(),
  };

  found.replies.push(reply);
  await writeLocalStore(local);
  return reply;
}
