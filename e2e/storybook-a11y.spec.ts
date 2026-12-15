// Storybook 접근성 E2E. axe는 자동으로 찾을 수 있는 접근성 문제(대비, 이름 없는 버튼, 잘못된 ARIA 등)를 검사하는 도구입니다.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';

/**
 * 함께 배포한 Storybook의 모든 스토리를 axe로 검사합니다. 위반이 하나라도 있으면 실패합니다
 * (`.storybook/preview.ts`의 `a11y: { test: 'error' }`와 같은 기준). 스토리 목록은 빌드한 index.json에서 읽습니다.
 */
interface StoryIndex {
  entries: Record<string, { id: string; type: string }>;
}

function isStoryIndex(value: unknown): value is StoryIndex {
  return typeof value === 'object' && value !== null && 'entries' in value && typeof value.entries === 'object';
}

/**
 * Storybook의 접근성 애드온(`a11y: { test: 'error' }`)도 스토리를 그릴 때마다 같은 iframe에서 axe를 돌립니다.
 * 그 검사가 끝나기 전에 우리 검사를 시작하면 axe가 `Axe is already running`으로 거절하므로(CI에서 가끔 실패),
 * 그 오류일 때만 잠깐 기다렸다가 다시 시도합니다. 다른 오류와 접근성 위반은 그대로 실패로 둡니다.
 */
async function analyzeWhenIdle(page: Page) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await new AxeBuilder({ page }).include('#storybook-root').analyze();
    } catch (error) {
      const busy = error instanceof Error && error.message.includes('Axe is already running');
      // 10번(약 2초) 넘게 바쁘면 경합이 아니라 다른 문제이므로 오류를 그대로 던집니다.
      if (!busy || attempt >= 10) throw error;
      await page.waitForTimeout(200);
    }
  }
}

test('Storybook의 모든 스토리에 접근성 위반이 없다', async ({ page, request, isMobile }) => {
  // 스토리 목록과 axe 결과는 기기 에뮬레이션과 상관없어, 모바일 프로젝트에서 같은 검사를 되풀이하지 않습니다.
  test.skip(isMobile, '스토리는 데스크톱에서 한 번만 봅니다');
  const response = await request.get('/storybook/index.json');
  expect(response.status()).toBe(200);
  const index: unknown = await response.json();
  if (!isStoryIndex(index)) throw new Error('Storybook index.json 모양이 다릅니다.');
  const stories = Object.values(index.entries).filter((entry) => entry.type === 'story');
  expect(stories.length).toBeGreaterThan(0);

  for (const { id } of stories) {
    await test.step(id, async () => {
      await page.goto(`/storybook/iframe.html?id=${id}&viewMode=story`);
      await page.locator('#storybook-root > *').first().waitFor();
      const { violations } = await analyzeWhenIdle(page);
      expect(
        violations.map((violation) => `${violation.id}: ${violation.help}`),
        id,
      ).toEqual([]);
    });
  }
});
