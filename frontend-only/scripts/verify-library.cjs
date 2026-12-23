const layout = require('./layout.cjs');
const assert = require('node:assert/strict');

module.exports = async function verifyLibrary(page, target) {
  const tab = (name) => page.getByRole('tab', { name, exact: true }).click();
  const button = (name) => page.getByRole('button', { name, exact: true });
  const click = (name) => button(name).click();
  const text = (name) => page.getByText(name, { exact: true }).filter({ visible: true }).first().waitFor();
  const check = async (name) => {
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height });
      await layout(page, 'library-' + name, width === 390 ? target : null);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await tab('Profile');
  await click('Dark');
  await click('HTML & CSS library');
  await button('SECTION 1, UNIT 1').waitFor();
  await check('home');
  await click('Hearts 5');
  await text('Hearts full.');
  await check('hearts');
  await click('Close');
  await tab('Lessons');
  await text('Lesson 1: Intro to HTML');
  await check('lessons');
  await page.getByRole('button', { name: /Lesson 1: Intro to HTML/ }).click();
  await button('START QUIZZES').waitFor();
  await check('reading');
  if (await button('Show more').count()) {
    await click('Show more');
    await click('Show less');
  }
  await click('START QUIZZES');
  await text('What does HTML stand for?');
  await check('quiz');
  const press = (key) => page.keyboard.press(key);
  const focused = (locator) => locator.and(page.locator(':focus')).waitFor();
  const answer = (name) => page.getByRole('radio', { name, exact: true });
  await press('Tab');
  await focused(answer('HyperText Markup Language'));
  await press('ArrowDown');
  await focused(answer('HighText Machine Language'));
  assert(await answer('HighText Machine Language').isChecked());
  await press('Tab');
  await focused(button('CHECK'));
  await press('Enter');
  await text('Not quite. Try again.');
  await check('incorrect');
  await press('Tab');
  await focused(button('TRY AGAIN'));
  await press('Enter');
  await press('Tab');
  await focused(answer('HyperText Markup Language'));
  await press('Space');
  assert(await answer('HyperText Markup Language').isChecked());
  await press('Tab');
  await focused(button('CHECK'));
  await press('Enter');
  await text('Correct!');
  await press('Tab');
  await focused(button('CONTINUE'));
  await press('Enter');
  await text('Who makes the Web standards?');
  await click('Back');
  await button('START QUIZZES').waitFor();
  await click('Back');
  await tab('Practice');
  await button('PRACTICE RANDOM UNIT').waitFor();
  assert(await button('PRACTICE RANDOM UNIT').isEnabled());
  await check('practice');
  await tab('Skills');
  await text('Solved · 1 / 140');
  await check('skills');
  await tab('Profile');
  await click('Light');
  await check('profile');
  for (const [language, profile] of [
    ['Русский', 'Профиль'],
    ['Тоҷикӣ', 'Профил'],
  ]) {
    await click(language);
    await page.getByRole('tab', { name: profile, exact: true }).waitFor();
    for (const i of [0, 1, 2, 3, 4]) {
      await page.getByRole('tab').nth(i).click();
      await button(i === 4 ? 'Lingora · PHP' : 'PHP').waitFor();
      if (i !== 4) await page.getByRole('heading').first().waitFor();
      for (const width of [320, 360, 768]) {
        await page.setViewportSize({ width, height: 800 });
        await layout(page, language + ' library ' + i);
      }
    }
  }
  await click('English');
  await page.setViewportSize({ width: 390, height: 844 });
  await click('Lingora · PHP');
  await tab('Learn');
  console.log('Library path, hearts, lessons, wrong and correct answers, practice and skills passed');
};
