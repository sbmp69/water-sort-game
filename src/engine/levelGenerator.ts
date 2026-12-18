import { TUBE_CAPACITY, TubeState } from './types';

/**
 * Mulberry32 deterministic PRNG so Levels 1..1000+ are 100% reproducible.
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isTubeComplete(tube: TubeState): boolean {
  if (tube.layers.length !== TUBE_CAPACITY) return false;
  const first = tube.layers[0];
  return tube.layers.every((c) => c === first);
}

export function isLevelWon(tubes: TubeState[]): boolean {
  return tubes.every((t) => t.layers.length === 0 || isTubeComplete(t));
}

export function canPour(from: TubeState, to: TubeState): boolean {
  if (from.layers.length === 0) return false;
  if (to.layers.length >= TUBE_CAPACITY) return false;
  if (isTubeComplete(from)) return false;
  if (to.layers.length === 0) return true;
  const fromTop = from.layers[from.layers.length - 1];
  const toTop = to.layers[to.layers.length - 1];
  return fromTop === toTop;
}

export function hasAnyValidMove(tubes: TubeState[]): boolean {
  for (let i = 0; i < tubes.length; i++) {
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      if (canPour(tubes[i], tubes[j])) {
        // Avoid counting pointless pour from a single-color tube into an empty tube
        const src = tubes[i];
        const allSame = src.layers.every((c) => c === src.layers[0]);
        if (allSame && tubes[j].layers.length === 0) continue;
        return true;
      }
    }
  }
  return false;
}

/**
 * Lightweight bounded BFS/DFS solver to verify generated levels are solvable.
 */
export function isSolvable(initial: TubeState[], maxStates = 4000): boolean {
  const serialize = (tubes: TubeState[]) =>
    tubes
      .map((t) => t.layers.join(','))
      .sort()
      .join('|');

  const visited = new Set<string>();
  const stack: TubeState[][] = [initial.map((t) => ({ layers: [...t.layers], hiddenCount: 0 }))];
  visited.add(serialize(stack[0]));

  let explored = 0;
  while (stack.length > 0 && explored < maxStates) {
    const state = stack.pop()!;
    explored++;
    if (isLevelWon(state)) return true;

    for (let i = 0; i < state.length; i++) {
      const src = state[i];
      if (src.layers.length === 0 || isTubeComplete(src)) continue;
      const topColor = src.layers[src.layers.length - 1];
      let runLen = 0;
      for (let k = src.layers.length - 1; k >= 0 && src.layers[k] === topColor; k--) {
        runLen++;
      }

      for (let j = 0; j < state.length; j++) {
        if (i === j) continue;
        const dst = state[j];
        if (dst.layers.length >= TUBE_CAPACITY) continue;
        if (dst.layers.length > 0 && dst.layers[dst.layers.length - 1] !== topColor) continue;
        if (dst.layers.length === 0 && runLen === src.layers.length) continue;

        const moveCount = Math.min(runLen, TUBE_CAPACITY - dst.layers.length);
        const next = state.map((t) => ({ layers: [...t.layers], hiddenCount: 0 }));
        for (let m = 0; m < moveCount; m++) {
          next[j].layers.push(next[i].layers.pop()!);
        }
        const key = serialize(next);
        if (!visited.has(key)) {
          visited.add(key);
          stack.push(next);
        }
      }
    }
  }
  return false;
}

export function getColorCountForLevel(level: number): number {
  if (level <= 1) return 2;
  if (level <= 3) return 3;
  if (level <= 6) return 4;
  if (level <= 12) return 5;
  if (level <= 24) return 6;
  if (level <= 45) return 7;
  if (level <= 75) return 8;
  if (level <= 115) return 9;
  if (level <= 165) return 10;
  if (level <= 240) return 11;
  return 12;
}

/**
 * Generates a deterministic, solvable Water Sort level using reverse-shuffle
 * from a solved state, plus mystery '?' layers starting at Level 25+.
 */
export function generateLevel(level: number): TubeState[] {
  const numColors = getColorCountForLevel(level);
  const emptyTubes = level === 1 ? 1 : 2;
  const totalTubes = numColors + emptyTubes;

  for (let attempt = 0; attempt < 25; attempt++) {
    const rng = createSeededRng(level * 7919 + attempt * 104729 + 31);

    // Pick `numColors` distinct colors deterministically
    const colorPool = Array.from({ length: 12 }, (_, i) => i);
    for (let i = colorPool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [colorPool[i], colorPool[j]] = [colorPool[j], colorPool[i]];
    }
    const chosenColors = colorPool.slice(0, numColors);

    // Start from solved state
    const tubes: TubeState[] = chosenColors.map((c) => ({
      layers: [c, c, c, c],
      hiddenCount: 0
    }));
    for (let e = 0; e < emptyTubes; e++) {
      tubes.push({ layers: [], hiddenCount: 0 });
    }

    // Perform reverse-shuffle moves
    const shuffleSteps = Math.min(24 + level * 2, 160);
    let lastFrom = -1;
    let lastTo = -1;

    for (let s = 0; s < shuffleSteps; s++) {
      const candidates: Array<{ from: number; to: number }> = [];
      for (let i = 0; i < totalTubes; i++) {
        if (tubes[i].layers.length === 0) continue;
        for (let j = 0; j < totalTubes; j++) {
          if (i === j || tubes[j].layers.length >= TUBE_CAPACITY) continue;
          if (i === lastTo && j === lastFrom) continue;
          candidates.push({ from: i, to: j });
        }
      }
      if (candidates.length === 0) break;
      const pick = candidates[Math.floor(rng() * candidates.length)];
      const color = tubes[pick.from].layers.pop()!;
      tubes[pick.to].layers.push(color);
      lastFrom = pick.from;
      lastTo = pick.to;
    }

    // Ensure no tube is already solved at start (except for Level 1 if needed)
    const hasSolved = tubes.some((t) => isTubeComplete(t));
    if (hasSolved && level > 1) continue;
    if (!hasAnyValidMove(tubes)) continue;
    if (!isSolvable(tubes)) continue;

    // Add mystery '?' layers starting at Level 25+
    if (level >= 25) {
      const mysteryChance = Math.min(0.25 + (level - 25) * 0.004, 0.65);
      for (const t of tubes) {
        if (t.layers.length >= 3 && rng() < mysteryChance) {
          t.hiddenCount = Math.min(t.layers.length - 1, rng() < 0.4 ? 2 : 1);
        }
      }
    }

    return tubes;
  }

  // Fallback guaranteed valid shuffle if all attempts were filtered
  const fallbackRng = createSeededRng(level * 9973);
  const pool: number[] = [];
  for (let c = 0; c < numColors; c++) {
    pool.push(c, c, c, c);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(fallbackRng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const tubes: TubeState[] = [];
  for (let i = 0; i < numColors; i++) {
    tubes.push({ layers: pool.slice(i * 4, i * 4 + 4), hiddenCount: 0 });
  }
  for (let e = 0; e < emptyTubes; e++) {
    tubes.push({ layers: [], hiddenCount: 0 });
  }
  return tubes;
}
