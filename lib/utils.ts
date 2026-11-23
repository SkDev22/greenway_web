import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Column classes for a grid of cards, chosen from how many cards there are, so rows fill the width
 * on large screens instead of leaving an empty third column (2 cards) or one orphan below (4 cards).
 * Mobile is always one column.
 */
export function cardGridCols(count: number) {
  if (count === 2) return "sm:grid-cols-2";
  if (count === 4) return "sm:grid-cols-2 lg:grid-cols-4";
  return "sm:grid-cols-2 lg:grid-cols-3";
}
