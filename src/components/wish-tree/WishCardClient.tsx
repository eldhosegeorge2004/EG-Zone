'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  Heart,
  Lock,
  MessageCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import CountdownBadge from '@/components/wish-tree/CountdownBadge';
import OrnamentBauble from '@/components/wish-tree/OrnamentBauble';
import SparkleBurst from '@/components/wish-tree/SparkleBurst';
import { playHolidayChime } from '@/lib/holidayAudio';
import type { PublicWish, WishReply } from '@/types/wish';

interface WishCardClientProps {
  initialWish: PublicWish;
  initialPreviewMode?: boolean;
}

export default function WishCardClient({
  initialWish,
  initialPreviewMode = false,
}: WishCardClientProps) {
  const router = useRouter();
  const [wish, setWish] = useState<PublicWish>(initialWish);
  const [previewMode, setPreviewMode] = useState(initialPreviewMode);
  const [isUnsealing, setIsUnsealing] = useState(!initialWish.isLocked);
  const [hasUnsealed, setHasUnsealed] = useState(false);
  const [copied, setCopied] = useState(false);

  const [replyName, setReplyName] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  useEffect(() => {
    if (!isUnsealing) return;
    const timer = setTimeout(() => {
      setIsUnsealing(false);
      setHasUnsealed(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [isUnsealing]);

  const toggleDemoPreview = async () => {
    const next = !previewMode;
    setPreviewMode(next);
    const qs = next ? '?preview=christmas' : '';
    try {
      const res = await fetch(`/api/wishes/${wish.slug}${qs}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.wish) {
          setWish(data.wish);
          if (!data.wish.isLocked) {
            setIsUnsealing(true);
            setHasUnsealed(false);
            playHolidayChime('unseal');
          } else {
            setIsUnsealing(false);
            setHasUnsealed(false);
          }
        }
      }
    } catch {
      // Ignore transient errors
    }
    router.replace(next ? `/wish/${wish.slug}?preview=christmas` : `/wish/${wish.slug}`, {
      scroll: false,
    });
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/wish/${wish.slug}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim()) return;
    setSendingReply(true);
    setReplyError(null);

    try {
      const qs = previewMode ? '?preview=christmas' : '';
      const res = await fetch(`/api/wishes/${wish.slug}${qs}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: replyName.trim() || 'A Friend',
          message: replyMessage.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'Could not send reply.');
      }

      const newReply = data.reply as WishReply;
      setWish((prev) => ({
        ...prev,
        replies: [...prev.replies, newReply],
      }));
      setReplyMessage('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : 'Failed to send reply.');
    } finally {
      setSendingReply(false);
    }
  };

  const hungDateLabel = (() => {
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(wish.createdAt));
    } catch {
      return 'December 2026';
    }
  })();

  return (
    <div className="min-h-screen bg-[#050a18] text-slate-100 py-10 px-4 sm:px-6">
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-96 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(245, 201, 106, 0.16) 0%, rgba(15, 29, 61, 0) 70%)',
        }}
      />

      <div className="relative max-w-2xl mx-auto space-y-6">
        {/* Top Navigation & Demo Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/christmas-wish-tree${previewMode ? '?preview=christmas' : ''}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-amber-200/90 hover:text-amber-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Christmas Wish Tree
          </Link>

          <button
            type="button"
            onClick={toggleDemoPreview}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
              previewMode
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : 'bg-white/5 border-white/15 text-slate-300 hover:text-white hover:bg-white/10'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {previewMode ? 'Demo: Christmas Day ON' : 'Demo: Preview Reveal'}
          </button>
        </div>

        {/* Main Wish Ornament Card */}
        <div className="rounded-3xl bg-gradient-to-b from-[#0f1d3d] to-[#081024] border border-amber-200/25 shadow-[0_24px_80px_rgba(0,0,0,0.75)] p-6 sm:p-10 text-center space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-amber-200 font-medium">
              {wish.tag}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-300/80" />
              Hung {hungDateLabel}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="relative flex items-center justify-center">
              <SparkleBurst active={isUnsealing} />
              <OrnamentBauble
                color={wish.color}
                style={wish.style}
                size="xl"
                isLocked={wish.isLocked}
                isUnsealing={isUnsealing}
                showHook
              />
            </div>

            <h1 className="mt-5 text-2xl sm:text-3xl font-serif font-black text-amber-100">
              A Wish from {wish.senderName}
            </h1>
            {wish.recipientName && (
              <p className="text-sm sm:text-base text-amber-200/85 mt-1">
                For <span className="font-semibold">{wish.recipientName}</span>
              </p>
            )}
          </div>

          {wish.isLocked ? (
            <div className="space-y-5 pt-2">
              <div className="rounded-2xl bg-[#070d1f]/90 border border-amber-200/20 p-5 sm:p-6 space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-400/10 border border-amber-300/30 text-amber-200 text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5 text-amber-300" />
                  Sealed Until Christmas Day
                </div>
                <p className="text-sm text-slate-300 max-w-md mx-auto">
                  This ornament is safely time-locked. Come back on Christmas morning to crack open the bauble and read the wish inside!
                </p>
                <CountdownBadge unlockAt={wish.unlockAt} />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 text-[#081022] font-bold text-xs sm:text-sm hover:brightness-105 transition-all"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Link Copied!' : 'Copy Wish Link'}
                </button>
                <Link
                  href="/christmas-wish-tree"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs sm:text-sm font-semibold text-white transition-colors"
                >
                  Hang Your Own Wish
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pt-2">
              <div
                className={`rounded-2xl bg-gradient-to-b from-amber-400/15 to-amber-500/5 border border-amber-300/35 p-6 sm:p-8 text-left transition-all duration-700 ${
                  hasUnsealed || !isUnsealing ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-4 h-4" />
                    Unsealed Christmas Wish
                  </span>
                  <span className="text-xs text-slate-400">
                    {wish.viewCount} {wish.viewCount === 1 ? 'view' : 'views'}
                  </span>
                </div>
                <p className="text-lg sm:text-xl font-serif italic text-amber-50 leading-relaxed whitespace-pre-wrap">
                  “{wish.message}”
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Link Copied!' : 'Share This Wish'}
                </button>
                <Link
                  href={`/christmas-wish-tree${previewMode ? '?preview=christmas' : ''}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-[#081022] text-xs font-bold hover:brightness-105 transition-all"
                >
                  <Heart className="w-3.5 h-3.5" />
                  Hang a New Wish
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Replies Section (Only visible when unlocked) */}
        {!wish.isLocked && (
          <div className="rounded-3xl bg-[#0b152d]/85 border border-white/10 p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 text-amber-100 font-bold text-lg">
              <MessageCircle className="w-5 h-5 text-amber-300" />
              Warm Replies ({wish.replies.length})
            </div>

            {wish.replies.length > 0 ? (
              <div className="space-y-3">
                {wish.replies.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl bg-[#070d1f] border border-white/10 p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-amber-200">{r.senderName}</span>
                      <span className="text-slate-500">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200">{r.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                No replies yet — leave a warm Christmas note below!
              </p>
            )}

            <form onSubmit={handleSendReply} className="space-y-3 pt-2 border-t border-white/10">
              {replyError && (
                <p className="text-xs text-rose-300">{replyError}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={replyName}
                  onChange={(e) => setReplyName(e.target.value)}
                  placeholder="Your name"
                  maxLength={48}
                  className="rounded-xl bg-[#060c1d] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
                />
                <input
                  type="text"
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  placeholder="Write a warm reply..."
                  maxLength={400}
                  required
                  className="sm:col-span-2 rounded-xl bg-[#060c1d] border border-white/15 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-300/60"
                />
              </div>
              <button
                type="submit"
                disabled={sendingReply}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-[#081022] font-bold text-xs sm:text-sm hover:brightness-105 transition-all disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingReply ? 'Sending...' : 'Send Reply'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
