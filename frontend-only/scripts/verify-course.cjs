const assert = require('node:assert/strict');
const path = require('node:path');
const lessons = require('../src/academy/course.json');
const controls = {
  en: [
    'Start lesson',
    'Next',
    'Try it yourself',
    'Check answer',
    'Finish lesson',
    'Learn',
    'Solved',
    'Undo last line',
    'Try again',
  ],
  ru: [
    'Начать урок',
    'Далее',
    'К практике',
    'Проверить',
    'Завершить урок',
    'Учёба',
    'Решено',
    'Убрать последнюю строку',
    'Повторить',
  ],
  tg: [
    'Оғози дарс',
    'Баъдӣ',
    'Худатон санҷед',
    'Санҷидан',
    'Анҷоми дарс',
    'Омӯзиш',
    'Ҳал шуд',
    'Сатри охиринро гиред',
    'Аз нав',
  ],
};

module.exports = async function verifyCourse(browser, url, target) {
  for (const [lang, [start, next, practice, check, finish, learn, solved, undo, retry]] of Object.entries(
    controls,
  )) {
    const page = await browser.newPage({ viewport: { width: 360, height: 800 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(6500);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const button = (name) => page.getByRole('button', { name, exact: true });
    const click = (name) => button(name).click();
    const text = (value) => page.getByText(value, { exact: true }).filter({ visible: true }).first();
    try {
      await page.addInitScript((l) => localStorage.setItem('lingora_language', l), lang);
      await page.goto(url);
      for (const lesson of lessons) {
        await click(start);
        await text(lesson.goal[lang]).waitFor();
        for (let i = 1; i < lesson.steps.length; i++) await click(next);
        await click(practice);
        for (const q of lesson.exercises) {
          await text(q.prompt[lang]).waitFor();
          if (q.kind === 'choice') await page.getByRole('radio', { name: q.answer, exact: true }).click();
          else if (q.kind === 'order') {
            const lines = q.code.split('\n').slice(1);
            const move = async (key, name) => {
              await page.keyboard.press(key);
              await button(name).and(page.locator(':focus')).waitFor();
            };
            if (lang === 'en') {
              await move('Tab', lines[2]);
              await move('Space', lines[0]);
            } else await click(lines[2]);
            assert(await button(check).isDisabled());
            assert(await button(lines[2]).isDisabled());
            if (lang === 'en') {
              await move('Shift+Tab', undo);
              await move('Enter', lines[2]);
            } else await click(undo);
            if (lang === 'ru') {
              for (const i of q.order) await click(lines[i - 1]);
              await click(check);
              await click(retry);
            }
            await click(lines[0]);
            await page.waitForFunction(
              () => JSON.parse(localStorage.getItem('lingora.php.v1.guest.resume.v1'))?.[0]?.input === '1',
            );
            await page.reload();
            await click({ en: 'Resume lesson', ru: 'Продолжить урок', tg: 'Идомаи дарс' }[lang]);
            assert(await button(lines[0]).isDisabled());
            assert(await button(lines[2]).isEnabled());
            assert(await button(check).isDisabled());
            await page.screenshot({ path: path.join(target, 'receipt-' + lang + '.png') });
            if (lang === 'en') {
              await move('Tab', undo);
              await move('Tab', lines[2]);
              await move('Tab', lines[3]);
              await move('Tab', lines[1]);
              await move('Space', lines[2]);
              await move('Enter', lines[3]);
              await move('Enter', check);
            } else for (const line of lines.slice(1)) await click(line);
          } else await page.getByRole('textbox').fill(q.answer);
          if (q.kind === 'order' && lang === 'en') await page.keyboard.press('Enter');
          else await click(check);
          await text(q.why[lang]).waitFor();
          await click(q === lesson.exercises.at(-1) ? finish : next);
        }
        await click(learn);
      }
      await page.reload();
      await text(solved + ' · 10 / 10').waitFor();
      assert.deepEqual(
        await page.evaluate(() => JSON.parse(localStorage.getItem('lingora.php.v1.guest.resume.v1'))),
        [],
      );
      const records = await page.evaluate(() => JSON.parse(localStorage.getItem('lingora.php.v1.guest')));
      assert.equal(Object.keys(records).length, 10);
      const receipt = records['php.types.receipt.v1'];
      assert.equal(receipt.independent, lang !== 'ru');
      assert.equal(receipt.events.length, lang === 'ru' ? 2 : 1);
      assert.deepEqual(errors, []);
      console.log(lang, '10/10 solved and restored');
    } finally {
      await page.close();
    }
  }
};
