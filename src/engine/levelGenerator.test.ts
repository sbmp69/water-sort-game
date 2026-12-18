import { describe, expect, it } from 'vitest';
import {
  generateLevel,
  hasAnyValidMove,
  isLevelWon,
  isSolvable
} from './levelGenerator';

describe('Level Generator (Levels 1-100)', () => {
  it('generates deterministic, solvable levels with valid moves for Levels 1-100', () => {
    for (let lvl = 1; lvl <= 100; lvl++) {
      const tubes = generateLevel(lvl);
      expect(tubes.length).toBeGreaterThanOrEqual(3);
      expect(isLevelWon(tubes)).toBe(false);
      expect(hasAnyValidMove(tubes)).toBe(true);
      expect(isSolvable(tubes, 6000)).toBe(true);

      // Verify determinism
      const again = generateLevel(lvl);
      expect(again).toEqual(tubes);
    }
  });
});
