"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X, ArrowRight } from "lucide-react";
import { GAMES } from "@/lib/games";
import { searchGamesWithMeta } from "@/lib/gameSearch";

export default function NavbarSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchGamesWithMeta(GAMES, query).slice(0, 6);
  }, [query]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus mobile input when overlay opens
  useEffect(() => {
    if (mobileOpen) {
      mobileInputRef.current?.focus();
    }
  }, [mobileOpen]);

  const handleClose = () => {
    setIsOpen(false);
    setMobileOpen(false);
    setActiveIndex(-1);
  };

  const handleNavigate = (slug: string) => {
    setQuery("");
    handleClose();
    router.push(`/games/${slug}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (activeIndex >= 0 && results[activeIndex]) {
      handleNavigate(results[activeIndex].game.slug);
      return;
    }

    handleClose();
    router.push(`/games?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      handleClose();
      return;
    }
    if (results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    }
  };

  const renderDropdown = (isMobile = false) => {
    if (!query.trim()) return null;

    return (
      <div
        className={`${
          isMobile
            ? "mt-3 w-full"
            : "absolute right-0 mt-2 w-80 sm:w-96 z-50"
        } rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden`}
      >
        {results.length > 0 ? (
          <div className="divide-y divide-gray-100">
            <ul className="max-h-80 overflow-y-auto py-1">
              {results.map(({ game, matchedKeyword }, idx) => (
                <li key={game.slug}>
                  <Link
                    href={`/games/${game.slug}`}
                    onClick={() => {
                      setQuery("");
                      handleClose();
                    }}
                    className={`flex items-center gap-3 px-3.5 py-2.5 transition-colors ${
                      idx === activeIndex ? "bg-indigo-50" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="relative w-12 h-8 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                      <Image
                        src={game.image}
                        alt={game.title}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-900 truncate">
                          {game.title}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 shrink-0">
                          {game.category}
                        </span>
                      </div>
                      {matchedKeyword ? (
                        <p className="text-[11px] font-medium text-indigo-600 truncate">
                          Matches keyword: &ldquo;{matchedKeyword}&rdquo;
                        </p>
                      ) : (
                        <p className="text-[11px] text-gray-500 truncate">
                          {game.description}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                const q = query.trim();
                handleClose();
                router.push(`/games?q=${encodeURIComponent(q)}`);
              }}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50 transition-colors"
            >
              See all results for &ldquo;{query.trim()}&rdquo;
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="px-4 py-6 text-center text-sm text-gray-500">
            No games found for &ldquo;{query.trim()}&rdquo;
          </div>
        )}
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative flex items-center">
      {/* Desktop Inline Search */}
      <form onSubmit={handleSubmit} className="hidden lg:block relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={desktopInputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search games..."
          aria-label="Search games"
          className="w-48 xl:w-60 pl-9 pr-8 py-1.5 rounded-full bg-gray-100/90 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 transition-all"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(-1);
              desktopInputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {isOpen && renderDropdown(false)}
      </form>

      {/* Mobile / Tablet Search Icon Button */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-label="Open game search"
        className="lg:hidden p-2 rounded-full text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
      >
        <Search className="w-5 h-5" />
      </button>

      {/* Mobile Search Modal */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-gray-900/40 backdrop-blur-sm p-4 pt-16">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 p-4 max-w-lg mx-auto">
            <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={mobileInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(-1);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search games or keywords..."
                  aria-label="Search games"
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-indigo-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="text-sm font-semibold text-gray-600 hover:text-gray-900 px-2 py-1"
              >
                Cancel
              </button>
            </form>
            {renderDropdown(true)}
          </div>
        </div>
      )}
    </div>
  );
}
