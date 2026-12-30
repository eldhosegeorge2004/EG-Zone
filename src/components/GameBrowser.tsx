"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, Sparkles } from "lucide-react";
import GameCard from "@/components/GameCard";
import { GAMES } from "@/lib/games";
import {
  getGameCategories,
  POPULAR_SEARCH_TERMS,
  searchGamesWithMeta,
} from "@/lib/gameSearch";

export default function GameBrowser() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  const query = searchParams.get("q") ?? "";
  const selectedCategory = searchParams.get("category") ?? "All";

  const categories = useMemo(() => getGameCategories(GAMES), []);

  // Press "/" anywhere (outside inputs) to quickly focus the search bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTyping) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const syncUrl = (nextQuery: string, nextCategory: string) => {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextCategory && nextCategory !== "All") params.set("category", nextCategory);
    const qs = params.toString();
    router.replace(qs ? `/games?${qs}` : "/games", { scroll: false });
  };

  const handleQueryChange = (value: string) => {
    syncUrl(value, selectedCategory);
  };

  const handleCategoryChange = (category: string) => {
    syncUrl(query, category);
  };

  const handleClear = () => {
    router.replace("/games", { scroll: false });
    inputRef.current?.focus();
  };

  const results = searchGamesWithMeta(GAMES, query, selectedCategory);

  const isFiltered = query.trim().length > 0 || selectedCategory !== "All";

  return (
    <div className="space-y-8">
      {/* Search Bar & Filters */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder='Search games by name or keyword (e.g. "Pac-Man", "Wordle", "2 player", "car")...'
            aria-label="Search games"
            className="w-full pl-12 pr-20 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400 text-sm sm:text-base font-medium focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all"
          />
          {query ? (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-gray-500 hover:text-gray-900 hover:bg-gray-200/70 transition-colors"
            >
              <X className="w-4 h-4" />
              Clear
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md border border-gray-300 bg-white text-[11px] font-mono text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
              /
            </kbd>
          )}
        </div>

        {/* Popular Search Chips (shown when search is empty) */}
        {!query.trim() && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Try:
            </span>
            {POPULAR_SEARCH_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => handleQueryChange(term)}
                className="px-3 py-1 rounded-full text-xs font-medium bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 transition-colors"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100">
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleCategoryChange(category)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/20"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between px-1">
        <p className="text-sm font-medium text-gray-600">
          {isFiltered ? (
            <>
              Showing <span className="font-bold text-gray-900">{results.length}</span> of{" "}
              <span className="font-bold text-gray-900">{GAMES.length}</span> games
              {query.trim() && (
                <>
                  {" "}
                  for <span className="font-bold text-indigo-600">&ldquo;{query.trim()}&rdquo;</span>
                </>
              )}
              {selectedCategory !== "All" && (
                <>
                  {" "}
                  in <span className="font-bold text-gray-900">{selectedCategory}</span>
                </>
              )}
            </>
          ) : (
            <>
              All <span className="font-bold text-gray-900">{GAMES.length}</span> games
            </>
          )}
        </p>

        {isFiltered && (
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Game Grid or Empty State */}
      {results.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {results.map(({ game, matchedKeyword }) => (
            <div key={game.slug} className="relative flex flex-col">
              <GameCard {...game} />
              {matchedKeyword && (
                <div className="pointer-events-none absolute top-3 left-3 z-20">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-indigo-600/95 text-white shadow-sm backdrop-blur-sm">
                    Matches: {matchedKeyword}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 px-6 rounded-3xl bg-white border border-gray-200/80 shadow-sm">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gray-100 text-gray-400 mb-4">
            <Search className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-gray-900 mb-2">No games found</h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
            We couldn&apos;t find any game matching &ldquo;{query}&rdquo;
            {selectedCategory !== "All" ? ` in ${selectedCategory}` : ""}. Try another keyword like{" "}
            <span className="font-semibold text-gray-700">puzzle</span>,{" "}
            <span className="font-semibold text-gray-700">space</span>, or{" "}
            <span className="font-semibold text-gray-700">word</span>.
          </p>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors shadow-sm"
          >
            Clear search &amp; show all games
          </button>
        </div>
      )}
    </div>
  );
}
