const assert = require('node:assert/strict');
const path = require('node:path');

async function layout(page, screen, target) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const failures = await page.evaluate(() => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('document overflow');
    const selector = '[role=button],[role=tab],[role=radio],input,textarea';
    const controls = [];
    const dialog = document.querySelector('[role=dialog]');
    for (const el of (dialog || document).querySelectorAll(selector)) {
      if (
        el.closest('[aria-hidden=true]') ||
        !el.getClientRects().length ||
        getComputedStyle(el).visibility === 'hidden'
      )
        continue;
      const r = el.getBoundingClientRect();
      const label = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 32);
      if (!r.width || !r.height) continue;
      if (r.left < -1 || r.right > innerWidth + 1)
        issues.push(label + ' off screen ' + Math.round(r.left) + '..' + Math.round(r.right));
      if (r.width < 47.9 || r.height < 47.9)
        issues.push(label + ' small ' + Math.round(r.width) + 'x' + Math.round(r.height));
      if (!el.matches('input,textarea') && el.scrollWidth > el.clientWidth + 1)
        issues.push(label + ' overflowing contents');
      // Compare siblings in the same scroll viewport, including below the fold.
      let parent = el.parentElement;
      while (parent && !['auto', 'scroll'].includes(getComputedStyle(parent).overflowY))
        parent = parent.parentElement;
      for (const other of controls) {
        if (parent !== other.parent) continue;
        const b = other.r;
        const dx = Math.min(r.right, b.right) - Math.max(r.left, b.left);
        const dy = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
        if (dx > -3.9 && dy > -3.9) issues.push(label + ' touches ' + other.label);
      }
      controls.push({ r, parent, label });
    }
    if (!controls.length) issues.push('no interactive content');
    return issues.slice(0, 8);
  });
  assert.deepEqual(failures, [], screen + ' ' + page.viewportSize().width + 'px ' + failures.join(', '));
  if (target) await page.screenshot({ path: path.join(target, screen + '.png') });
}
module.exports = layout;
