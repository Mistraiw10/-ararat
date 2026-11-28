import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';
import jsQR from 'jsqr';
import { dailyIssue, diplomacy, jokes, subjects } from '../site/content.mjs';

const origin = process.env.QA_URL || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const pngSignature = Buffer.from('iVBORw0KGgo=', 'base64');
const folder = 'screenshots';
await mkdir(folder, { recursive: true });

function inkBounds(image, box, rgb) {
  let top = Infinity;
  let bottom = -Infinity;
  for (let y = Math.max(0, Math.floor(box.y)); y < Math.min(image.height, Math.ceil(box.y + box.height)); y++) {
    for (let x = Math.max(0, Math.floor(box.x)); x < Math.min(image.width, Math.ceil(box.x + box.width)); x++) {
      const offset = (y * image.width + x) * 4;
      if (!rgb.every((channel, index) => Math.abs(channel - image.data[offset + index]) < 35)) continue;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  assert.ok(Number.isFinite(top), 'В области найдены видимые глифы');
  return { top, bottom, center: (top + bottom) / 2 };
}

async function checkInk(page, path, width) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const box = selector => page.locator(selector).first().boundingBox();
  const image = PNG.sync.read(await page.screenshot());
  const ink = async (selector, rgb) => inkBounds(image, await box(selector), rgb);
  const ivory = [243, 230, 209];
  const wine = [103, 31, 41];
  const graph = [48, 39, 37];
  const near = (a, b, name) => assert.ok(Math.abs(a - b) <= 3, width + 'px ' + name + ': ' + a + ' / ' + b);
  if (!path) {
    const heading = await ink('.hero h1', ivory);
    const motto = await ink('.hero .motto', ivory);
    const divider = await box('.hero-divider');
    near(divider.y - heading.bottom, motto.top - divider.y - divider.height, 'черта');
    const start = await box('.hero button');
    const label = await box('.hero button [data-optical]');
    const arrow = await box('.hero button .arrow');
    near((label.x + arrow.x + arrow.width) / 2, start.x + start.width / 2, 'горизонтальный центр группы кнопки обучения');
    near((await ink('.hero button [data-optical]', wine)).center, start.y + start.height / 2, 'кнопка обучения');
    near((await ink('.hero button .arrow', wine)).center, start.y + start.height / 2, 'стрелка кнопки обучения');
    const header = await box('.header-inner');
    near((await ink('.brand-name [data-optical]', ivory)).center, header.y + header.height / 2, 'имя в шапке');
    await page.locator('.catalog').scrollIntoViewIfNeeded();
    const catalogImage = PNG.sync.read(await page.screenshot());
    const catalogRows = page.locator('.catalog li');
    for (const row of await catalogRows.all()) {
      const measure = async (selector, color) => inkBounds(catalogImage, await row.locator(selector).boundingBox(), color).center;
      const subject = await measure('h3', wine);
      near(subject, await measure('.subject-number', [137, 80, 50]), 'номер и дисциплина');
      if (width > 740) {
        near(subject, await measure('.subject-format', graph), 'формат и дисциплина');
        near(subject, await measure('.price', wine), 'цена и дисциплина');
      }
    }
  } else if (path === 'services/') {
    const title = await box('.taram-sign h1');
    const button = await box('.taram-sign button');
    const motto = await ink('.taram-motto', ivory);
    near(motto.top - title.y - title.height, button.y - motto.bottom, 'девиз Тарама');
    near((await ink('.taram-sign button span', [68, 41, 28])).center, button.y + button.height / 2, 'кнопка Тарама');
  } else {
    const code = await ink('.error-code', wine);
    const question = await ink('.error-message h2', wine);
    const answer = await ink('.error-message p', graph);
    near(question.top - code.bottom, answer.top - question.bottom, 'зазоры 404');
  }
}

assert.deepEqual(dailyIssue(new Date('2026-11-27T20:59:59Z')), { number: '001', joke: jokes[0] });
assert.deepEqual(dailyIssue(new Date('2026-11-27T21:00:00Z')), { number: '002', joke: jokes[1] });
assert.deepEqual(dailyIssue(new Date('2026-12-04T00:00:00Z')), { number: '008', joke: jokes[0] });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  const failures = [];
  const submissions = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('request', request => {
    if (['fetch', 'xhr', 'ping'].includes(request.resourceType()) || request.method() !== 'GET' ||
      !request.url().startsWith(new URL(origin).origin)) submissions.push(request.url());
  });
  page.on('requestfailed', request => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(request.url());
  });
  page.on('response', response => {
    if (response.status() >= 400 && !response.url().includes('/missing/')) failures.push(response.url());
  });
  const go = async (path = '', status = 200) => {
    const response = await page.goto(new URL(path, origin).href);
    assert.equal(response.status(), status);
    await page.evaluate(() => document.fonts.ready);
  };
  const capture = (name, fullPage = false) => page.screenshot({
    path: folder + '/' + name + '.png', fullPage, animations: 'disabled',
  });
  const checkOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const didFocus = locator => locator.evaluate(element => document.activeElement === element);
  const preview = page.locator('.certificate-preview');

  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['', 'about/', 'services/', 'missing/nested']) {
      await go(path, path.startsWith('missing') ? 404 : 200);
      assert.ok(await checkOverflow(), width + 'px: ' + path);
      assert.ok(await page.evaluate(() => {
        const footerBottom = document.querySelector('footer').getBoundingClientRect().bottom + scrollY;
        return document.documentElement.scrollHeight - footerBottom < 2;
      }), width + 'px: пустое место после подвала на ' + path);
      if (path !== 'about/') await checkInk(page, path, width);
    }
  }
  await go('about');
  assert.ok(page.url().endsWith('/about/'));
  assert.equal((await page.reload()).status(), 200);
  assert.equal(await page.locator('.portrait-image').evaluate(img => img.complete && img.naturalWidth > 0), true);
  await page.getByRole('link', { name: 'Главная', exact: true }).click();
  await page.goBack();
  assert.ok(page.url().endsWith('/about/'));
  await page.goForward();
  assert.equal(page.url(), origin);

  await page.setViewportSize({ width: 1440, height: 1080 });
  await go();
  await preview.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.certificate-preview').getContext('2d').getImageData(0, 0, 1, 1).data[3] === 255);
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture('start-desktop');
  const benefitRows = await page.locator('.benefits-grid article').evaluateAll(items => items.map(item =>
    ['h3', 'p'].map(tag => item.querySelector(tag).getBoundingClientRect().top)));
  for (let index = 0; index + 1 < benefitRows.length; index += 2) {
    assert.deepEqual(benefitRows[index], benefitRows[index + 1]);
  }
  await capture('home-desktop', true);
  const answers = page.locator('details');
  assert.equal(await page.locator('details[open]').count(), 1);
  assert.equal(await answers.first().locator('summary').getAttribute('aria-expanded'), 'true');
  await answers.nth(1).locator('summary').focus();
  await page.keyboard.press('Space');
  assert.equal(await answers.nth(1).getAttribute('open'), '');
  assert.equal(await answers.first().getAttribute('open'), '');
  await page.waitForFunction(() => document.querySelectorAll('.faq summary')[1].getAttribute('aria-expanded') === 'true');
  assert.ok((await page.locator('.daily-joke').textContent()).length > 20);
  assert.ok(await page.evaluate(() => [...document.fonts].some(font => font.family.includes('Noto Serif') && font.status === 'loaded')));

  async function learning(index, screenshot) {
    const trigger = page.getByRole('button', { name: 'Начать обучение', exact: true });
    await trigger.click();
    const dialog = page.locator('.learning');
    await dialog.locator('input[name="subject"]').nth(index).check();
    await dialog.getByRole('button', { name: 'Продолжить' }).click();
    assert.ok((await dialog.locator('.learning-choice').textContent()).startsWith(subjects[index][0]));
    await dialog.getByRole('button', { name: 'Изменить направление' }).click();
    assert.ok(await dialog.locator('input[name="subject"]').nth(index).isChecked());
    await dialog.getByRole('button', { name: 'Продолжить' }).click();
    await dialog.getByRole('button', { name: 'Подтвердить намерение' }).click();
    assert.equal(await dialog.locator('.confirmation h2').textContent(), 'Намерение одобрено');
    assert.equal((await dialog.locator('.confirmation-joke').textContent()).trim(), 'Вопрос о начале занятий будет рассмотрен после возникновения соответствующего желания у преподавателя.');
    assert.ok(await checkOverflow());
    const exit = dialog.getByRole('button', { name: 'Покинуть с чувством выполненного долга' });
    if (screenshot) {
      await capture(screenshot);
      const captured = PNG.sync.read(await readFile(folder + '/' + screenshot + '.png'));
      const button = await exit.boundingBox();
      const label = inkBounds(captured, await exit.locator('[data-optical]').boundingBox(), [243, 230, 209]);
      assert.ok(Math.abs(label.center - button.y - button.height / 2) <= 3, 'Оптический центр кнопки завершения обучения');
    }
    await exit.click();
    assert.ok(await trigger.evaluate(button => document.activeElement === button));
  }
  for (const subject of subjects.keys()) await learning(subject, subject === 0 ? 'learning-desktop' : '');
  await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Обо мне' }).click();
  assert.ok(page.url().endsWith('/about/'));
  await learning(0);
  const aboutTrigger = page.getByRole('button', { name: 'Начать обучение' });
  await aboutTrigger.click();
  assert.equal(await page.locator('.learning input:checked').count(), 0);
  await page.keyboard.press('Escape');
  assert.ok(await didFocus(aboutTrigger));
  await capture('about-desktop', true);
  await page.setViewportSize({ width: 1122, height: 1402 });
  await capture('about-reference-size');
  await page.setViewportSize({ width: 1440, height: 1080 });
  await go();
  await page.getByRole('navigation', { name: 'Основная навигация' }).getByRole('link', { name: 'Другие услуги' }).click();
  assert.ok(page.url().endsWith('/services/'));
  await page.getByRole('link', { name: 'Основной вид деятельности' }).click();
  assert.equal(page.url(), origin);
  await page.locator('.taram-invitation').getByRole('link', { name: 'Другие услуги' }).click();
  assert.ok(page.url().endsWith('/services/'));

  const rows = page.locator('.taram-list button');
  const taram = page.locator('.taram-modal');
  const select = taram.getByLabel('Выберите необходимую услугу');
  const cost = taram.locator('output');
  const diplomaticTrigger = page.getByRole('button', { name: 'Запросить дипломатическое вмешательство' });
  const approve = taram.getByRole('button', { name: 'Подтвердить поручение' });
  assert.equal(await rows.count(), 13);
  assert.equal(await page.locator('details').count(), 0);
  assert.deepEqual(await rows.evaluateAll(buttons => buttons.map(button =>
    [button.querySelector('.taram-service-name').textContent, button.querySelector('.price').textContent])), diplomacy);
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture('taram-start-desktop');
  await capture('taram-desktop', true);
  await diplomaticTrigger.click();
  assert.equal(await select.inputValue(), '');
  await approve.click();
  assert.ok(await taram.locator('[data-taram-step="done"]').isHidden());
  for (const [index, [title, price]] of diplomacy.entries()) {
    await select.selectOption({ label: title });
    assert.equal(await select.inputValue(), String(index));
    assert.equal(await taram.locator('.taram-selected').textContent(), title);
    assert.equal(await cost.textContent(), price);
  }
  await capture('taram-selection-desktop');
  await approve.click();
  await capture('taram-confirmation-desktop');
  await taram.getByRole('button', { name: 'Удалиться с достоинством' }).click();
  assert.ok(await didFocus(diplomaticTrigger));
  for (const [index, [, price]] of diplomacy.entries()) {
    const row = rows.nth(index);
    await row.click();
    assert.equal(await select.inputValue(), String(index));
    assert.equal(await cost.textContent(), price);
    assert.equal(await taram.locator('.taram-select-field').evaluate(field => getComputedStyle(field).outlineStyle), 'none');
    await page.keyboard.press('Escape');
    assert.ok(await didFocus(row));
  }
  await page.reload();
  assert.equal(await rows.count(), 13);
  await go('missing/nested', 404);
  await capture('404-desktop');

  await page.setViewportSize({ width: 390, height: 844 });
  await go();
  await capture('start-mobile');
  await preview.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('.certificate-preview').getContext('2d').getImageData(0, 0, 1, 1).data[3] === 255);
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture('home-mobile', true);
  await page.getByRole('button', { name: 'Открыть меню' }).click();
  assert.equal(await page.locator('main').evaluate(main => main.inert), true);
  await capture('menu-mobile');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('main').evaluate(main => main.inert), false);

  await go('services/');
  await capture('taram-mobile', true);
  await rows.last().click();
  await capture('taram-selection-mobile');
  await approve.click();
  await capture('taram-confirmation-mobile');
  await taram.getByRole('button', { name: 'Удалиться с достоинством' }).click();
  assert.ok(await didFocus(rows.last()));
  await go();
  await learning(2, 'learning-mobile');

  await page.getByRole('button', { name: 'Получить мой сертификат' }).click();
  const dialog = page.locator('.certificate-modal');
  const input = dialog.getByLabel('Введите ваше имя и фамилию');
  const generate = dialog.getByRole('button', { name: 'Получить сертификат', exact: true });
  assert.ok(await input.evaluate(field => document.activeElement === field && getComputedStyle(field).outlineOffset === '-2px'));
  await input.fill('  ');
  await generate.click();
  assert.ok(await dialog.locator('.certificate-result').isHidden());
  for (const name of ['Жанна-Мария О’Коннор', 'Anne-Marie O\'Connor', '<img src=x> Иван', 'ОченьДлинноеИмя '.repeat(5).trim(), 'Людмила\nИванова']) {
    await input.fill(name);
    await generate.click();
    const expected = await input.inputValue();
    await page.waitForFunction(expected => document.querySelector('.certificate-result canvas').getAttribute('aria-label') === 'Сертификат абсолютной уверенности. ' + expected, expected);
    assert.ok(await checkOverflow());
  }
  assert.equal(await dialog.locator('img').count(), 0);
  await input.fill('Жанна-Мария О’Коннор');
  await generate.click();
  await page.waitForFunction(() => document.querySelector('.certificate-result canvas').getAttribute('aria-label')?.endsWith('Жанна-Мария О’Коннор'));
  await capture('certificate-mobile');
  await page.setViewportSize({ width: 1440, height: 1080 });
  await capture('certificate-desktop');

  for (const [label, ext] of [['Сохранить как фото', 'png'], ['Сохранить в PDF', 'pdf']]) {
    const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: label }).click()]);
    await download.saveAs(folder + '/certificate-export.' + ext);
  }
  const png = await readFile(folder + '/certificate-export.png');
  assert.ok(png.subarray(0, 8).equals(pngSignature));
  const image = PNG.sync.read(png);
  assert.deepEqual([image.width, image.height], [3508, 2480]);
  assert.equal(png.readUInt32BE(png.indexOf('pHYs') + 4), 11811);
  const pdf = (await readFile(folder + '/certificate-export.pdf')).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.ok(pdf.includes('/Count 1'));
  assert.ok(pdf.includes('/MediaBox [0 0 841.88976 595.27559]'));
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(xref, xref + 4), 'xref');
  await page.keyboard.press('Escape');

  await page.setViewportSize({ width: 390, height: 844 });
  await go('about/');
  await capture('about-mobile', true);
  await go('missing/nested', 404);
  await capture('404-mobile');
  await page.getByRole('link', { name: 'Вернуться к познаваемому' }).click();
  assert.equal(page.url(), origin);

  const originalQr = PNG.sync.read(await readFile('assets/site-qr.png'));
  assert.equal(jsQR(originalQr.data, originalQr.width, originalQr.height)?.data, 'https://maratbikkinin.ru/');
  const svg = await readFile('assets/site-qr.svg', 'utf8');
  const qr = await page.evaluate(async markup => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    await image.decode();
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 400, 400);
    return Array.from(ctx.getImageData(0, 0, 400, 400).data);
  }, svg);
  assert.equal(jsQR(new Uint8ClampedArray(qr), 400, 400)?.data, 'https://maratbikkinin.ru/');
  assert.deepEqual(failures, []);
  assert.deepEqual(submissions, []);
  console.log('Chromium: маршруты, HTTP 404, 8 ширин, меню, FAQ, выпуски, оба входа в запись, Тарам и все 13 услуг, PDF/PNG, оба QR; без ошибок ресурсов, JavaScript и внешних запросов.');
} finally {
  await browser.close();
}

