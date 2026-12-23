const layout = require('./layout.cjs');
const assert = require('node:assert/strict');

module.exports = async function verifyLayout(browser, url, target) {
  const sizes = [
    [320, 640],
    [360, 800],
    [390, 844],
    [412, 915],
    [768, 1024],
    [1024, 768],
    [740, 360],
  ];
  const errors = [];
  let count = 0;
  for (const lang of ['en', 'ru', 'tg'])
    for (const mode of ['light', 'dark']) {
      const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 360, height: 800 } });
      page.setDefaultTimeout(6000);
      page.on('pageerror', (e) => errors.push(e.message));
      const button = (name) => page.getByRole('button', { name, exact: true });
      async function check(section) {
        for (const [width, height] of sizes) {
          await page.setViewportSize({ width, height });
          const capture =
            lang === 'en' && mode === 'dark' && width === 768 && ['studio', 'skills'].includes(section);
          await layout(page, section + '-' + lang + '-' + mode + '-' + width, capture ? target : null);
          count++;
        }
        // Approximate enlarged web text without changing icon or layout dimensions.
        await page.setViewportSize({ width: 360, height: 800 });
        await page.evaluate(() => {
          for (const el of document.querySelectorAll('div,span,input,textarea')) {
            if (
              !el.matches('input,textarea') &&
              ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
            )
              continue;
            const style = getComputedStyle(el);
            if (style.fontFamily.toLowerCase().includes('material')) continue;
            el.dataset.oldStyle = el.style.cssText;
            el.style.fontSize = parseFloat(style.fontSize) * 1.35 + 'px';
            el.style.lineHeight = '1.4';
          }
        });
        await layout(page, section + ' enlarged ' + lang + ' ' + mode);
        await page.evaluate(() =>
          document.querySelectorAll('[data-old-style]').forEach((el) => {
            el.style.cssText = el.dataset.oldStyle;
            delete el.dataset.oldStyle;
          }),
        );
        count++;
      }
      try {
        await page.addInitScript(
          ([lang, mode]) => {
            localStorage.setItem('lingora_language', lang);
            localStorage.setItem('lingora.theme', mode);
          },
          [lang, mode],
        );
        await page.goto(url);
        const start = button({ en: 'Start lesson', ru: 'Начать урок', tg: 'Оғози дарс' }[lang]);
        const plan = button({ en: 'Set up a plan', ru: 'Составить план', tg: 'Сохтани нақша' }[lang]);
        await plan.waitFor();
        await check('learn');
        await start.click();
        const next = button({ en: 'Next', ru: 'Далее', tg: 'Баъдӣ' }[lang]);
        await next.waitFor();
        await check('walkthrough');
        for (let n = 0; n < 3; n++) await next.click();
        await button({ en: 'Try it yourself', ru: 'К практике', tg: 'Худатон санҷед' }[lang]).click();
        await page.getByRole('radio').first().waitFor();
        await check('exercise');
        await button({ en: 'Back', ru: 'Назад', tg: 'Бозгашт' }[lang]).click();
        await plan.click();
        await page.getByRole('dialog').waitFor();
        await check('plan');
        await button({ en: 'Cancel', ru: 'Отмена', tg: 'Бекор кардан' }[lang]).click();
        const tabs = page.getByRole('tab');
        for (const [i, name] of ['studio', 'review', 'skills', 'profile'].entries()) {
          await tabs.nth(i + 1).click();
          if (!i) await page.getByRole('textbox', { name: 'main.php' }).waitFor();
          await check(name);
        }
        await button(
          {
            en: 'Sign in to your existing library',
            ru: 'Войдите в свою библиотеку',
            tg: 'Ба китобхонаи худ ворид шавед',
          }[lang],
        ).click();
        await page.getByPlaceholder('Email').waitFor();
        await check('login');
      } finally {
        await page.close();
      }
    }
  assert.deepEqual(errors, []);
  console.log(count, 'responsive layouts passed control spacing, 48 px target and width checks');
};
