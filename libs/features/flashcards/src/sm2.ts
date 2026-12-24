export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';
export interface SrsState { repetitions: number; easeFactor: number; intervalDays: number; dueAt: Date; }

/** SM-2 derived scheduler. Ratings map to SM-2 quality 0, 3, 4, 5. */
export function scheduleReview(current: SrsState, rating: ReviewRating, reviewedAt = new Date()): SrsState {
  const quality = { again: 0, hard: 3, good: 4, easy: 5 }[rating];
  const easeFactor = Math.max(1.3, current.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
  const repetitions = quality < 3 ? 0 : current.repetitions + 1;
  const intervalDays = quality < 3 ? 1 : repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.max(1, Math.round(current.intervalDays * easeFactor));
  const dueAt = new Date(reviewedAt); dueAt.setDate(dueAt.getDate() + intervalDays);
  return { repetitions, easeFactor: Number(easeFactor.toFixed(2)), intervalDays, dueAt };
}
