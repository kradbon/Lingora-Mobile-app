const assert = require('node:assert/strict');
const path = require('node:path');

// Drive the browser with keys only. Never focus a locator to make a test pass.
module.exports = async function verifyKeyboard(page, url, target) {
  const key = (name) => page.keyboard.press(name);
  const role = (type, name) => page.getByRole(type, { name, exact: true });
  const button = (name) => role('button', name);
  const active = page.locator(':focus');
  async function expectFocus(locator) {
    try {
      await locator.and(active).waitFor({ timeout: 2200 });
    } catch (e) {
      console.error(
        'Unexpected focus:',
        await active.evaluateAll((nodes) =>
          nodes.map((n) => [n.tagName, n.getAttribute('aria-label'), n.textContent.slice(0, 60)]),
        ),
      );
      throw e;
    }
    const visible = await locator.and(active).evaluate((el) => {
      const b = el.getBoundingClientRect();
      const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
      const style = getComputedStyle(el);
      return el.contains(hit) && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2;
    });
    assert(visible, 'Hidden or missing focus ring on ' + locator);
  }
  async function move(name, locator) {
    await key(name);
    await expectFocus(locator);
  }
  const tab = (name) => move('Tab', button(name));
  async function seek(locator, direction = 'Tab') {
    for (let i = 0; i < 20; i++) {
      if (await locator.and(active).count()) return expectFocus(locator);
      await key(direction);
      assert(!(await page.locator('body:focus').count()), 'Lost focus looking for ' + locator);
    }
    throw Error('Cannot reach ' + locator);
  }
  const heading = (name) => role('heading', name);
  const shot = (name) => page.screenshot({ path: path.join(target, 'keyboard-' + name + '.png') });
  const feedback = (text) => page.locator('[aria-live=polite]').filter({ hasText: text });
  await page.goto(url);
  await button('Set up a plan').waitFor();
  await tab('Profile');
  await tab('Start lesson');
  await tab('Set up a plan');
  await move('Enter', button('Cancel'));
  await tab('English');
  await move('Shift+Tab', button('Cancel'));
  await move('Escape', button('Set up a plan'));
  await move('Enter', button('Cancel'));
  await move('Shift+Tab', button('Save plan'));
  await move('Tab', button('Cancel'));
  await move('Shift+Tab', button('Save plan'));
  await move('Shift+Tab', button('Quick check (optional)'));
  await key('Enter');
  await tab('=');
  await move('Shift+Tab', button('15 min'));
  await tab('=');
  await tab('echo');
  await tab('.');
  await tab('+');
  await tab('Skip');
  assert(await button('Save plan').isDisabled());
  await move('Tab', button('Cancel'));
  await move('Shift+Tab', button('Skip'));
  await move('Enter', button('Quick check (optional)'));
  await move('Escape', button('Set up a plan'));
  await move('Enter', button('Cancel'));
  await move('Shift+Tab', button('Save plan'));
  await move('Enter', button('Edit plan'));
  await move('Shift+Tab', button('Start lesson'));
  await move('Enter', heading('Your first output'));
  await move('Shift+Tab', button('Back'));
  await move('Enter', button('Start lesson'));
  await move('Enter', heading('Your first output'));
  await tab('Next');
  for (const title of ['Next', 'Next', 'Try it yourself']) await move('Enter', button(title));
  await move('Enter', heading('Guided practice'));
  const radio = (name) => role('radio', name);
  await move('Tab', radio('Milk'));
  await move('Space', radio('Milk'));
  assert(await radio('Milk').isChecked());
  await move('ArrowUp', radio('TeaMilk'));
  await move('ArrowRight', radio('Milk'));
  assert(await radio('Milk').isChecked());
  await shot('choice');
  await tab('Hint 1 / 2');
  await move('Enter', page.getByText('Find the only echo.', { exact: true }));
  await tab('Hint 2 / 2');
  await tab('Check answer');
  await move('Enter', feedback('Check the highlighted idea'));
  await tab('Try again');
  await move('Enter', heading('Guided practice'));
  await move('Tab', radio('Milk'));
  await move('ArrowDown', radio('Tea'));
  assert(await radio('Tea').isChecked());
  await tab('Hint 2 / 2');
  await tab('Check answer');
  await move('Space', feedback('Correct'));
  await tab('Next');
  for (const [title, output, next] of [
    ['Predict the output', 'B$seat', 'Next'],
    ['Apply it', 'A2-7', 'Finish lesson'],
  ]) {
    await move('Enter', heading(title));
    await move('Tab', role('textbox', 'Output'));
    await move('Enter', role('textbox', 'Output'));
    await page.keyboard.type(output);
    await move('Enter', feedback('Correct'));
    await tab(next);
  }
  await move('Enter', heading('Lesson complete'));
  await tab('Learn');
  await move('Enter', button('Start lesson'));
  await page.getByText('Solved · 3 / 10', { exact: true }).waitFor();

  for (const [lang, theme, learn, studio, profile] of [
    ['en', 'light', 'Learn', 'Studio', 'Profile'],
    ['ru', 'dark', 'Учёба', 'Студия', 'Профиль'],
    ['tg', 'dark', 'Омӯзиш', 'Студия', 'Профил'],
  ]) {
    await page.evaluate(
      ([language, mode]) => {
        localStorage.setItem('lingora_language', language);
        localStorage.setItem('lingora.theme', mode);
      },
      [lang, theme],
    );
    await page.reload();
    const selected = (name) => page.getByRole('tab', { name, exact: true, selected: true });
    await selected(learn).waitFor();
    await move('Shift+Tab', selected(learn));
    await move('ArrowLeft', selected(profile));
    await move('Home', selected(learn));
    await move('End', selected(profile));
    await move('ArrowRight', selected(learn));
    await move('ArrowRight', selected(studio));
    const editor = role('textbox', 'main.php');
    await editor.waitFor();
    if (lang === 'en') {
      await seek(editor, 'Shift+Tab');
      await key('Control+a');
      await page.keyboard.type('echo X;');
      await key('ArrowLeft');
      await key('ArrowLeft');
      await key('Shift+ArrowRight');
      await tab('$');
      await move('Enter', editor);
      await page.keyboard.type('total');
      assert.equal(await editor.inputValue(), 'echo $total;');
      await seek(button('Save draft'));
      await move('Enter', editor);
      await key('End');
      await page.keyboard.type(' // revised');
      await seek(button('Save draft'));
      await move('Space', editor);
      await seek(button('Saved versions · 1'));
      await key('Enter');
      await move('Tab', page.getByRole('button', { name: /^Open version 1/ }));
      await move('Enter', editor);
      assert.equal(await editor.inputValue(), 'echo $total;');
      await shot('version');
      await seek(button('Save draft'));
      await move('Enter', editor);
      await page.reload();
      await selected(learn).waitFor();
      await move('Shift+Tab', selected(learn));
      await move('ArrowRight', selected(studio));
      assert.equal(await editor.inputValue(), 'echo $total;');
    }
    if (lang === 'ru') await shot('studio-ru');
    await move('Home', selected(learn));
    assert.equal(await page.locator('[role=tab][tabindex="0"]:visible').count(), 1);
  }
  console.log('Keyboard-only plan, lesson, retry, output, completion and EN/RU/TG navigation passed');
};
