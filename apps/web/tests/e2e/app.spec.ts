import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const watts = async (page: Page) =>
  Number(
    (
      await page
        .getByText(/^[\d,]+ watts$/)
        .first()
        .textContent()
    )?.replace(/\D/g, ''),
  );

test('a camera that sees a meter: from the setup to the first minutes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Set up this phone' }).click();
  await expect(page.getByRole('button', { name: 'Start watching' })).toBeDisabled();
  await page.getByRole('button', { name: 'Start the camera' }).click();
  await expect(page.getByText(/blinks counted/)).toBeVisible();
  await expect(page.getByTestId('now')).toContainText(/2,[0-4]\d0 watts/);

  await page.getByLabel('Units on the meter then').fill('5000');
  await page.getByLabel('Units on the meter now').fill('5150');
  await page.getByRole('button', { name: 'Start watching' }).click();
  await expect(page.getByText('150 units', { exact: true })).toBeVisible();
  await expect.poll(() => watts(page)).toBeGreaterThan(2000);
  expect(await watts(page)).toBeLessThan(2500);

  // Everything is still there after the phone was restarted, and it goes on by itself.
  await page.reload();
  await expect(page.getByText('150 units', { exact: true })).toBeVisible();
  await expect.poll(() => watts(page).catch(() => 0)).toBeGreaterThan(2000);
  await page.getByRole('button', { name: 'Dark screen' }).click();
  await expect(page.getByRole('dialog')).toContainText(/2,\d+ W/);
  await page.getByRole('dialog').getByRole('button').click();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText('The camera is off')).toBeVisible();
});

test('the pretend meter: the phone notices a kettle, and asks about a stranger', async ({
  page,
}) => {
  await page.goto('/#/try');
  await expect.poll(() => watts(page).catch(() => 0)).toBeGreaterThan(250);
  await page.getByRole('switch', { name: 'Kettle' }).click();
  await expect(page.getByText(/Kettle is on, 1,[789]\d0 watts/)).toBeVisible();
  await page.getByRole('switch', { name: 'Mystery' }).click();
  await expect(
    page.getByRole('heading', { name: /What came on with 1,[012]\d0 watts/ }),
  ).toBeVisible();
  await page.getByLabel('Something else').fill('Toaster');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByText(/Toaster is on/)).toBeVisible();
  await page.getByRole('switch', { name: 'Kettle' }).click();
  await expect(page.getByText(/Kettle was on for \d+ s/)).toBeVisible();
});

test('the example home: name a stranger, and take the month along', async ({ page }) => {
  await page.goto('/#/example');
  await expect(page.getByText(/You will pass 200 units on/)).toBeVisible();
  await expect(page.getByText('Air conditioner').first()).toBeVisible();
  await expect(page.getByText('6 since the last bill')).toBeVisible();
  const iron = page
    .getByRole('listitem')
    .filter({ hasText: /9\d0 watts|1,0\d0 watts/ })
    .first();
  await iron.getByRole('button', { name: 'Iron' }).click();
  await expect(page.getByText('Iron', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Show the code' }).click();
  await page.getByRole('link', { name: 'Open it here' }).click();
  await expect(page.getByText(/From the old phone/)).toBeVisible();
  await expect(page.getByText(/You will pass 200 units on/)).toBeVisible();
  await expect(page.getByText('Water pump').first()).toBeVisible();
  // A code with more letters is hard to scan from a cracked screen.
  expect(page.url().length).toBeLessThan(450);

  // The example never becomes the real diary.
  await page.goto('/#/home');
  await expect(page.getByText('Nothing to see yet')).toBeVisible();
});

test('warnings go to the own phone only when the owner wants it', async ({ page }) => {
  const sent: string[] = [];
  await page.route('https://ntfy.sh/**', (route) => {
    sent.push(route.request().postData() ?? '');
    return route.fulfill({
      status: 200,
      body: '{}',
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.goto('/#/setup');
  await page.getByRole('button', { name: 'Start the camera' }).click();
  await expect(page.getByText(/blinks counted/)).toBeVisible();
  await page.getByLabel('Units on the meter now').fill('230');
  await page.getByRole('button', { name: 'Start watching' }).click();
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Switch on' }).click();
  expect(sent).toHaveLength(0);
  await page.getByRole('button', { name: 'Send a test' }).click();
  await expect(page.getByText('Sent.', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to my home' }).click();
  await expect(page.locator('li').getByText('You have passed 200 units.')).toBeVisible({
    timeout: 30_000,
  });
  expect(sent).toHaveLength(2);
  expect(JSON.parse(sent[1] ?? '{}')).toMatchObject({ message: 'You have passed 200 units.' });

  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await page.getByRole('button', { name: 'Erase everything' }).click();
  await expect(page.getByRole('heading', { name: /Your old phone can read/ })).toBeVisible();
  await page.goto('/#/home');
  await expect(page.getByText('Nothing to see yet')).toBeVisible();
});

test('a camera that is not allowed is explained', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () =>
      Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await page.goto('/#/setup');
  await page.getByRole('button', { name: 'Start the camera' }).click();
  await expect(page.getByRole('alert')).toContainText('The camera is blocked');
});

test('works without the internet, because the router has no power either', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: /Your old phone can read/ })).toBeVisible();
});

for (const path of ['/', '/#/try', '/#/setup', '/#/example']) {
  test(`no accessibility mistakes on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((one) => `${one.id}: ${one.nodes[0]?.html}`)).toEqual([]);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wide).toBeLessThanOrEqual(0);
  });
}
