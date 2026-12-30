'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import OrnamentBauble, { ORNAMENT_PALETTES } from '@/components/wish-tree/OrnamentBauble';
import SparkleBurst from '@/components/wish-tree/SparkleBurst';
import { playHolidayChime } from '@/lib/holidayAudio';
import type { OrnamentColor, OrnamentStyle, PublicWish } from '@/types/wish';

interface HangWishModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (wish: PublicWish) => void;
  previewMode?: boolean;
  soundEnabled?: boolean;
}

const WISH_TAGS = ['Holiday Wish', 'Family', 'Friendship', 'Love', 'Gratitude', '2027 Hopes'];
const COLORS: OrnamentColor[] = ['crimson', 'forest', 'gold', 'icy', 'pearl'];

function getLocalChristmasIso(): string {
  const now = new Date();
  const year =
    now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(year, 11, 25, 0, 0, 0, 0).toISOString();
}

export default function HangWishModal({
  isOpen,
  onClose,
  onCreated,
  previewMode = false,
  soundEnabled = false,
}: HangWishModalProps) {
  const [senderName, setSenderName] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [message, setMessage] = useState('');
  const [tag, setTag] = useState('Holiday Wish');
  const [color, setColor] = useState<OrnamentColor>('crimson');
  const [style, setStyle] = useState<OrnamentStyle>('glossy');
  const [recoveryHint, setRecoveryHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdWish, setCreatedWish] = useState<PublicWish | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shareUrl =
    typeof window !== 'undefined' && createdWish
      ? `${window.location.origin}/wish/${createdWish.slug}`
      : createdWish
      ? `/wish/${createdWish.slug}`
      : '';

  const resetAndClose = () => {
    setCreatedWish(null);
    setError(null);
    setCopied(false);
    setMessage('');
    setRecipientName('');
    setRecoveryHint('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      setError('Please write your Christmas wish before hanging it.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const qs = previewMode ? '?preview=christmas' : '';
      const res = await fetch(`/api/wishes${qs}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: isAnonymous ? 'Anonymous' : senderName.trim() || 'A Friend',
          isAnonymous,
          recipientName: recipientName.trim() || undefined,
          message: message.trim(),
          tag,
          color,
          style,
          recoveryHint: recoveryHint.trim() || undefined,
          unlockAt: getLocalChristmasIso(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.wish) {
        throw new Error(data.error || 'Could not hang your wish.');
      }

      setCreatedWish(data.wish);
      onCreated(data.wish);
      if (soundEnabled) playHolidayChime('hang');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback ignored
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !createdWish) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'A Christmas Wish is waiting for you',
          text: `${createdWish.senderName} hung a time-locked wish on the Christmas Wish Tree. Open it on Christmas Day!`,
          url: shareUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#0f1d3d] to-[#081024] border border-amber-200/25 shadow-[0_24px_80px_rgba(0,0,0,0.75)] text-slate-100 p-6 sm:p-7 my-auto">
        <button
          type="button"
          onClick={resetAndClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {!createdWish ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="shrink-0 p-3 rounded-2xl bg-[#091226]/80 border border-amber-200/20">
                <OrnamentBauble color={color} style={style} size="lg" isLocked showHook={false} />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-amber-100">
                  Hang a Christmas Wish
                </h2>
                <p className="text-xs sm:text-sm text-slate-300/80">
                  Sealed in a bauble until Dec 25 at 12:00 AM in your timezone.
                </p>
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2.5 text-xs sm:text-sm text-rose-200">
                {error}
              </div>
            )}

            {/* Sender + Anonymous */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1">
                  Your Name or Nickname
                </label>
                <input
                  type="text"
                  value={isAnonymous ? 'Anonymous' : senderName}
                  disabled={isAnonymous}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g. Clara"
                  maxLength={48}
                  className="w-full rounded-xl bg-[#081022] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60 disabled:opacity-50"
                />
                <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-white/20 bg-slate-900 text-amber-400 focus:ring-amber-300"
                  />
                  Keep my name anonymous
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1">
                  For Someone Special (Optional)
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Mom & Dad"
                  maxLength={48}
                  className="w-full rounded-xl bg-[#081022] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
                />
              </div>
            </div>

            {/* Wish Message */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-amber-100/85">
                  Your Christmas Wish
                </label>
                <span className="text-[11px] text-slate-400">{message.length}/800</span>
              </div>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write a note, gratitude, or hope to be unsealed on Christmas Day..."
                maxLength={800}
                required
                className="w-full rounded-xl bg-[#081022] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60 resize-none"
              />
            </div>

            {/* Ornament Color & Style */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1.5">
                  Bauble Color
                </label>
                <div className="flex items-center gap-2.5">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      title={ORNAMENT_PALETTES[c].label}
                      aria-label={ORNAMENT_PALETTES[c].label}
                      className={`w-7 h-7 rounded-full ${ORNAMENT_PALETTES[c].swatch} transition-transform ${
                        color === c
                          ? 'ring-2 ring-amber-200 ring-offset-2 ring-offset-[#0b1630] scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1.5">
                  Finish
                </label>
                <div className="inline-flex rounded-xl bg-[#081022] p-1 border border-white/10">
                  {(['glossy', 'matte'] as OrnamentStyle[]).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStyle(s)}
                      className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                        style === s
                          ? 'bg-amber-400 text-[#081022]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Tag & Optional Recovery */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1">
                  Wish Tag
                </label>
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="w-full rounded-xl bg-[#081022] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-300/60"
                >
                  {WISH_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-amber-100/85 mb-1">
                  Recovery Email / Hint (Optional)
                </label>
                <input
                  type="text"
                  value={recoveryHint}
                  onChange={(e) => setRecoveryHint(e.target.value)}
                  placeholder="Optional email or note"
                  maxLength={120}
                  className="w-full rounded-xl bg-[#081022] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 text-[#081022] font-bold text-sm shadow-lg shadow-amber-500/20 hover:brightness-105 transition-all disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? 'Hanging on the Tree...' : 'Hang Ornament on the Tree'}
            </button>
          </form>
        ) : (
          <div className="text-center space-y-5 py-2">
            <div className="relative flex justify-center">
              <SparkleBurst active />
              <OrnamentBauble
                color={createdWish.color}
                style={createdWish.style}
                size="xl"
                isLocked={createdWish.isLocked}
                showHook
              />
            </div>

            <div>
              <h2 className="text-2xl font-serif font-bold text-amber-100">
                Your Wish Is on the Tree!
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Share this secret ornament link. It stays sealed until Christmas Day.
              </p>
            </div>

            {/* Social Share Preview Card */}
            <div className="text-left rounded-2xl bg-[#070d1f] border border-white/10 p-3.5 space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-amber-300/80 font-semibold">
                Link Preview
              </p>
              <p className="text-xs font-semibold text-amber-100 truncate">
                A Christmas Wish from {createdWish.senderName}
                {createdWish.recipientName ? ` for ${createdWish.recipientName}` : ''}
              </p>
              <p className="text-[11px] text-slate-400 line-clamp-2">
                Sealed on the Christmas Wish Tree. Open this ornament on Christmas Day to read the wish inside!
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[#081022] border border-amber-200/25 p-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 bg-transparent text-xs sm:text-sm text-amber-100 px-2 focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 text-[#081022] text-xs font-bold hover:brightness-105 transition-all shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `I hung a Christmas wish for you on the Christmas Wish Tree! Open it on Christmas Day: ${shareUrl}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-xs font-semibold text-emerald-200 transition-colors"
              >
                WhatsApp
              </a>
              <Link
                href={`/wish/${createdWish.slug}${previewMode ? '?preview=christmas' : ''}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/35 text-xs font-semibold text-amber-200 transition-colors"
              >
                Open Wish Card
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <button
              type="button"
              onClick={resetAndClose}
              className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-4"
            >
              Back to the Christmas Tree
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
