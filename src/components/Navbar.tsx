/* eslint-disable */
import Link from 'next/link';
import Image from 'next/image';
import NavbarSearch from '@/components/NavbarSearch';
import { isWishTreeAvailable } from '@/lib/seasonal';

export default function Navbar() {
  const showWishTree = isWishTreeAvailable();

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <div className="flex items-center shrink-0">
            <Link href="/" className="flex items-center gap-2 text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-400">
              <Image src="/logo.png" alt="EG ZONE Logo" width={32} height={32} className="rounded-full shadow-sm" />
              EG ZONE
            </Link>
          </div>
          <div className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <Link href="/games" className="hover:text-gray-900 text-gray-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">Games</Link>
            {showWishTree && (
              <Link href="/christmas-wish-tree" className="hover:text-amber-700 text-amber-600 px-3 py-2 rounded-md text-sm font-semibold transition-colors">Wish Tree</Link>
            )}
            <Link href="/categories" className="hover:text-gray-900 text-gray-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">Categories</Link>
            <Link href="/leaderboard" className="hover:text-gray-900 text-gray-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">Leaderboard</Link>
            <Link href="/blog" className="hover:text-gray-900 text-gray-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">Blog</Link>
            <Link href="/about" className="hover:text-gray-900 text-gray-600 px-3 py-2 rounded-md text-sm font-medium transition-colors">About</Link>
          </div>
          <div className="flex items-center gap-2">
            <NavbarSearch />
            <Link href="/games" className="md:hidden text-sm text-indigo-600 font-bold shrink-0">Play</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
