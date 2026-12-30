import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import WishTreeExperience from '@/components/wish-tree/WishTreeExperience';
import { listWishes } from '@/lib/wishes';
import { isWishTreeAvailable } from '@/lib/seasonal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Christmas Wish Tree | Hang a Time-Locked Holiday Wish',
  description:
    'Hang your Christmas wish as a glowing bauble on our shared interactive evergreen tree and unlock it on Christmas Day via a shareable link.',
  openGraph: {
    title: 'Christmas Wish Tree',
    description:
      'A shared time capsule of Christmas wishes that unlock on December 25.',
    type: 'website',
  },
};

export default async function ChristmasWishTreePage({
  searchParams,
}: {
  searchParams: Promise<{ preview?: string; demo?: string }>;
}) {
  if (!isWishTreeAvailable()) {
    return (
      <div className="min-h-[70vh] bg-[#050a18] text-slate-100 flex items-center justify-center px-6 py-20">
        <div className="max-w-md w-full rounded-3xl bg-[#0b152d] border border-amber-200/20 p-8 text-center space-y-5 shadow-2xl">
          <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-amber-400/10 border border-amber-300/30 text-amber-200 text-xs font-semibold uppercase tracking-wider">
            Seasonal Event
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-amber-100">
            Christmas Wish Tree Returns in December
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Our interactive Christmas Wish Tree is currently closed and only opens during the month of December. Check back next holiday season to hang a wish!
          </p>
          <Link
            href="/games"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-amber-400 text-[#081022] font-bold text-sm hover:brightness-105 transition-all"
          >
            Browse All Games
          </Link>
        </div>
      </div>
    );
  }

  const sp = await searchParams;
  const previewMode = sp.preview === 'christmas' || sp.demo === 'unlocked';
  const { wishes } = await listWishes(previewMode);

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050a18]" />}>
      <WishTreeExperience initialWishes={wishes} initialPreviewMode={previewMode} />
    </Suspense>
  );
}
