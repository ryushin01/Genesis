// 메인 구역 진행 점(#107) QA 검수 테스트.
//
// 개발 테스트(site.spec.ts)가 다루지 않은 경우를 수용 기준(AC) 번호별로 사용자 동작으로 확인합니다.
// 긴 서사 구역 한가운데에서의 판정, 마우스 클릭 이동, 목록 구조, 활성·비활성 점의 모양 차이, 전환 애니메이션 없음.
import { expect, test, type Page } from '@playwright/test';

const progress = (page: Page) => page.getByRole('navigation', { name: '구역 진행' });
const currentDot = (page: Page) => progress(page).locator('a[aria-current="true"]');

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/main');
});

// AC1: 화면 세 개 길이의 서사 구역 한가운데에서는 화면을 다 차지한 서사가 현재 구역이다(짧은 구역에 밀리지 않음).
test('긴 서사 구역 한가운데에서는 서사 점이 현재 구역이다(AC1)', async ({ page }) => {
  await page.evaluate(() => {
    const section = document.getElementById('prologue');
    if (!section) return;
    const rect = section.getBoundingClientRect();
    window.scrollTo({ top: rect.top + window.scrollY + rect.height / 2 - window.innerHeight / 2, behavior: 'instant' });
  });
  await expect(currentDot(page)).toHaveText('서사');
  await expect(currentDot(page)).toHaveCount(1);
});

// AC1: 두 구역이 걸친 경계에서는 화면을 더 많이 차지한 쪽이 현재 구역이다.
test('구조 구역이 화면의 70%를 차지하면 구조 점이 현재 구역이다(AC1)', async ({ page }) => {
  await page.evaluate(() => {
    const section = document.getElementById('structure');
    if (!section) return;
    // 구조 구역 맨 위가 화면 위에서 30% 지점에 오게 둡니다(위 30%는 서사, 아래 70%는 구조).
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: 'instant' });
  });
  await expect(currentDot(page)).toHaveText('구조');
});

// AC2: 마우스로 점을 누르면 그 구역으로 이동하고 초점도 그 구역에 간다.
test('마우스로 맺음 점을 누르면 맺음 구역으로 가고 초점이 간다(AC2)', async ({ page }) => {
  await progress(page).getByRole('link', { name: '맺음' }).click();
  await expect(page).toHaveURL(/#closing$/);
  await expect(page.locator('#closing')).toBeFocused();
  await expect(page.getByRole('link', { name: 'Return to Intro' })).toBeInViewport();
  await expect(currentDot(page)).toHaveText('맺음');
});

// AC3: 이름 있는 nav 안의 순서 목록이고, 점마다 구역 이름을 읽으며 aria-current는 하나뿐이다.
test('구역 진행은 순서 목록이고 현재 표시는 하나뿐이다(AC3)', async ({ page }) => {
  const list = progress(page).getByRole('list');
  await expect(list).toHaveCount(1);
  expect(await list.evaluate((el) => el.tagName)).toBe('OL');
  await expect(list.getByRole('listitem')).toHaveCount(4);
  await expect(progress(page).locator('[aria-current]')).toHaveCount(1);
  await expect(currentDot(page)).toHaveAttribute('aria-current', 'true');
});

// AC3·AC4: 색만이 아니라 크기·채움으로 현재 점을 구분하고, 점이 바뀔 때 전환 애니메이션이 없다.
test('현재 점은 더 크고 채워져 있으며 전환 효과가 없다(AC3·AC4)', async ({ page }) => {
  const dotStyle = (name: string) =>
    progress(page)
      .getByRole('link', { name })
      .locator('span[aria-hidden="true"]')
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          width: el.getBoundingClientRect().width,
          background: style.backgroundColor,
          transition: style.transitionDuration,
          animation: style.animationName,
        };
      });
  const current = await dotStyle('처음');
  const other = await dotStyle('서사');
  expect(current.width).toBeGreaterThan(other.width);
  expect(current.background).not.toBe(other.background);
  for (const s of [current, other]) {
    expect(s.transition.split(',').every((d) => parseFloat(d) === 0)).toBe(true);
    expect(s.animation).toBe('none');
  }
  // 흑백만: 점 묶음은 흰색 + difference 혼합이라 바탕의 반대색(흑/백)으로 보입니다.
  expect(await progress(page).evaluate((el) => getComputedStyle(el).mixBlendMode)).toBe('difference');
});
