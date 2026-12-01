import test from 'node:test';
import assert from 'node:assert/strict';

// Pure shortest-column masonry helper matching GifMasonryGrid.jsx
function distributeMasonryColumns(items, columnCount = 2) {
  const count = Math.max(1, columnCount);
  const columns = Array.from({ length: count }, () => []);
  const heights = new Array(count).fill(0);

  for (const item of items || []) {
    if (!item || !item.id) continue;
    const width = Number(item.width) > 0 ? Number(item.width) : 300;
    const height = Number(item.height) > 0 ? Number(item.height) : 200;
    const normalizedHeight = height / width;

    let shortestIndex = 0;
    for (let i = 1; i < count; i += 1) {
      if (heights[i] < heights[shortestIndex]) shortestIndex = i;
    }

    columns[shortestIndex].push({ ...item, width, height });
    heights[shortestIndex] += normalizedHeight;
  }
  return columns;
}

function computeBoundingBoxes(columns, containerWidth, gap = 8) {
  const colWidth = (containerWidth - gap * (columns.length - 1)) / columns.length;
  const boxes = [];

  columns.forEach((col, colIdx) => {
    let y = 0;
    const x = colIdx * (colWidth + gap);
    for (const item of col) {
      const h = colWidth * (item.height / item.width);
      boxes.push({ id: item.id, col: colIdx, left: x, top: y, right: x + colWidth, bottom: y + h });
      y += h + gap;
    }
  });
  return boxes;
}

function assertNoOverlaps(boxes) {
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const overlapX = a.left < b.right && a.right > b.left;
      const overlapY = a.top < b.bottom && a.bottom > b.top;
      assert.equal(overlapX && overlapY, false, `Tiles ${a.id} and ${b.id} overlapped`);
    }
  }
}

test('masonry layout never overlaps at mobile (360px, 2 cols) or desktop (480px, 3 cols)', () => {
  const sampleGifs = [
    { id: '1', width: 200, height: 400 },
    { id: '2', width: 400, height: 200 },
    { id: '3', width: 300, height: 300 },
    { id: '4', width: 250, height: 350 },
    { id: '5', width: 320, height: 180 },
    { id: '6', width: 200, height: 260 },
  ];

  const mobileCols = distributeMasonryColumns(sampleGifs, 2);
  assertNoOverlaps(computeBoundingBoxes(mobileCols, 360, 8));

  const desktopCols = distributeMasonryColumns(sampleGifs, 3);
  assertNoOverlaps(computeBoundingBoxes(desktopCols, 480, 8));

  // Simulate dropping a failed tile and re-laying out
  const afterFailure = sampleGifs.filter((g) => g.id !== '2');
  const colsAfterFailure = distributeMasonryColumns(afterFailure, 2);
  assertNoOverlaps(computeBoundingBoxes(colsAfterFailure, 360, 8));
  assert.equal(colsAfterFailure.flat().length, 5);
});
