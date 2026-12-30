"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Trophy, Loader2, CheckCircle2, Swords, ExternalLink } from "lucide-react";
import { buildChallengePath, findGameBySlug } from "@/lib/challenge";
import ChallengeActions from "@/components/ChallengeActions";

interface SubmitScoreModalProps {
  isOpen: boolean;
  score: number;
  gameId: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export default function SubmitScoreModal({ isOpen, score, gameId, onClose, onSubmitted }: SubmitScoreModalProps) {
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [didSaveLeaderboard, setDidSaveLeaderboard] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const game = findGameBySlug(gameId);
  const gameTitle = game?.title ?? gameId;
  const gameCategory = game?.category ?? "Mini-Game";

  const handleClose = () => {
    setShowShareCard(false);
    setDidSaveLeaderboard(false);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim().substring(0, 20);
    if (!cleanName) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const { error: dbError } = await supabase
        .from("scores")
        .insert([
          {
            game_id: gameId,
            player_name: cleanName,
            score: score,
          },
        ]);

      if (dbError) throw dbError;

      setSavedName(cleanName);
      setDidSaveLeaderboard(true);
      setShowShareCard(true);
      onSubmitted?.();
    } catch (err: unknown) {
      console.error("Failed to submit score:", err);
      const msg = err instanceof Error ? err.message : "Failed to submit score. Try again.";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenShareOnly = () => {
    setSavedName(name.trim().substring(0, 20));
    setDidSaveLeaderboard(false);
    setShowShareCard(true);
  };

  const displayName = savedName || name.trim().substring(0, 20) || "A Challenger";
  const challengePath = buildChallengePath({ gameId, score, playerName: savedName || name });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={handleClose} />

      <div
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden transform animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Background */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-10" />

        <div className="relative p-6 sm:p-7 flex flex-col items-center text-center">
          {showShareCard ? (
            <div className="w-full space-y-4">
              {didSaveLeaderboard && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Saved to Leaderboard!
                </div>
              )}

              {/* Mini Score Card Preview */}
              <div className="rounded-2xl bg-white border border-gray-200 shadow-sm overflow-hidden">
                <div className="h-2 bg-indigo-600" />
                <div className="p-5 text-center">
                  <p className="text-xs font-semibold text-gray-500">
                    <span className="font-bold text-gray-900">{displayName}</span> challenged you in
                  </p>
                  <p className="text-sm font-black text-gray-900 mt-0.5">{gameTitle}</p>
                  <div className="mt-3 rounded-xl bg-gray-50 border border-gray-200 py-3 px-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      High Score
                    </p>
                    <p className="text-4xl font-black text-gray-900 tabular-nums mt-0.5">
                      {Math.round(score).toLocaleString()}
                    </p>
                  </div>
                  <p className="text-xs text-indigo-600 font-semibold mt-3">
                    Can you beat this score?
                  </p>
                </div>
              </div>

              <ChallengeActions
                gameId={gameId}
                gameTitle={gameTitle}
                category={gameCategory}
                score={score}
                playerName={savedName || name}
                compact
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <Link
                  href={challengePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Preview link
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="text-xs font-bold text-gray-500 hover:text-gray-800 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="w-16 h-16 bg-gradient-to-br from-yellow-100 to-amber-100 rounded-full flex items-center justify-center mb-4 shadow-inner border border-yellow-200/50">
                <Trophy className="w-8 h-8 text-amber-500" />
              </div>

              <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-1">New High Score!</h3>
              <p className="text-gray-500 font-medium mb-6">
                You scored <span className="text-indigo-600 font-bold text-lg">{score}</span> points.
              </p>

              <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
                <div>
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={20}
                    className="w-full bg-gray-50 border border-gray-200 text-gray-900 text-center font-bold text-lg rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 block p-3.5 outline-none transition-all placeholder:text-gray-400 placeholder:font-medium"
                    required
                  />
                </div>

                {error && (
                  <p className="text-red-500 text-sm font-medium text-center">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !name.trim()}
                  className="w-full flex justify-center items-center bg-gray-900 text-white rounded-xl font-bold p-3.5 hover:bg-gray-800 focus:ring-4 focus:ring-gray-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-gray-900/10 active:scale-[0.98]"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Submit & Create Challenge"}
                </button>

                <button
                  type="button"
                  onClick={handleOpenShareOnly}
                  className="w-full flex justify-center items-center gap-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl font-bold p-3 text-sm hover:bg-indigo-100 transition-colors"
                >
                  <Swords className="w-4 h-4" />
                  Challenge a Friend (Share Card)
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full text-gray-500 font-bold p-2 text-sm hover:text-gray-700 transition-colors mt-1"
                >
                  Skip for now
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
