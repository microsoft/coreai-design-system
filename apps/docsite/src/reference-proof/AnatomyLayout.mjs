// Copyright (c) Microsoft Corporation.
// Licensed under the MIT license.

const edgeTolerance = 2;
const dotSpacing = 8;
const edgeInset = 6;
const laneSpacing = 3;
const approach = 10;
const rowSpacing = 6;
const cost = { facing: 0, horizontal: 15, opposite: 30, shared: 10, row: 40, crowded: 100 };

const right = (box) => box.left + box.width;
const bottom = (box) => box.top + box.height;

/** Counts other parts with an edge on the same line that also covers this point. */
function sharedAt(box, boxes, edge, x, y) {
  return boxes.filter((other) => {
    if (other === box) return false;
    if (edge === 'left' || edge === 'right') {
      const covers = y >= other.top - edgeTolerance && y <= bottom(other) + edgeTolerance;
      return covers && [other.left, right(other)].some((ox) => Math.abs(ox - x) <= edgeTolerance);
    }
    const covers = x >= other.left - edgeTolerance && x <= right(other) + edgeTolerance;
    return covers && [other.top, bottom(other)].some((oy) => Math.abs(oy - y) <= edgeTolerance);
  }).length;
}

const crowdedAt = (anchors, x, y) =>
  anchors.some((anchor) => Math.hypot(anchor.anchorX - x, anchor.anchorY - y) < dotSpacing);

/** Whether an earlier leader on the same side already runs horizontally along this row. */
const rowTaken = (anchors, side, y) =>
  anchors.some((anchor) => anchor.side === side && Math.abs(anchor.targetY - y) < rowSpacing);

function range(start, end, inset) {
  const pad = Math.min(inset, (end - start) / 2);
  const values = [];
  for (let value = start + pad; value <= end - pad + 0.5; value += 2) values.push(value);
  return values;
}

/**
 * Picks a point on one of the box's edges that no other part's edge or earlier anchor covers,
 * so the leader ends somewhere that belongs to this part alone. The edge facing the marker
 * gutter wins unless it is shared; then the top or bottom edge, then the far side.
 */
function chooseAnchor(box, boxes, anchors, side) {
  const far = side === 'left' ? 'right' : 'left';
  const candidates = [];
  for (const [edge, base] of [
    [side, cost.facing],
    [far, cost.opposite],
  ]) {
    const x = edge === 'left' ? box.left : right(box);
    const center = box.top + box.height / 2;
    for (const y of range(box.top, bottom(box), edgeInset))
      candidates.push({ edge, x, y, row: y, base, tie: Math.abs(y - center) / box.height });
  }
  for (const edge of ['top', 'bottom']) {
    const y = edge === 'top' ? box.top : bottom(box);
    const near = side === 'left' ? box.left : right(box);
    for (const x of range(box.left, right(box), edgeInset))
      candidates.push({
        edge,
        x,
        y,
        row: edge === 'top' ? y - approach : y + approach,
        base: cost.horizontal,
        tie: Math.abs(x - near) / box.width,
      });
  }
  let best;
  for (const candidate of candidates) {
    const score =
      candidate.base +
      sharedAt(box, boxes, candidate.edge, candidate.x, candidate.y) * cost.shared +
      (crowdedAt(anchors, candidate.x, candidate.y) ? cost.crowded : 0) +
      (rowTaken(anchors, side, candidate.row) ? cost.row : 0) +
      candidate.tie;
    if (!best || score < best.score) best = { ...candidate, score };
  }
  return best;
}

/** Stacks markers in a gutter column, keeping each as close to its target as spacing allows. */
function stackMarkers(items, markerSize, height) {
  const step = markerSize + 4;
  const radius = markerSize / 2;
  const sorted = [...items].sort((a, b) => a.targetY - b.targetY);
  let previous = -Infinity;
  for (const item of sorted) {
    item.markerY = Math.max(item.targetY, previous + step, radius + 2);
    previous = item.markerY;
  }
  let limit = height - radius - 2;
  for (const item of sorted.reverse()) {
    if (item.markerY > limit) item.markerY = limit;
    limit = item.markerY - step;
  }
}

/** Slides side-edge anchors onto their marker's row when that point is still unambiguous. */
function straighten(item, box, boxes, anchors) {
  if (item.edge !== 'left' && item.edge !== 'right') return;
  const y = item.markerY;
  if (y < box.top + Math.min(edgeInset, box.height / 2)) return;
  if (y > bottom(box) - Math.min(edgeInset, box.height / 2)) return;
  if (sharedAt(box, boxes, item.edge, item.anchorX, y) > item.shared) return;
  const others = anchors.filter((anchor) => anchor !== item);
  if (crowdedAt(others, item.anchorX, y)) return;
  item.anchorY = y;
}

/**
 * Assigns each jogging leader a vertical lane in the gutter. Lanes step toward the content in
 * stacking order so a leader's vertical run never crosses a neighbour's horizontal one.
 */
function assignLanes(items, side, markerEdge) {
  const direction = side === 'left' ? 1 : -1;
  const jogging = items.filter(
    (item) =>
      (item.edge === 'left' || item.edge === 'right') &&
      Math.abs(item.markerY - item.anchorY) > 0.5,
  );
  const down = jogging
    .filter((item) => item.markerY > item.anchorY)
    .sort((a, b) => a.anchorY - b.anchorY);
  const up = jogging
    .filter((item) => item.markerY < item.anchorY)
    .sort((a, b) => b.anchorY - a.anchorY);
  for (const group of [down, up])
    group.forEach((item, index) => {
      item.laneX = markerEdge + direction * (4 + index * laneSpacing);
    });
}

function leaderPoints(item, radius) {
  const start = { x: item.markerX + (item.side === 'left' ? radius : -radius), y: item.markerY };
  const end = { x: item.anchorX, y: item.anchorY };
  if (item.edge === 'top' || item.edge === 'bottom') return [start, { x: end.x, y: start.y }, end];
  if (item.laneX === undefined) return [start, end];
  return [start, { x: item.laneX, y: start.y }, { x: item.laneX, y: end.y }, end];
}

export function layoutAnatomy(boxes, bounds, { markerSize = 20, gap = 16, content } = {}) {
  if (!boxes.length) return [];
  const radius = markerSize / 2;
  const partLeft = Math.min(...boxes.map((box) => box.left));
  const partRight = Math.max(...boxes.map(right));
  const minLeft = Math.min(partLeft, content?.left ?? partLeft);
  const maxRight = Math.max(partRight, content ? right(content) : partRight);
  const middle = (partLeft + partRight) / 2;
  const gutters = {
    left: Math.max(radius + 2, minLeft - gap - radius),
    right: Math.min(bounds.width - radius - 2, maxRight + gap + radius),
  };
  // Text beside the parts (e.g. an inline label) would sit under leaders on that side.
  const blocked = {
    left: partLeft - minLeft > gap / 2,
    right: maxRight - partRight > gap / 2,
  };
  const opposite = (side) => (side === 'left' ? 'right' : 'left');
  const items = [];
  const step = markerSize + 4;
  const crowding = (side, y) =>
    items.filter((item) => item.side === side && Math.abs(item.targetY - y) < step).length;
  for (const box of boxes) {
    const center = box.left + box.width / 2;
    let preferred = center <= middle ? 'left' : 'right';
    if (blocked[preferred] && !blocked[opposite(preferred)]) preferred = opposite(preferred);
    const centered = Math.abs(center - middle) < (partRight - partLeft) * 0.1;
    let side = preferred;
    let anchor = chooseAnchor(box, boxes, items, side);
    if (centered && !blocked[opposite(side)]) {
      const other = opposite(side);
      const alternative = chooseAnchor(box, boxes, items, other);
      if (
        crowding(other, alternative.y) < crowding(side, anchor.y) &&
        alternative.score <= anchor.score + cost.shared
      ) {
        side = other;
        anchor = alternative;
      }
    }
    const targetY =
      anchor.edge === 'top'
        ? anchor.y - approach
        : anchor.edge === 'bottom'
          ? anchor.y + approach
          : anchor.y;
    items.push({
      key: box.key,
      box,
      side,
      edge: anchor.edge,
      shared: sharedAt(box, boxes, anchor.edge, anchor.x, anchor.y),
      anchorX: anchor.x,
      anchorY: anchor.y,
      markerX: gutters[side],
      targetY,
    });
  }
  for (const side of ['left', 'right']) {
    const column = items.filter((item) => item.side === side);
    stackMarkers(column, markerSize, bounds.height);
    for (const item of column) straighten(item, item.box, boxes, items);
    assignLanes(column, side, gutters[side] + (side === 'left' ? radius : -radius));
  }
  return items.map((item) => ({
    key: item.key,
    side: item.side,
    edge: item.edge,
    anchorX: item.anchorX,
    anchorY: item.anchorY,
    markerX: item.markerX,
    markerY: item.markerY,
    points: leaderPoints(item, radius),
  }));
}
