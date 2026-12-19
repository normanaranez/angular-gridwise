// The non-blocking visual-parity report (spec §5.4): Angular's visual baselines against React's at the pin.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { compareImages, renderReport } from './visual-parity.mjs';

function png(width, height, paint = () => [255, 255, 255]) {
  const img = new PNG({ width, height });
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [r, g, b] = paint(x, y);
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  return PNG.sync.write(img);
}

test('identical images differ by 0', () => {
  assert.equal(compareImages(png(2, 2), png(2, 2)).diffRatio, 0);
});

test('one changed pixel of four differs by 0.25', () => {
  const r = compareImages(png(2, 2), png(2, 2, (x, y) => (x === 0 && y === 0 ? [0, 0, 0] : [255, 255, 255])));
  assert.equal(r.diffPixels, 1);
  assert.equal(r.diffRatio, 0.25);
});

test('images of different sizes compare the area both share and report both sizes', () => {
  const r = compareImages(png(3, 2), png(2, 2));
  assert.deepEqual([r.a, r.b, r.width, r.height, r.diffRatio], [
    { width: 3, height: 2 }, { width: 2, height: 2 }, 2, 2, 0,
  ]);
});

test('the report prints one row per snapshot, the ratio as a percentage, and an error row', () => {
  const md = renderReport([
    { name: 'default-light', result: { a: { width: 808, height: 523 }, b: { width: 1032, height: 523 }, width: 808, height: 523, diffPixels: 4226, diffRatio: 0.01 } },
    { name: 'antd-dark', error: 'no React baseline at the pin' },
  ]);
  assert.match(md, /\| default-light \| 808×523 \| 1032×523 \| 1\.00% \|/);
  assert.match(md, /\| antd-dark \| – \| – \| error: no React baseline at the pin \|/);
});
