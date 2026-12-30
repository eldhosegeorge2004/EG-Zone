/* eslint-disable */
import { Suspense } from "react";
import GameBrowser from "@/components/GameBrowser";
import { Gamepad2 } from "lucide-react";

export default function GamesPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center justify-center p-4 bg-indigo-100 rounded-2xl mb-6 shadow-sm">
          <Gamepad2 className="w-8 h-8 text-indigo-600" />
        </div>
        <h1 className="text-4xl font-black text-gray-900 tracking-tight mb-4">All Games</h1>
        <p className="text-gray-600 max-w-2xl mx-auto font-medium text-lg">
          Explore our collection of premium mini-games. Search by name, classic alias, or genre and start playing instantly.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-24 rounded-3xl bg-gray-100 animate-pulse" />
        }
      >
        <GameBrowser />
      </Suspense>
    </div>
  );
}
