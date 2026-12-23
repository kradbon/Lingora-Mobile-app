// All network responses outside the local bundle are intercepted. No live accounts.
const assert = require('node:assert/strict');
const layout = require('./layout.cjs');
module.exports = async function verifyAccounts(page, url, target) {
  const progress = {};
  let formsChecked = false;
  const button = (name) => page.getByRole('button', { name, exact: true });
  const tab = (name) => page.getByRole('tab', { name, exact: true }).click();
  const draft = page.getByRole('textbox', { name: 'main.php' });
  const account = (id) => ({ id, name: 'Learner ' + id, email: 'learner' + id + '@example.test' });
  const guestKey = 'lingora.php.v1.guest.main.php';
  let response = 'ok';
  const logouts = [];
  await page.route('**/*', async (route) => {
    const req = route.request();
    const target = new URL(req.url());
    if (target.origin === url) return route.continue();
    if (target.origin !== 'https://lingora.test') return route.abort();
    const headers = {
      'access-control-allow-origin': url,
      'access-control-allow-headers': 'authorization,content-type',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
    };
    const send = (json, status = 200) => route.fulfill({ status, json, headers });
    if (req.method() === 'OPTIONS') return send({});
    if (target.pathname === '/auth/login-mobile') {
      const id = req.postDataJSON().email === account(1).email ? 1 : 2;
      return send({ token: 'fixture-' + id, user: account(id) });
    }
    const bearer = req.headers().authorization;
    const id = [1, 2].find((n) => bearer === 'Bearer fixture-' + n);
    if (!id) return send({}, 401);
    if (response === 'offline') return route.abort('timedout');
    if (response === 'expired') return send({}, 401);
    if (target.pathname === '/api/progress') return send(Object.values(progress));
    if (target.pathname.startsWith('/api/mobile/v1/units/')) {
      const unit_id = target.pathname.split('/')[5];
      const correct = req.postDataJSON().answer === 0;
      const old = progress[unit_id];
      const row = {
        unit_id,
        attempts: (old?.attempts ?? 0) + 1,
        correct_answers: (old?.correct_answers ?? 0) + Number(correct),
        completed: correct || !!old?.completed,
      };
      progress[unit_id] = row;
      return send({ correct, progress: row });
    }
    if (target.pathname === '/auth/me') return send(account(id));
    if (target.pathname === '/auth/logout') {
      logouts.push(id);
      return send({});
    }
    return send({}, 404);
  });
  async function login(id) {
    await tab('Profile');
    await button('Sign in to your existing library').click();
    if (!formsChecked) {
      formsChecked = true;
      await page.setViewportSize({ width: 320, height: 640 });
      await button('Login').waitFor();
      const focused = (locator) => locator.and(page.locator(':focus')).waitFor();
      const field = (name) => page.getByPlaceholder(name);
      const press = (key) => page.keyboard.press(key);
      await focused(page.getByRole('heading', { name: 'Welcome back' }));
      await layout(page, 'login', target);
      await press('Tab');
      await focused(field('Email'));
      await press('Enter');
      await focused(field('Password'));
      await press('Enter');
      await page.getByRole('alert').waitFor();
      assert(
        await page
          .getByPlaceholder('Email')
          .filter({ visible: true })
          .evaluate((el) => el === document.activeElement),
      );
      for (const control of [
        field('Password'),
        button('Show password'),
        button('Login'),
        button('Create an account'),
      ]) {
        await press('Tab');
        await focused(control);
      }
      await press('Enter');
      await focused(page.getByRole('heading', { name: 'Create account' }));
      await button('Create Account').waitFor();
      await layout(page, 'register', target);
      await press('Tab');
      for (const [name, value] of [
        ['Name', 'Test'],
        ['Email', 'test@example.test'],
        ['Password', 'short'],
      ]) {
        await focused(field(name));
        await page.keyboard.type(value);
        await press('Enter');
      }
      await page.getByRole('alert').waitFor();
      await focused(field('Password'));
      await button('Show password').click();
      assert.equal(
        await page
          .getByPlaceholder('Password')
          .filter({ visible: true })
          .evaluate((el) => el.type),
        'text',
      );
      await button('Hide password').click();
      assert.equal(
        await page
          .getByPlaceholder('Password')
          .filter({ visible: true })
          .evaluate((el) => el.type),
        'password',
      );
      await button('Back to Login').click();
      await focused(button('Create an account'));
      await page.setViewportSize({ width: 390, height: 844 });
    }
    await page.getByPlaceholder('Email').filter({ visible: true }).fill(account(id).email);
    await page.getByPlaceholder('Password').filter({ visible: true }).fill('test-only');
    await button('Login').click();
    await page.getByText(account(id).name, { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('fixture-')), false);
  }
  async function save(value) {
    await draft.fill(value);
    await button('Save draft').click();
    await page.getByText('Saved locally', { exact: true }).waitFor();
  }
  await page.goto(url);
  await button('Skip').click();
  await button('Skip').waitFor({ state: 'hidden' });
  await button('Start lesson').click();
  await button('Next').click();
  await button('Back').first().click();
  await page.getByText('Step 2 / 4', { exact: true }).waitFor();
  await tab('Studio');
  await save('guest fixture');
  await login(1);
  await require('./verify-library.cjs')(page, target);
  await button('Start lesson').click();
  for (let i = 0; i < 3; i++) await button('Next').click();
  await button('Try it yourself').click();
  await page.getByRole('radio', { name: 'Milk', exact: true }).click();
  await button('Back').click();
  await page.getByText('Exercise 1 / 3', { exact: true }).waitFor();
  await button('Set up a plan').click();
  await button('Save plan').click();
  await button('Edit plan').waitFor();
  await tab('Studio');
  const starter = await draft.inputValue();
  assert(starter.startsWith('<?php'));
  await save('first fixture');
  await tab('Profile');
  response = 'offline';
  await button('REFRESH PROFILE').click();
  await page.getByText('Connection unavailable. Check your network and try again.').waitFor();
  await tab('Studio');
  assert.equal(await draft.inputValue(), 'first fixture');
  response = 'ok';
  await button('Try again').click();
  await button('Try again').waitFor({ state: 'hidden' });
  await tab('Profile');
  await button('LOG OUT').click();
  await tab('Studio');
  assert.equal(await draft.inputValue(), 'guest fixture');
  assert.deepEqual(logouts, [1]);
  await tab('Learn');
  await page.getByText('Course outline', { exact: true }).waitFor();
  await page.getByText('Step 2 / 4', { exact: true }).waitFor();
  assert.equal(await button('Edit plan').count(), 0);
  await login(2);
  await button('Set up a plan').waitFor();
  await button('Start lesson').waitFor();
  assert.equal(await button('Resume lesson').count(), 0);
  await tab('Studio');
  assert.equal(await draft.inputValue(), starter);
  await save('second fixture');
  await tab('Profile');
  response = 'expired';
  await button('REFRESH PROFILE').click();
  await page.getByText('Session expired. Please sign in again.').waitFor();
  await button('Continue as guest').click();
  await tab('Studio');
  assert.equal(await draft.inputValue(), 'guest fixture');
  response = 'ok';
  await login(1);
  await button('Edit plan').waitFor();
  await button('Resume lesson').click();
  await page.getByRole('radio', { name: 'Milk', exact: true, checked: true }).waitFor();
  await button('Back').click();
  await tab('Studio');
  assert.equal(await draft.inputValue(), 'first fixture');
  response = 'offline';
  await tab('Profile');
  await button('LOG OUT').click();
  await page.getByText('Signed out on this device. Server logout could not be confirmed.').waitFor();
  await page.evaluate(() => localStorage.setItem('lingora_offline_users', '[{"id":3}]'));
  await page.reload();
  await button('Try again').click();
  await button('Continue as guest').waitFor();
  assert.equal(await page.getByRole('tab').count(), 0);
  await button('Continue as guest').click();
  await tab('Studio');
  assert.equal(await draft.inputValue(), 'guest fixture');
  assert.equal(await page.evaluate(() => localStorage.getItem('lingora_offline_users')), '[{"id":3}]');
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), guestKey), 'guest fixture');
};
