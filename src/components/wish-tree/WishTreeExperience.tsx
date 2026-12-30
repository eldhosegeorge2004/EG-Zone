'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Grid,
  Heart,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
} from 'lucide-react';
import ChristmasTreeCanvas from '@/components/wish-tree/ChristmasTreeCanvas';
import CountdownBadge from '@/components/wish-tree/CountdownBadge';
import HangWishModal from '@/components/wish-tree/HangWishModal';
import OrnamentBauble, { ORNAMENT_PALETTES } from '@/components/wish-tree/OrnamentBauble';
import type { OrnamentColor, PublicTreeOrnament, PublicWish } from '@/types/wish';

interface WishTreeExperienceProps {
  initialWishes: PublicTreeOrnament[];
  initialPreviewMode?: boolean;
}

const COLOR_FILTERS: Array<{ id: 'all' | OrnamentColor; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'crimson', label: 'Crimson' },
  { id: 'forest', label: 'Forest' },
  { id: 'gold', label: 'Gold' },
  { id: 'icy', label: 'Icy Blue' },
  { id: 'pearl', label: 'Pearl' },
];

export default function WishTreeExperience({
  initialWishes,
  initialPreviewMode = false,
}: WishTreeExperienceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [previewMode, setPreviewMode] = useState(
    () =>
      initialPreviewMode ||
      searchParams.get('preview') === 'christmas' ||
      searchParams.get('demo') === 'unlocked'
  );
  const [wishes, setWishes] = useState<PublicTreeOrnament[]>(initialWishes);
  const [selectedWish, setSelectedWish] = useState<PublicTreeOrnament | null>(initialWishes[0] ?? null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [colorFilter, setColorFilter] = useState<'all' | OrnamentColor>('all');
  const [onlyMine, setOnlyMine] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [myWishLinks, setMyWishLinks] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('christmas_my_wish_links');
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  });
  const [viewMode, setViewMode] = useState<'tree' | 'gallery'>('tree');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const myWishIds = useMemo(() => Object.keys(myWishLinks), [myWishLinks]);

  const fetchWishes = useCallback(async (isPreview: boolean) => {
    try {
      const res = await fetch(`/api/wishes${isPreview ? '?preview=christmas' : ''}`, {
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.wishes)) {
        setWishes(data.wishes);
        setSelectedWish((prev) =>
          prev
            ? data.wishes.find((w: PublicTreeOrnament) => w.id === prev.id) ?? data.wishes[0] ?? null
            : data.wishes[0] ?? null
        );
      }
    } catch {
      // Keep existing wishes on transient network error
    }
  }, []);

  const togglePreviewMode = () => {
    const next = !previewMode;
    setPreviewMode(next);
    fetchWishes(next);
    router.replace(next ? '/christmas-wish-tree?preview=christmas' : '/christmas-wish-tree', {
      scroll: false,
    });
  };

  const filteredWishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return wishes.filter((w) => {
      if (onlyMine && !myWishLinks[w.id]) return false;
      if (colorFilter !== 'all' && w.color !== colorFilter) return false;
      if (!q) return true;
      return (
        w.senderName.toLowerCase().includes(q) ||
        (w.recipientName && w.recipientName.toLowerCase().includes(q)) ||
        w.tag.toLowerCase().includes(q)
      );
    });
  }, [wishes, searchQuery, colorFilter, onlyMine, myWishLinks]);

  const handleCreated = (newWish: PublicWish) => {
    const { slug, ...treeOrnament } = newWish;
    setWishes((prev) => [treeOrnament, ...prev]);
    setSelectedWish(treeOrnament);
    setMyWishLinks((prev) => {
      const next = { ...prev, [newWish.id]: slug };
      try {
        window.localStorage.setItem('christmas_my_wish_links', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const copyWishLink = async (id: string, slug: string) => {
    try {
      const url = `${window.location.origin}/wish/${slug}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const defaultUnlockAt = wishes[0]?.unlockAt || '2026-12-25T00:00:00.000Z';

  return (
    <div className="min-h-screen bg-[#050a18] text-slate-100 pb-16">
      {/* Ambient top glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-96 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(245, 201, 106, 0.16) 0%, rgba(15, 29, 61, 0) 70%)',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {/* Hero Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-300/30 text-amber-200 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Time-Locked Holiday Time Capsule
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-200 to-yellow-400">
              Christmas Wish Tree
            </h1>
            <p className="text-sm sm:text-base text-slate-300/85 max-w-2xl">
              Hang a heartfelt wish as a glowing bauble on our shared evergreen tree. Every ornament stays sealed until Christmas morning, when your shareable link unlocks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <CountdownBadge unlockAt={defaultUnlockAt} isPreviewUnlocked={previewMode} compact />

            {/* Holiday Chime Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-all ${
                soundEnabled
                  ? 'bg-amber-400/15 border-amber-300/40 text-amber-200'
                  : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
              }`}
              title={soundEnabled ? 'Mute holiday chimes' : 'Enable holiday chimes'}
              aria-label="Toggle holiday chimes"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            {/* Demo / Preview Toggle */}
            <button
              type="button"
              onClick={togglePreviewMode}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all ${
                previewMode
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:text-white hover:bg-white/10'
              }`}
              title="Toggle Christmas Day preview mode to test unlocked wishes"
            >
              <Eye className="w-3.5 h-3.5" />
              {previewMode ? 'Demo: Christmas Day ON' : 'Demo: Preview Unlock'}
            </button>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 text-[#081022] font-bold text-sm shadow-lg shadow-amber-500/25 hover:brightness-105 transition-all"
            >
              <Plus className="w-4 h-4" />
              Hang a Wish
            </button>
          </div>
        </div>

        {/* Search, Filter & View Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 p-3.5 rounded-2xl bg-[#0b152d]/80 border border-white/10 backdrop-blur-md">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by sender, recipient, or tag..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-[#060d1f] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {COLOR_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setColorFilter(f.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  colorFilter === f.id
                    ? 'bg-amber-400 text-[#081022] font-bold'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {f.id !== 'all' && (
                  <span className={`w-2.5 h-2.5 rounded-full ${ORNAMENT_PALETTES[f.id].swatch}`} />
                )}
                {f.label}
              </button>
            ))}

            <div className="h-5 w-px bg-white/10 mx-1 hidden sm:block" />

            {myWishIds.length > 0 && (
              <button
                type="button"
                onClick={() => setOnlyMine((m) => !m)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  onlyMine
                    ? 'bg-amber-400/20 border border-amber-300/50 text-amber-200 font-semibold'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Heart className="w-3 h-3" />
                My Wishes ({myWishIds.length})
              </button>
            )}

            <div className="inline-flex rounded-full bg-[#060d1f] p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setViewMode('tree')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  viewMode === 'tree' ? 'bg-amber-400 text-[#081022] font-bold' : 'text-slate-300'
                }`}
              >
                <Trees className="w-3.5 h-3.5" />
                Tree
              </button>
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  viewMode === 'gallery' ? 'bg-amber-400 text-[#081022] font-bold' : 'text-slate-300'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                Browse ({filteredWishes.length})
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Tree OR Gallery */}
          <div className="lg:col-span-8">
            {viewMode === 'tree' ? (
              <ChristmasTreeCanvas
                wishes={filteredWishes}
                selectedWishId={selectedWish?.id}
                myWishIds={myWishIds}
                onSelectWish={(w) => setSelectedWish(w)}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredWishes.map((w) => (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWish(w)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedWish(w);
                    }}
                    className={`cursor-pointer text-left p-4 rounded-2xl border transition-all flex items-center gap-4 ${
                      selectedWish?.id === w.id
                        ? 'bg-[#112046] border-amber-300/50 shadow-lg'
                        : 'bg-[#0b152d]/80 border-white/10 hover:border-amber-200/30'
                    }`}
                  >
                    <OrnamentBauble
                      color={w.color}
                      style={w.style}
                      size="lg"
                      isLocked={w.isLocked}
                      showHook={false}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-100 truncate">
                          From {w.senderName}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-amber-200/90 shrink-0">
                          {w.tag}
                        </span>
                      </div>
                      {w.recipientName && (
                        <p className="text-xs text-slate-300 truncate mt-0.5">
                          To: {w.recipientName}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <p className="text-xs text-slate-400 truncate">
                          {myWishLinks[w.id]
                            ? 'Your ornament — share link ready'
                            : w.isLocked
                            ? 'Sealed until Christmas Day'
                            : 'Private — shared link only'}
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedWish(w);
                            setViewMode('tree');
                          }}
                          className="text-[11px] font-medium text-amber-300 hover:text-amber-200 shrink-0 underline underline-offset-2"
                        >
                          Locate
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredWishes.length === 0 && (
                  <div className="col-span-full text-center py-16 rounded-2xl bg-[#0b152d]/60 border border-white/10 text-slate-400 text-sm">
                    No ornaments match your search yet. Be the first to hang one!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Selected Ornament Inspector */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-3xl bg-gradient-to-b from-[#0e1b3a] to-[#081024] border border-amber-200/20 p-6 shadow-xl">
              {selectedWish ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-amber-300/90">
                      {selectedWish.tag}
                    </span>
                    <span className="text-xs text-slate-400">
                      {selectedWish.viewCount} {selectedWish.viewCount === 1 ? 'view' : 'views'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center text-center py-2">
                    <OrnamentBauble
                      color={selectedWish.color}
                      style={selectedWish.style}
                      size="xl"
                      isLocked={selectedWish.isLocked}
                      showHook
                    />
                    <h2 className="mt-4 text-xl font-bold text-amber-100">
                      From {selectedWish.senderName}
                    </h2>
                    {selectedWish.recipientName && (
                      <p className="text-sm text-amber-200/80 mt-0.5">
                        For {selectedWish.recipientName}
                      </p>
                    )}
                  </div>

                  {selectedWish.isLocked ? (
                    <div className="rounded-2xl bg-[#070d1f] border border-amber-200/15 p-4 text-center space-y-3">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200">
                        <Lock className="w-3.5 h-3.5 text-amber-300" />
                        Sealed until Christmas Day
                      </div>
                      <CountdownBadge unlockAt={selectedWish.unlockAt} compact />
                      <p className="text-xs text-slate-400">
                        {myWishLinks[selectedWish.id]
                          ? 'Only people with your unique share link can open this ornament.'
                          : 'Private ornament — only accessible via the sender’s unique share link.'}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-amber-400/10 border border-amber-300/30 p-4 text-center space-y-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                        <Sparkles className="w-3.5 h-3.5" />
                        Christmas Day Unlocked
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {myWishLinks[selectedWish.id]
                          ? 'Your wish is now unlocked! Open or share your unique link below.'
                          : 'Private ornament — only those with the sender’s unique share link can read this wish.'}
                      </p>
                    </div>
                  )}

                  {myWishLinks[selectedWish.id] && (
                    <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 pt-1">
                      <Link
                        href={`/wish/${myWishLinks[selectedWish.id]}${previewMode ? '?preview=christmas' : ''}`}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-[#081022] font-bold text-sm hover:brightness-105 transition-all"
                      >
                        Open Your Wish Card
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => copyWishLink(selectedWish.id, myWishLinks[selectedWish.id])}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-slate-200 transition-colors"
                      >
                        {copiedId === selectedWish.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-300" />
                            Secret Link Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Secret Share Link
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-sm">
                  Click any ornament on the tree to inspect its wish.
                </div>
              )}
            </div>

            {/* Quick Stats / Invite Card */}
            <div className="rounded-2xl bg-[#0b152d]/70 border border-white/10 p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Ornaments on Tree
                </p>
                <p className="text-2xl font-black text-amber-200">{wishes.length}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-xs font-semibold text-amber-200 transition-colors"
              >
                + Add Yours
              </button>
            </div>
          </div>
        </div>
      </div>

      <HangWishModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleCreated}
        previewMode={previewMode}
        soundEnabled={soundEnabled}
      />
    </div>
  );
}
