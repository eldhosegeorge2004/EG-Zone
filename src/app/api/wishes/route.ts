import { NextRequest, NextResponse } from 'next/server';
import { createWish, listWishes } from '@/lib/wishes';
import type { CreateWishInput } from '@/types/wish';

function isPreviewRequest(req: NextRequest): boolean {
  const { searchParams } = new URL(req.url);
  return searchParams.get('preview') === 'christmas' || searchParams.get('demo') === 'unlocked';
}

export async function GET(req: NextRequest) {
  try {
    const previewMode = isPreviewRequest(req);
    const { wishes, storage } = await listWishes(previewMode);
    return NextResponse.json({ wishes, storage, previewMode });
  } catch (err) {
    console.error('GET /api/wishes failed:', err);
    return NextResponse.json({ error: 'Failed to load wishes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<CreateWishInput>;

    if (!body.message || typeof body.message !== 'string' || !body.message.trim()) {
      return NextResponse.json({ error: 'Please write a wish message.' }, { status: 400 });
    }

    const previewMode = isPreviewRequest(req);
    const wish = await createWish(
      {
        senderName: body.senderName,
        isAnonymous: body.isAnonymous,
        recipientName: body.recipientName,
        message: body.message,
        tag: body.tag,
        color: body.color || 'crimson',
        style: body.style || 'glossy',
        recoveryHint: body.recoveryHint,
        unlockAt: body.unlockAt,
      },
      previewMode
    );

    return NextResponse.json({ wish }, { status: 201 });
  } catch (err) {
    console.error('POST /api/wishes failed:', err);
    return NextResponse.json({ error: 'Failed to hang your wish ornament.' }, { status: 500 });
  }
}
