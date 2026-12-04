export interface MosaicInput {
  totalCount: number;
  viewportWidth: number;
  targetHeight: number;
  minTileWidth: number;
  minTileHeight: number;
  gutter: number;
  aspectRatio: number;
  expandedBatches?: number;
  batchSize?: number;
}

export interface MosaicGeometry {
  columns: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  visibleCount: number;
  remainingCount: number;
  seeMoreRequired: boolean;
  rowDistribution: number[];
  orphanBalanced: boolean;
}

/**
 * Mathematical Auto-Sizing & Last-Row Orphan Balancing Engine
 * Guarantees legible portrait tiles across 1080p, 1440p, 4K, and Ultrawide screens.
 */
export function computeBalancedMosaic(input: MosaicInput): MosaicGeometry {
  const N = Math.max(0, Math.floor(input.totalCount));
  const W = Math.max(320, input.viewportWidth);
  const H = Math.max(360, input.targetHeight);
  const g = Math.max(8, input.gutter);
  const minW = Math.max(130, input.minTileWidth);
  const minH = Math.max(160, input.minTileHeight);
  const aspect = Math.max(0.55, Math.min(1.25, input.aspectRatio || 0.8));
  const batchSize = Math.max(4, input.batchSize ?? 12);
  const extraBatches = Math.max(0, input.expandedBatches ?? 0);

  if (N === 0) {
    return {
      columns: 1,
      rows: 0,
      tileWidth: minW,
      tileHeight: minH,
      visibleCount: 0,
      remainingCount: 0,
      seeMoreRequired: false,
      rowDistribution: [],
      orphanBalanced: false,
    };
  }

  // Max columns that preserve minTileWidth
  const maxCols = Math.max(1, Math.floor((W + g) / (minW + g)));
  // Ideal columns balancing visual density and target height
  let cols = Math.min(N, maxCols);

  // Choose tile width & constrained height
  let tileW = (W - g * (cols - 1)) / cols;
  let tileH = Math.max(minH, Math.round(tileW / aspect));

  // If fewer items than maxCols, avoid giant stretched cards
  const maxComfortWidth = Math.max(minW * 1.45, 310);
  if (tileW > maxComfortWidth && N < maxCols) {
    tileW = maxComfortWidth;
    tileH = Math.max(minH, Math.round(tileW / aspect));
  }

  // Max rows that comfortably fit inside initial viewport budget H_target
  const maxInitialRows = Math.max(2, Math.floor((H + g) / (tileH + g)));
  const maxInitialVisible = Math.max(cols * 2, cols * maxInitialRows);

  let visibleCount = Math.min(N, maxInitialVisible + extraBatches * batchSize);
  // Snap initial capped view to clean full rows when remaining items exist
  if (extraBatches === 0 && N > maxInitialVisible) {
    visibleCount = Math.min(N, Math.max(cols * 2, Math.floor(maxInitialVisible / cols) * cols));
  }

  // Compute row distribution with automatic Last-Row Orphan Balancer
  const rows = Math.ceil(visibleCount / cols);
  const rowDistribution: number[] = [];
  let remaining = visibleCount;
  for (let r = 0; r < rows; r++) {
    const count = Math.min(cols, remaining);
    rowDistribution.push(count);
    remaining -= count;
  }

  let orphanBalanced = false;
  if (rowDistribution.length >= 2) {
    const last = rowDistribution[rowDistribution.length - 1];
    const prev = rowDistribution[rowDistribution.length - 2];
    if (last === 1 || (cols >= 4 && last < Math.ceil(cols * 0.45))) {
      const combined = last + prev;
      const firstHalf = Math.ceil(combined / 2);
      const secondHalf = combined - firstHalf;
      rowDistribution[rowDistribution.length - 2] = firstHalf;
      rowDistribution[rowDistribution.length - 1] = secondHalf;
      orphanBalanced = true;
    }
  }

  const remainingCount = Math.max(0, N - visibleCount);

  return {
    columns: cols,
    rows: rowDistribution.length,
    tileWidth: Math.round(tileW),
    tileHeight: Math.round(tileH),
    visibleCount,
    remainingCount,
    seeMoreRequired: remainingCount > 0,
    rowDistribution,
    orphanBalanced,
  };
}
