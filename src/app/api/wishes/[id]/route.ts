import { NextRequest, NextResponse } from 'next/server';
import { addWishReply, getWishBySlug } from '@/lib/wishes';

function isPreviewRequest(req: NextRequest): boolean {
  const { searchParams } = new URL(req.url);
  return searchParams.get('preview') === 'christmas' || searchParams.get('demo') === 'unlocked';
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const previewMode = isPreviewRequest(req);
    const track = searchParams.get('track') === '1';

    const wish = await getWishBySlug(id, previewMode, track);
    if (!wish) {
      return NextResponse.json({ error: 'Wish ornament not found.' }, { status: 404 });
    }

    return NextResponse.json({ wish, previewMode });
  } catch (err) {
    console.error('GET /api/wishes/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to load wish.' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const previewMode = isPreviewRequest(req);
    const body = (await req.json()) as { senderName?: string; message?: string };

    if (!body.message || typeof body.message !== 'string' || !body.message.trim()) {
      return NextResponse.json({ error: 'Reply message is required.' }, { status: 400 });
    }

    const reply = await addWishReply(id, body.senderName || 'A Friend', body.message, previewMode);
    if (!reply) {
      return NextResponse.json(
        { error: 'This wish is still sealed until Christmas Day, or was not found.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ reply }, { status: 201 });
  } catch (err) {
    console.error('POST /api/wishes/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to post reply.' }, { status: 500 });
  }
}
