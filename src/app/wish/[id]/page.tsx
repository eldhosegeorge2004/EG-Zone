import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import WishCardClient from '@/components/wish-tree/WishCardClient';
import { getWishBySlug } from '@/lib/wishes';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // Never pass preview=true to metadata so locked wish text is never leaked in OpenGraph tags
  const wish = await getWishBySlug(id, false, false);

  if (!wish) {
    return {
      title: 'Ornament Not Found | Christmas Wish Tree',
      description: 'This Christmas wish ornament could not be found.',
    };
  }

  const recipientPart = wish.recipientName ? ` for ${wish.recipientName}` : '';
  const title = `A Christmas Wish from ${wish.senderName}${recipientPart}`;
  const description = wish.isLocked
    ? `Sealed on the Christmas Wish Tree. Open this ornament on Christmas Day to read ${wish.senderName}'s wish!`
    : `Unsealed on Christmas Day — read ${wish.senderName}'s holiday wish on the Christmas Wish Tree.`;

  return {
    title: `${title} | Christmas Wish Tree`,
    description,
    openGraph: {
      title,
      description,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function WishDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string; demo?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const previewMode = sp.preview === 'christmas' || sp.demo === 'unlocked';

  const wish = await getWishBySlug(id, previewMode, true);

  if (!wish) {
    return (
      <div className="min-h-screen bg-[#050a18] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#0b152d] border border-amber-200/20 p-8 text-center space-y-4">
          <h1 className="text-2xl font-bold text-amber-100">Ornament Not Found</h1>
          <p className="text-sm text-slate-300">
            We couldn&apos;t find a Christmas wish ornament at this link.
          </p>
          <Link
            href="/christmas-wish-tree"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-amber-400 text-[#081022] font-bold text-sm"
          >
            Visit the Christmas Wish Tree
          </Link>
        </div>
      </div>
    );
  }

  return <WishCardClient initialWish={wish} initialPreviewMode={previewMode} />;
}
