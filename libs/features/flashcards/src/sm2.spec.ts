import { describe, expect, it } from 'vitest';
import { scheduleReview } from './sm2';
const state = { repetitions: 0, easeFactor: 2.5, intervalDays: 0, dueAt: new Date('2026-01-01') };
describe('SM-2 scheduling', () => {
  it('starts successful learning at one day', () => expect(scheduleReview(state,'good',new Date('2026-01-01')).intervalDays).toBe(1));
  it('resets a lapse and constrains ease', () => { const next = scheduleReview({ ...state, repetitions: 3, intervalDays: 15, easeFactor: 1.3 },'again'); expect(next.repetitions).toBe(0); expect(next.easeFactor).toBe(1.3); });
});
