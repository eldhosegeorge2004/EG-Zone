import { Game } from "./games";

export interface GameSearchResult {
  game: Game;
  score: number;
  matchedKeyword?: string;
}

export const POPULAR_SEARCH_TERMS = [
  "Pac-Man",
  "Wordle",
  "Space",
  "Chess",
  "2 Player",
  "Car",
  "Tetris",
  "Reflex",
  "Math",
  "Daily",
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compact(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Search and rank games across title, slug, keywords/aliases, category, and description.
 * Handles punctuation differences (e.g. "pac-man" -> "pacman", "tic tac toe" -> "tictactoe").
 */
export function searchGamesWithMeta(
  games: Game[],
  rawQuery: string,
  category = "All"
): GameSearchResult[] {
  const categoryFiltered =
    category && category !== "All"
      ? games.filter((g) => g.category.toLowerCase() === category.toLowerCase())
      : games;

  const qNorm = normalize(rawQuery);
  const qCompact = compact(rawQuery);

  if (!qNorm) {
    return categoryFiltered.map((game) => ({ game, score: 0 }));
  }

  const tokens = qNorm.split(" ").filter(Boolean);
  const results: GameSearchResult[] = [];

  for (const game of categoryFiltered) {
    const titleNorm = normalize(game.title);
    const titleCompact = compact(game.title);
    const slugCompact = compact(game.slug);
    const categoryNorm = normalize(game.category);
    const descNorm = normalize(game.description);
    const keywordsNorm = game.keywords.map((kw) => ({
      raw: kw,
      norm: normalize(kw),
      compact: compact(kw),
    }));

    let score = 0;
    let matchedKeyword: string | undefined;

    // Exact or compact title/slug match
    if (titleNorm === qNorm || titleCompact === qCompact || slugCompact === qCompact) {
      score += 120;
    } else if (titleNorm.startsWith(qNorm) || titleCompact.startsWith(qCompact)) {
      score += 90;
    } else if (titleNorm.includes(qNorm) || titleCompact.includes(qCompact)) {
      score += 70;
    } else if (slugCompact.includes(qCompact)) {
      score += 65;
    }

    // Keyword / alias matching
    for (const kw of keywordsNorm) {
      if (kw.norm === qNorm || kw.compact === qCompact) {
        score += 85;
        matchedKeyword = matchedKeyword ?? kw.raw;
        break;
      }
      if (kw.norm.startsWith(qNorm) || (qCompact.length >= 2 && kw.compact.startsWith(qCompact))) {
        score += 60;
        matchedKeyword = matchedKeyword ?? kw.raw;
      } else if (kw.norm.includes(qNorm) || (qCompact.length >= 3 && kw.compact.includes(qCompact))) {
        score += 45;
        matchedKeyword = matchedKeyword ?? kw.raw;
      }
    }

    // Category match
    if (categoryNorm === qNorm) {
      score += 40;
    } else if (categoryNorm.includes(qNorm)) {
      score += 25;
    }

    // Description match
    if (descNorm.includes(qNorm)) {
      score += 20;
    }

    // Multi-word token matching so queries like "2 player board" or "daily word" work
    if (tokens.length > 1) {
      const haystack = [
        titleNorm,
        slugCompact,
        categoryNorm,
        descNorm,
        ...keywordsNorm.map((k) => k.norm),
      ].join(" ");

      const allTokensMatch = tokens.every((token) => haystack.includes(token));
      if (allTokensMatch) {
        score += 35;
        if (!matchedKeyword) {
          const hit = keywordsNorm.find((k) => tokens.some((t) => k.norm.includes(t)));
          matchedKeyword = hit?.raw;
        }
      }
    }

    if (score > 0) {
      // Only show matchedKeyword badge when the title itself didn't already contain the full query
      const titleAlreadyClear = titleNorm.includes(qNorm) || titleCompact.includes(qCompact);
      results.push({
        game,
        score,
        matchedKeyword: titleAlreadyClear ? undefined : matchedKeyword,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score || a.game.title.localeCompare(b.game.title));
}

export function getGameCategories(games: Game[]): string[] {
  return ["All", ...Array.from(new Set(games.map((g) => g.category))).sort()];
}
