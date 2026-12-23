const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');
const root = path.resolve(__dirname, '..');
const res = path.join(root, 'android/app/src/main/res');
const mark = require('../src/academy/mark.json');

test('adaptive foreground preserves the complete mark inside a circular mask', () => {
  const xml = fs.readFileSync(path.join(res, 'drawable/lingora_foreground.xml'), 'utf8');
  const size = Number(xml.match(/android:viewportWidth="(\d+)"/)[1]);
  const offset = (size - 40) / 2;
  assert(xml.includes('android:translateX="' + offset + '" android:translateY="' + offset + '"'));
  for (const [fill, d] of mark)
    assert(xml.includes('android:fillColor="' + fill + '" android:pathData="' + d + '"'));
  const image = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 ' +
      size +
      ' ' +
      size +
      '"><g transform="translate(' +
      offset +
      ' ' +
      offset +
      ')">' +
      mark.map(([color, d]) => '<path fill="' + color + '" d="' + d + '"/>').join('') +
      '</g></svg>',
  ).render();
  const pixels = image.pixels;
  let radius = 0;
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 1024; x++) {
      if (pixels[4 * (1024 * y + x) + 3]) radius = Math.max(radius, Math.hypot(x - 511.5, y - 511.5));
    }
  assert(radius > 240 && radius <= (1024 * 33) / 108);
  assert.deepEqual(image.asPng(), fs.readFileSync(path.join(root, 'assets/images/lingora-adaptive.png')));
});

test('launcher and splash resources have the expected dimensions at each density', () => {
  function square(file, width) {
    const png = fs.readFileSync(file);
    assert.equal(png.readUInt32BE(16), width);
    assert.equal(png.readUInt32BE(20), width);
  }
  square(path.join(root, 'assets/images/lingora-icon.png'), 1024);
  square(path.join(root, 'assets/images/lingora-logo.png'), 512);
  for (const [density, width] of Object.entries({
    mdpi: 96,
    hdpi: 144,
    xhdpi: 192,
    xxhdpi: 288,
    xxxhdpi: 384,
    nodpi: 192,
  })) {
    square(path.join(res, 'drawable-' + density, 'splashscreen_logo.png'), width);
  }
});
