"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import {
  buildChallengeShareText,
  buildChallengeUrl,
  generateScoreCardBlob,
} from "@/lib/challenge";

interface ChallengeActionsProps {
  gameId: string;
  gameTitle: string;
  category: string;
  score: number;
  playerName: string;
  compact?: boolean;
}

export default function ChallengeActions({
  gameId,
  gameTitle,
  category,
  score,
  playerName,
  compact = false,
}: ChallengeActionsProps) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const getUrl = () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://egzone.vercel.app";
    return buildChallengeUrl(origin, { gameId, score, playerName });
  };

  const shareText = buildChallengeShareText({ gameTitle, score, playerName });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText} ${getUrl()}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const blob = await generateScoreCardBlob({
        gameId,
        gameTitle,
        category,
        score,
        playerName,
      });
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `egzone-${gameId}-${Math.round(score)}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    const url = getUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        const blob = await generateScoreCardBlob({
          gameId,
          gameTitle,
          category,
          score,
          playerName,
        });
        if (blob && typeof File !== "undefined") {
          const file = new File([blob], `egzone-${gameId}-${Math.round(score)}.png`, {
            type: "image/png",
          });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${gameTitle} Score Challenge`,
              text: shareText,
              url,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: `${gameTitle} Score Challenge`,
          text: shareText,
          url,
        });
        return;
      } catch {
        // User cancelled or share unsupported; fall back to copy
      }
    }
    handleCopy();
  };

  const handleWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${getUrl()}`)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className={`w-full grid ${compact ? "grid-cols-2 gap-2" : "grid-cols-2 sm:grid-cols-4 gap-2.5"}`}>
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 transition-colors"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? "Copied!" : "Copy Link"}
      </button>

      <button
        type="button"
        onClick={handleWhatsApp}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors"
      >
        WhatsApp
      </button>

      <button
        type="button"
        onClick={handleDownload}
        disabled={downloading}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold hover:bg-indigo-100 transition-colors disabled:opacity-60"
      >
        <Download className="w-3.5 h-3.5" />
        {downloading ? "Saving..." : "Save Card"}
      </button>

      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-100 text-gray-800 border border-gray-200 text-xs font-bold hover:bg-gray-200 transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        Share
      </button>
    </div>
  );
}
