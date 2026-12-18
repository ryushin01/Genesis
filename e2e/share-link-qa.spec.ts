// 메인 맺음 구역 '링크 공유' 단추(#110) QA 검수 테스트.
//
// 개발 테스트(site.spec.ts, ShareLink.test.tsx)가 다루지 않은 경우를 수용 기준(AC) 번호별로 사용자 동작으로 확인합니다.
// 공유 오류 뒤 복사 실패 갈래, 주소 칸 전체 선택, 처리 중 잠금, 초점 외곽선·대비·전환 없음, 실제 클립보드 내용.
import { expect, test, type Page } from '@playwright/test';

const SHARE_URL = 'https://zero.ryushin0.co.kr/main';

type Mode = { share: 'none' | 'ok' | 'abort' | 'error' | 'pending'; copy: 'ok' | 'fail' | 'none' };

/** 페이지가 뜨기 전에 기기 공유·클립보드 대역을 넣고 /main을 엽니다. 불린 인자는 window.__qaCalls에 남깁니다. */
async function openMain(page: Page, mode: Mode) {
  await page.addInitScript((m) => {
    const calls: unknown[] = [];
    Object.assign(window, { __qaCalls: calls });
    // 대역 공유: 성공·취소(AbortError)·그 밖의 오류·끝나지 않음(처리 중 확인용)
    const share = (data: unknown) => {
      calls.push(['share', data]);
      if (m.share === 'ok') return Promise.resolve();
      if (m.share === 'abort') return Promise.reject(new DOMException('cancel', 'AbortError'));
      if (m.share === 'error') return Promise.reject(new DOMException('blocked', 'NotAllowedError'));
      return new Promise(() => {});
    };
    Object.defineProperty(navigator, 'share', { configurable: true, value: m.share === 'none' ? undefined : share });
    const clipboard = {
      writeText: (text: string) => (calls.push(['copy', text]), m.copy === 'ok' ? Promise.resolve() : Promise.reject(new Error('denied'))),
    };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: m.copy === 'none' ? undefined : clipboard });
  }, mode);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/main');
}

const calls = (page: Page) => page.evaluate(() => Reflect.get(window, '__qaCalls'));
const closing = (page: Page) => page.locator('#closing');
const shareButton = (page: Page) => closing(page).getByRole('button', { name: '링크 공유' });

// AC1: 상태 칸은 누르기 전부터 비어 있는 채로 있어야 낭독기가 바뀐 글을 읽습니다.
test('누르기 전부터 맺음 구역에 빈 상태 칸이 있다(AC1·AC3)', async ({ page }) => {
  await openMain(page, { share: 'none', copy: 'ok' });
  await expect(shareButton(page)).toBeVisible();
  await expect(shareButton(page)).toHaveAttribute('type', 'button');
  await expect(closing(page).getByRole('status')).toHaveCount(1);
  await expect(closing(page).getByRole('status')).toBeEmpty();
});

// AC1: Space 키로도 누를 수 있습니다(개발 테스트는 Enter만 봄).
test('Space 키로도 단추를 눌러 복사한다(AC1)', async ({ page }) => {
  await openMain(page, { share: 'none', copy: 'ok' });
  await shareButton(page).focus();
  await page.keyboard.press('Space');
  await expect(closing(page).getByRole('status')).toHaveText('링크를 복사했어요');
});

// AC2: 공유 창을 닫으면(취소) 복사하지 않고 아무 안내도 하지 않습니다.
test('기기 공유 취소 때는 복사하지 않고 상태 칸이 비어 있다(AC2)', async ({ page }) => {
  await openMain(page, { share: 'abort', copy: 'ok' });
  await shareButton(page).click();
  await expect.poll(() => calls(page)).toEqual([['share', { title: '프로젝트 제로', url: SHARE_URL }]]);
  await expect(closing(page).getByRole('status')).toBeEmpty();
  await expect(shareButton(page)).not.toHaveAttribute('aria-disabled');
});

// AC2·AC4: 공유가 오류로 실패하고 복사도 실패하면 주소 칸까지 내려갑니다.
test('기기 공유 오류 뒤 복사도 실패하면 주소 칸을 보여 준다(AC2·AC4)', async ({ page }) => {
  await openMain(page, { share: 'error', copy: 'fail' });
  await shareButton(page).click();
  await expect(closing(page).getByRole('textbox', { name: '공유할 주소' })).toHaveValue(SHARE_URL);
  expect(await calls(page)).toEqual([
    ['share', { title: '프로젝트 제로', url: SHARE_URL }],
    ['copy', SHARE_URL],
  ]);
});

// 처리 중: 공유 창이 열려 있는 동안 단추는 aria-disabled이고 "처리 중…"을 알리며, 다시 눌러도 한 번만 부릅니다.
test('공유 창이 열린 동안 단추가 잠기고 처리 중을 알린다(AC2)', async ({ page }) => {
  await openMain(page, { share: 'pending', copy: 'ok' });
  await shareButton(page).click();
  await expect(shareButton(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(closing(page).getByRole('status')).toHaveText('처리 중…');
  // 잠긴 동안에도 초점은 단추에 남아 있어(disabled가 아님) 키보드로 다시 누를 수 있지만, 한 번만 처리합니다.
  // Playwright click()은 aria-disabled 단추를 누를 수 없다고 보고 기다리므로 Enter로 누릅니다.
  await expect(shareButton(page)).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await calls(page)).toHaveLength(1);
});

// AC3: 실제 브라우저 클립보드에 대표 주소가 들어가는지 봅니다(대역 없이, 권한을 준 Chromium).
test('지원하지 않는 브라우저에서 실제 클립보드에 대표 주소가 들어간다(AC3)', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', '클립보드 읽기 권한은 Chromium에서만 줄 수 있음');
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/main');
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
  await shareButton(page).click();
  await expect(closing(page).getByRole('status')).toHaveText('링크를 복사했어요');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SHARE_URL);
});

// AC4: 주소 칸에 키보드로 오면 전체가 선택되어 바로 복사할 수 있습니다.
test('주소 칸에 Tab으로 오면 주소 전체가 선택된다(AC4)', async ({ page }) => {
  await openMain(page, { share: 'none', copy: 'none' });
  await shareButton(page).focus();
  await page.keyboard.press('Enter');
  const field = closing(page).getByRole('textbox', { name: '공유할 주소' });
  await expect(field).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  const selected = await field.evaluate((el: HTMLInputElement) => el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0));
  expect(selected).toBe(SHARE_URL);
});

// AC5: 키보드 초점 외곽선 3px(offset 3px), 흑백, 전환 애니메이션 없음, 주소 칸 높이 44px 이상.
test('단추·주소 칸의 초점 외곽선과 크기, 흑백·전환 없음을 지킨다(AC5)', async ({ page }) => {
  await openMain(page, { share: 'none', copy: 'fail' });
  await closing(page).getByRole('link', { name: 'Return to Intro' }).focus();
  await page.keyboard.press('Tab');
  const button = shareButton(page);
  await expect(button).toBeFocused();
  const style = await button.evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      outlineStyle: s.outlineStyle,
      outlineWidth: s.outlineWidth,
      outlineOffset: s.outlineOffset,
      color: s.color,
      background: s.backgroundColor,
      border: s.borderTopColor,
      transition: s.transitionDuration,
      animation: s.animationName,
    };
  });
  expect(style.outlineStyle).toBe('solid');
  expect(style.outlineWidth).toBe('3px');
  expect(style.outlineOffset).toBe('3px');
  // 흑백만: 글자·괘선은 검정, 바탕은 흰색
  expect(style.color).toBe('rgb(0, 0, 0)');
  expect(style.border).toBe('rgb(0, 0, 0)');
  expect(style.background).toBe('rgb(255, 255, 255)');
  expect(style.transition.split(',').every((d) => parseFloat(d) === 0)).toBe(true);
  expect(style.animation).toBe('none');

  await page.keyboard.press('Enter');
  const field = closing(page).getByRole('textbox', { name: '공유할 주소' });
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  const fieldStyle = await field.evaluate((el) => {
    const s = getComputedStyle(el);
    return { outlineStyle: s.outlineStyle, outlineWidth: s.outlineWidth, height: el.getBoundingClientRect().height };
  });
  expect(fieldStyle.outlineStyle).toBe('solid');
  expect(fieldStyle.outlineWidth).toBe('3px');
  expect(fieldStyle.height).toBeGreaterThanOrEqual(44);
});

// AC5: 마우스로 누른 뒤에는 외곽선이 보이지 않습니다(:focus-visible만).
test('마우스로 누를 때는 초점 외곽선을 그리지 않는다(AC5)', async ({ page }) => {
  await openMain(page, { share: 'none', copy: 'ok' });
  await shareButton(page).click();
  await expect(closing(page).getByRole('status')).toHaveText('링크를 복사했어요');
  const outline = await shareButton(page).evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('none');
});
