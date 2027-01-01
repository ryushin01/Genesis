// E2E(끝에서 끝까지) 테스트: 실제 브라우저(Chromium)로 빌드한 사이트를 열어 사용자처럼 조작합니다(Playwright, pnpm e2e).
//
// 읽는 법
// - test(이름, async ({ page }) => { … }): 테스트 하나. page가 브라우저 탭입니다.
// - page.getByRole("link", { name: "…" }): 역할과 이름으로 요소를 찾습니다(화면 낭독기가 찾는 방식과 같음).
// - await expect(…).toBeVisible(): 조건이 맞을 때까지 잠깐 기다렸다가 확인합니다(자동 재시도).
// - test.skip(isMobile, 까닭): 모바일 프로젝트에서는 건너뜁니다(playwright.config.ts에 데스크톱·모바일 두 프로젝트).
//
// 이 파일: 인트로와 메인의 기본 흐름, 접근성(axe), 보안 헤더(CSP), WebGL 자원 정리, 404, robots·sitemap, Storybook.
import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Locator, type Page } from '@playwright/test';

/**
 * 모든 테스트에서 CSP(보안 헤더)가 막은 요청·스크립트가 없는지 확인합니다.
 * 콘솔은 화면을 옮겨도 이어지므로 인트로와 메인을 오가는 동안의 위반도 모두 잡습니다.
 */
const test = base.extend<{ cspViolations: string[] }>({
  cspViolations: [
    async ({ page }, use) => {
      const violations: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error' && /Content Security Policy/i.test(message.text())) violations.push(message.text());
      });
      await use(violations);
      expect(violations, 'CSP 위반').toEqual([]);
    },
    { auto: true },
  ],
});

async function expectNoOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
}

/** 키보드로 온 초점이 실선 외곽선으로 보이는지 봅니다. 초점은 focus()가 아니라 실제 Tab으로 옮긴 뒤 부릅니다. */
async function expectKeyboardFocusRing(target: Locator) {
  await expect(target).toBeFocused();
  await expect(target).toBeInViewport();
  expect(await target.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
  await expect(target).toHaveCSS('outline-style', 'solid');
  expect(await target.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThan(0);
}

test.describe('인트로', () => {
  test('맨 아래까지 내려가야 메인으로 가는 버튼이 보이고, 누르면 메인으로 간다', async ({ page }) => {
    await page.goto('/');
    const enter = page.getByRole('link', { name: '메인으로 들어가기' });
    await expect.poll(() => page.locator('[data-motion="on"]').count()).toBe(1);
    const distance = await enter.evaluate((el) => el.closest('section')!.getBoundingClientRect().top / window.innerHeight);
    expect(distance).toBeGreaterThan(5);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    // CI에는 GPU가 없어 장면이 느리게 그려집니다.
    await expect.poll(() => enter.evaluate((el) => getComputedStyle(el.parentElement!).opacity), { timeout: 30_000 }).toBe('1');
    await expect(enter).toBeInViewport();
    await enter.click();
    await expect(page).toHaveURL(/\/main$/);
    await expect(page.getByRole('heading', { level: 1, name: /프로젝트 제로/ })).toBeVisible();
  });

  /** 인트로 맨 아래에서 '메인으로 들어가기'와 오른쪽 아래에 고정된 장 바로가기 버튼이 겹치지 않는지 봅니다. */
  async function expectEnterClearOfChapterChip(page: Page) {
    // 배치만 보는 검사라 장면 모델은 받지 않습니다(GPU 없는 CI에서 느려지지 않게).
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    await expect.poll(() => page.locator('[data-motion="on"]').count()).toBe(1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const enter = page.getByRole('link', { name: '메인으로 들어가기' });
    const chip = page.getByRole('button', { name: /장 바로가기/ });
    await expect(enter).toBeInViewport();
    await expect(chip).toBeVisible();
    const a = await enter.boundingBox();
    const b = await chip.boundingBox();
    if (!a || !b) throw new Error('버튼 위치를 읽지 못했습니다.');
    // 두 상자가 가로·세로 모두 겹치면 겹친 것입니다.
    const overlaps = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    const size = page.viewportSize();
    expect(overlaps, `${size?.width}×${size?.height} 메인으로 들어가기 ${JSON.stringify(a)} · 장 바로가기 ${JSON.stringify(b)}`).toBe(
      false,
    );
  }

  test('결말 장의 메인으로 가는 버튼은 오른쪽 아래 장 바로가기 버튼과 겹치지 않는다', async ({ page }) => {
    // 겹친 곳을 누르면 위에 고정된 장 바로가기 버튼이 눌리므로(#83에서 출처 문단을 빼자 모바일에서 겹침), 두 상자가 겹치지 않는지 봅니다.
    await expectEnterClearOfChapterChip(page);
  });

  test('결말 장의 메인으로 가는 버튼 글자는 흰 바탕 위 검은색(#000000)이다', async ({ page }) => {
    // 색만 보는 검사라 장면 모델은 받지 않습니다(GPU 없는 CI에서 느려지지 않게).
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    const enter = page.getByRole('link', { name: '메인으로 들어가기' });
    // 대표 지정 색(#85): 흰 바탕(#fff)과 대비 21:1.
    await expect(enter).toHaveCSS('color', 'rgb(0, 0, 0)');
    await expect(enter).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });

  test('결말 장의 메인으로 가는 버튼은 마우스를 올리거나 초점을 받아도 글자가 검은색이고 커짐·초점 외곽선은 그대로다', async ({ page }) => {
    // QA 수용 기준 AC2(#85): 글자색만 바꾸고 hover(살짝 커짐)·초점 외곽선은 그대로여야 합니다. 장면 모델은 받지 않습니다.
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    await expect.poll(() => page.locator('[data-motion="on"]').count()).toBe(1);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const enter = page.getByRole('link', { name: '메인으로 들어가기' });
    await expect(enter).toBeInViewport();

    // 마우스를 올리면 scale(1.04)로 커집니다(계산값은 matrix(1.04, 0, 0, 1.04, …)).
    await enter.hover();
    await expect(enter).toHaveCSS('transform', /^matrix\(1\.04, 0, 0, 1\.04/);
    await expect(enter).toHaveCSS('color', 'rgb(0, 0, 0)');

    // 마우스를 치우고 초점을 주면 실선 외곽선이 보입니다(:focus-visible).
    await page.mouse.move(0, 0);
    await enter.focus();
    await expect(enter).toHaveCSS('outline-style', 'solid');
    await expect(enter).toHaveCSS('color', 'rgb(0, 0, 0)');
  });

  test('동작 줄이기에서도 결말 장의 메인으로 가는 버튼 글자는 검은색이고 전환 효과가 없다', async ({ page }) => {
    // QA 수용 기준 AC2(#85): 동작 줄이기에서는 전환(transition) 없이 바로 바뀌는 동작이 그대로여야 합니다.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-motion="off"]')).toBeVisible();
    const enter = page.getByRole('link', { name: '메인으로 들어가기' });
    await expect(enter).toHaveCSS('color', 'rgb(0, 0, 0)');
    await expect(enter).toHaveCSS('transition-duration', '0s');
  });

  // 가장 작은 폰(320×568), 좁은 화면 기준(640px) 바로 위 폭, 가로로 눕힌 폰에서도 겹치지 않아야 합니다.
  // 두 프로젝트 기본 크기(1440×900, Pixel 7) 밖이라 따로 봅니다. 건너뜀을 늘리지 않게 두 프로젝트에서 모두 돕니다.
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 641, height: 700 },
    { width: 844, height: 390 },
  ]) {
    test(`${viewport.width}×${viewport.height} 화면에서도 결말 장의 메인으로 가는 버튼이 장 바로가기 버튼과 겹치지 않는다`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await expectEnterClearOfChapterChip(page);
    });
  }

  test('키보드로 버튼에 가면 맨 아래 장면으로 이동한다', async ({ page, isMobile }) => {
    // 모바일 프로젝트(Pixel 7)는 터치 기기라 키보드 조작 검사는 데스크톱 프로젝트에서만 합니다.
    test.skip(isMobile, '키보드 검사는 데스크톱에서만 합니다');
    // 스크롤만 보는 검사라 장면은 띄우지 않습니다. GPU 없는 CI에서는 장면을 만드는 동안 메인 스레드가 몇 초씩 막혀
    // 확인 호출이 늦어지고 시간을 넘기곤 했습니다(스크롤은 초점 직후 바로 맨 아래에 닿음).
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    // 로딩 화면이 덮는 동안 본문은 inert라 초점이 가지 않으므로, 실패가 확정돼 로딩 화면이 치워진 뒤에 봅니다.
    await expect(page.locator('[data-motion="on"][data-scene="failed"]')).toHaveCount(1);
    await page.getByRole('link', { name: '메인으로 들어가기' }).focus();
    await expect
      .poll(() => page.evaluate(() => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2))
      .toBe(true);
  });

  test('장 바로가기로 결말까지 건너뛰고, 목록을 연 채로도 접근성 위반이 없다', async ({ page }) => {
    // 스크롤만 보는 검사라 장면은 띄우지 않습니다(위의 키보드 검사와 같은 까닭).
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    await expect.poll(() => page.locator('[data-motion="on"]').count()).toBe(1);

    const chip = page.getByRole('button', { name: /장 바로가기/ });
    await expect(chip).toContainText('Prologue');
    await chip.click();
    const list = page.getByRole('navigation', { name: '장 바로가기' });
    await expect(list).toBeVisible();
    await expect(list.getByRole('link')).toHaveText(['Prologue', 'myths', 'entangled', 'cosmos', 'war', 'zero']);
    await expectNoViolations(page);

    await list.getByRole('link', { name: 'zero' }).click();
    await expect(list).toBeHidden();
    await expect(page.getByRole('link', { name: '메인으로 들어가기' })).toBeInViewport();
    // 칩은 옮겨 간 장의 이름으로 바뀝니다.
    await expect(chip).toContainText('zero');

    // 가운데 장을 고르면 그 장의 글이 다 보이는 자리에 섭니다.
    await chip.click();
    await list.getByRole('link', { name: 'cosmos' }).click();
    await expect(page.getByText('우주적 규모로 확대되고,')).toBeInViewport();
    await expect
      .poll(() => page.getByText('우주적 규모로 확대되고,').evaluate((el) => getComputedStyle(el.closest('div')!).opacity))
      .toBe('1');
    // 고른 장이 주소에 남고, 목록은 지금 장 하나만 aria-current로 알립니다.
    await expect(page).toHaveURL(/#chapter-cosmos$/);
    // 목록은 닫혀 있어(popover) 역할로는 찾지 못하므로 id로 찾습니다.
    await expect(page.locator('#intro-chapters a[aria-current]')).toHaveText(['cosmos']);
  });

  test('장 주소로 열면 그 장의 글이 보이는 자리에서 시작하고, 스크롤하면 주소가 지금 장을 따라간다', async ({ page }) => {
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/#chapter-war');
    await expect.poll(() => page.locator('[data-motion="on"]').count()).toBe(1);
    // 브라우저 기본 동작(장의 맨 위)에서는 글이 아직 투명합니다. 글이 다 보이는 자리로 옮겨져 있어야 합니다.
    await expect(page.getByText('전쟁으로 이어진다.')).toBeInViewport();
    await expect.poll(() => page.getByText('전쟁으로 이어진다.').evaluate((el) => getComputedStyle(el.closest('div')!).opacity)).toBe('1');
    await expect(page.getByRole('button', { name: /장 바로가기/ })).toContainText('war');

    // 맨 위로 올리면 표제 장이고, 주소는 #이 없는 원래 주소로 돌아옵니다. 기록은 쌓이지 않습니다.
    const entries = await page.evaluate(() => history.length);
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await expect(page.getByRole('button', { name: /장 바로가기/ })).toContainText('Prologue');
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => history.length)).toBe(entries);
  });

  test('인트로와 메인을 오가도 WebGL 컨텍스트와 그리기 루프가 남지 않는다', async ({ page, isMobile }) => {
    // 장면을 여러 번 만들고 지우면 소프트웨어 GL에서 오래 걸려, WebGL 정리 확인은 데스크톱 프로젝트에서 한 번만 합니다.
    test.skip(isMobile, '장면을 여러 번 만드는 검사는 데스크톱에서만 합니다');
    test.setTimeout(180_000);
    // 장면을 소프트웨어로 그리는 CI에서도 프레임이 너무 느려지지 않게 화면을 줄입니다.
    await page.setViewportSize({ width: 800, height: 500 });
    // 페이지가 만든 WebGL 컨텍스트를 약한 참조로 모아 살아 있는(잃지 않은) 컨텍스트 수를 세고, rAF 호출 수도 셉니다.
    await page.addInitScript(() => {
      const log: WeakRef<WebGLRenderingContext>[] = [];
      const counter = { frames: 0 };
      Object.assign(window, { __webglContexts: log, __frameRequests: counter });
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: Parameters<typeof original>) {
        const context = original.apply(this, args);
        if (context && String(args[0]).startsWith('webgl')) log.push(new WeakRef(context as WebGLRenderingContext));
        return context;
      } as typeof original;
      const request = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (callback) => {
        counter.frames += 1;
        return request(callback);
      };
    });
    const liveContexts = () =>
      page.evaluate(() => {
        const log = (window as unknown as { __webglContexts: WeakRef<WebGLRenderingContext>[] }).__webglContexts;
        return log.filter((ref) => {
          const context = ref.deref();
          return context !== undefined && !context.isContextLost();
        }).length;
      });
    const frameRequests = () => page.evaluate(() => (window as unknown as { __frameRequests: { frames: number } }).__frameRequests.frames);

    await page.goto('/');
    for (let round = 0; round < 2; round += 1) {
      // CI에는 GPU가 없어 장면이 느리게 뜹니다.
      await expect(page.getByRole('button', { name: '배경 애니메이션 정지' })).toBeVisible({ timeout: 60_000 });
      expect(await liveContexts()).toBe(1);
      if (round === 0) {
        // 해상도 자동 조절이 일어난 뒤에 떠납니다. 이때 그리기 루프가 둘로 갈라지면 장면을 닫은 뒤에도 하나가 남습니다.
        // 느린 기기처럼 매 프레임 메인 스레드를 40ms씩 붙잡아, GPU 유무와 상관없이 몇 초 안에 조절이 일어나게 합니다.
        const canvasWidth = () => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.width);
        // GPU 없는 환경은 처음부터 해상도를 낮춰 시작하므로, 시작할 때의 폭보다 더 줄어드는지(자동 조절이 실제로 일어났는지) 봅니다.
        const startWidth = await canvasWidth();
        await page.evaluate(() => {
          const state = { busy: true };
          Object.assign(window, { __busyFrames: state });
          const hold = () => {
            if (!state.busy) return;
            const start = performance.now();
            while (performance.now() - start < 40) {
              // 프레임을 늦추려고 일부러 기다립니다.
            }
            window.requestAnimationFrame(hold);
          };
          window.requestAnimationFrame(hold);
        });
        try {
          await expect.poll(canvasWidth, { timeout: 60_000 }).toBeLessThan(startWidth);
        } finally {
          await page.evaluate(() => {
            (window as unknown as { __busyFrames: { busy: boolean } }).__busyFrames.busy = false;
          });
        }
      }
      // 로딩 화면의 조각이 다 흩어져야 링크가 눌립니다(그전에는 본문이 inert). 해상도를 재기 전에 기다리면 이미 낮아진 뒤라 여기서 기다립니다.
      await expect(page.locator('[data-loader]')).toHaveCount(0);
      await page.getByRole('link', { name: '메인으로 들어가기' }).click();
      await expect(page).toHaveURL(/\/main$/);
      await expect.poll(liveContexts).toBe(0);
      // 화면을 떠난 뒤에는 장면의 그리기 루프도 멈춰 있어야 합니다.
      const before = await frameRequests();
      await page.waitForTimeout(1_000);
      expect(await frameRequests()).toBe(before);
      await page.getByRole('link', { name: 'Return to Intro' }).click();
      await expect(page).toHaveURL(/\/$/);
    }
  });

  test('동작 줄이기에서는 장면 없이 모든 글을 보여 주고 접근성 위반이 없다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-motion="off"]')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
    // 움직이는 장면 대신 정지 장면과 결말(로고) 이미지를 보입니다. 꾸밈이라 화면 낭독기에는 숨깁니다.
    await expect(page.locator('[data-still="flight"][aria-hidden="true"]')).toHaveCount(1);
    await expect(page.locator('[data-still="finale"][aria-hidden="true"]')).toHaveCount(1);
    await expect(page.getByText('전쟁으로 이어진다.')).toBeVisible();
    await expectNoOverflow(page);
    await expectNoViolations(page);
  });

  // #127 AC1: 멀미를 줄이려는 방문자에게는 아무것도 움직이지 않고, 스크롤로 나타나던 글이 처음부터 모두 보여야 합니다.
  test('동작 줄이기에서는 움직이는 것이 하나도 없고 모든 장의 글이 처음부터 보인다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    // data-motion은 설정을 읽기 전에도 off라서, 동작 줄이기를 읽은 뒤에만 생기는 정지 장면을 기다립니다.
    await expect(page.locator('[data-still="flight"]')).toHaveCount(1);
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);

    const texts = [
      page.getByRole('heading', { level: 1, name: /project\s*zero/ }),
      page.getByText('신화는 하나가 아니다.'),
      page.getByText('하나의 이야기로 얽힌다.'),
      page.getByText('우주적 규모로 확대되고,'),
      page.getByText('전쟁으로 이어진다.'),
      page.getByRole('heading', { level: 2, name: /제로에서 시작된다/ }),
      page.getByRole('link', { name: '메인으로 들어가기' }),
    ];
    for (const text of texts) {
      await expect(text).toBeVisible();
      // toBeVisible은 투명도를 보지 않고, 글을 숨기는 투명도는 조상에 걸릴 수 있어 가장 옅은 값을 봅니다.
      const faintest = await text.evaluate((el) => {
        let lowest = 1;
        for (let node: Element | null = el; node; node = node.parentElement)
          lowest = Math.min(lowest, Number(getComputedStyle(node).opacity));
        return lowest;
      });
      expect(faintest, String(text)).toBe(1);
    }
  });

  // #127 AC1·AC3: 링크는 화면 여섯 개 아래에 있지만, 첫 Tab 한 번으로 화면 안에 나타나야 합니다.
  test('동작 줄이기에서는 첫 Tab으로 메인으로 들어가기에 닿고 Enter로 메인에 간다', async ({ page, isMobile }) => {
    test.skip(isMobile, '키보드 검사는 데스크톱에서만 합니다');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-still="flight"]')).toHaveCount(1);

    await page.keyboard.press('Tab');
    await expectKeyboardFocusRing(page.getByRole('link', { name: '메인으로 들어가기' }));
    await expectNoViolations(page);

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/main$/);
  });

  // #127 AC2·AC3: 마우스 없이도 긴 스크롤을 건너뛰어 메인까지 갈 수 있어야 합니다.
  test('키보드만으로 장 바로가기에서 결말로 건너뛰어 메인에 가고, 닿는 곳마다 초점 외곽선이 보인다', async ({ page, isMobile }) => {
    test.skip(isMobile, '키보드 검사는 데스크톱에서만 합니다');
    // 장면이 뜨면 정지 버튼이 먼저 초점을 받아 순서가 달라지므로, 모델을 끊고 실패가 확정된 뒤 시작합니다.
    await page.route('**/models/**', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('[data-motion="on"][data-scene="failed"]')).toHaveCount(1);
    await expectNoViolations(page);

    const chip = page.getByRole('button', { name: /장 바로가기/ });
    await page.keyboard.press('Tab');
    await expectKeyboardFocusRing(chip);

    await page.keyboard.press('Enter');
    const list = page.getByRole('navigation', { name: '장 바로가기' });
    await expect(list).toBeVisible();
    // 목록은 여섯 장이고 zero가 마지막입니다.
    for (let i = 0; i < 6; i += 1) await page.keyboard.press('Tab');
    await expectKeyboardFocusRing(list.getByRole('link', { name: 'zero' }));

    await page.keyboard.press('Enter');
    await expect(list).toBeHidden();
    // 목록이 닫히면 초점은 칩으로 돌아오고, 그다음이 메인으로 가는 링크입니다.
    await expect(chip).toBeFocused();
    await page.keyboard.press('Tab');
    await expectKeyboardFocusRing(page.getByRole('link', { name: '메인으로 들어가기' }));

    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/main$/);
  });
});

test.describe('메인', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/main');
  });

  test('화면이 넘치지 않고 접근성 위반이 없다', async ({ page }) => {
    await expectNoOverflow(page);
    await expectNoViolations(page);
  });

  test('메뉴로 구역을 이동하고 Esc로 닫는다', async ({ page }) => {
    await page.getByRole('button', { name: /menu/i }).click();
    const dialog = page.getByRole('dialog', { name: '사이트 메뉴' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /menu/i }).click();
    await dialog.getByRole('link', { name: /구조/ }).click();
    await expect(page).toHaveURL(/#structure$/);
    await expect(page.getByRole('heading', { name: '세 개의 흐름' })).toBeInViewport();
    // 다음 탭이 옮겨 간 구역부터 이어지도록 초점도 그 구역에 있습니다.
    await expect(page.locator('#structure')).toBeFocused();
    // 기록 보관소는 콘텐츠가 완성될 때까지 숨깁니다(구역도, 메뉴의 항목도 없음).
    await expect(page.locator('#archive')).toHaveCount(0);
  });

  test('인트로로 돌아갈 수 있다', async ({ page }) => {
    await page.getByRole('link', { name: 'Return to Intro' }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  // #101 AC1~AC4: 맨 위에서는 없고, 내려가면 나타나며, 키보드로 눌러 맨 위·본문 시작으로 돌아갑니다(beforeEach가 동작 줄이기를 켬).
  test('맨 위로 버튼은 내려가야 나타나고, 키보드로 누르면 맨 위로 가서 본문 시작에 초점을 둔다', async ({ page }) => {
    const toTop = page.getByRole('button', { name: /맨 위로/ });
    await expect(toTop).toHaveCount(0);
    // 맨 위에서는 Tab 순서에도 없습니다: 바로가기 → 메뉴 다음은 구역 진행 점 4개(#107), 그다음은 본문 안의 링크입니다.
    for (let i = 0; i < 7; i += 1) await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Return to Intro' })).toBeFocused();

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(toTop).toBeVisible();
    // 조작 크기 24×24px 이상(디자인은 48px)이고, 가운데 메뉴 버튼과 겹치지 않습니다.
    const box = (await toTop.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    const menu = (await page.getByRole('button', { name: /menu/i }).boundingBox())!;
    const overlaps =
      box.x < menu.x + menu.width && menu.x < box.x + box.width && box.y < menu.y + menu.height && menu.y < box.y + box.height;
    expect(overlaps).toBe(false);
    await expectNoViolations(page);

    await toTop.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole('main')).toBeFocused();
    await expect(toTop).toHaveCount(0);
  });

  // #101 QA(카인): 실제 브라우저에서 Space로도 누를 수 있고, 키보드 초점일 때 외곽선이 보입니다(AC2).
  test('맨 위로 버튼은 Space로도 동작하고 키보드 초점에 외곽선이 보인다', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const toTop = page.getByRole('button', { name: /맨 위로/ });
    await expect(toTop).toBeVisible();
    // 마우스가 아니라 키보드로 초점이 온 것으로 보이게, 메뉴에서 Tab으로 넘어옵니다(메뉴 → 맨 위로 순서).
    await page.getByRole('button', { name: /menu/i }).focus();
    await page.keyboard.press('Tab');
    await expect(toTop).toBeFocused();
    const outline = await toTop.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.getByRole('main')).toBeFocused();
  });

  // #101 QA(카인): 맨 아래에서 버튼이 바닥글 저작권 글자를 가리지 않고, 320px 좁은 화면에서도 메뉴와 겹치지 않습니다(AC4).
  for (const width of [320, 1440]) {
    test(`${width}px 너비에서 맨 위로 버튼이 메뉴·바닥글과 겹치지 않는다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const toTop = page.getByRole('button', { name: /맨 위로/ });
      await expect(toTop).toBeVisible();
      const box = await toTop.boundingBox();
      const others = [page.getByRole('button', { name: /menu/i }), page.getByText('© 2026 project zero')];
      for (const other of others) {
        const b = await other.boundingBox();
        expect(box).not.toBeNull();
        expect(b).not.toBeNull();
        if (!box || !b) continue;
        const overlaps = box.x < b.x + b.width && b.x < box.x + box.width && box.y < b.y + b.height && b.y < box.y + box.height;
        expect(overlaps).toBe(false);
      }
    });
  }

  // #101 QA(카인): 동작 줄이기를 끈 사용자도 부드러운 스크롤 끝에 맨 위에 도착하고 본문 시작에 초점이 갑니다(AC3).
  test('동작 줄이기를 꺼도 맨 위로 버튼이 맨 위·본문 시작으로 데려간다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole('button', { name: /맨 위로/ }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBe(0);
    await expect(page.getByRole('main')).toBeFocused();
  });

  // #105 QA(카인) AC2: 동작 줄이기를 꺼도 부드러운 스크롤 없이, 누른 바로 그 순간 맨 위에 있어야 합니다.
  // 같은 evaluate 안에서 누르고 곧바로 scrollY를 읽으므로, smooth였다면 아직 0이 아니어서 실패합니다.
  test('동작 줄이기를 꺼도 맨 위로 버튼은 기다림 없이 바로 맨 위로 옮긴다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const toTop = page.getByRole('button', { name: /맨 위로/ });
    await expect(toTop).toBeVisible();
    const scrollYRightAfterClick = await toTop.evaluate((el) => {
      if (el instanceof HTMLElement) el.click();
      return window.scrollY;
    });
    expect(scrollYRightAfterClick).toBe(0);
    await expect(page.getByRole('main')).toBeFocused();
  });
});

test.describe('메인 구역 진행 점(#107)', () => {
  const progress = (page: Page) => page.getByRole('navigation', { name: '구역 진행' });
  const currentDot = (page: Page) => progress(page).locator('a[aria-current="true"]');
  /** 구역의 맨 위가 화면 맨 위에 오도록 바로 스크롤합니다. */
  const scrollToSection = (page: Page, id: string) =>
    page.evaluate((target) => {
      const section = document.getElementById(target);
      if (section) window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY, behavior: 'instant' });
    }, id);

  for (const motion of ['reduce', 'no-preference'] as const) {
    // AC1·AC3·AC5: 스크롤한 구역의 점 하나만 현재 구역이고, 숨긴 기록 보관소 점은 없습니다.
    test(`스크롤한 구역의 점 하나만 현재 구역이다(동작 줄이기 ${motion})`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: motion });
      await page.goto('/main');
      const links = progress(page).getByRole('link');
      await expect(links).toHaveText(['처음', '서사', '구조', '맺음']);
      await expect(currentDot(page)).toHaveCount(1);
      await expect(currentDot(page)).toHaveText('처음');
      for (const [id, label] of [
        ['prologue', '서사'],
        ['structure', '구조'],
        ['closing', '맺음'],
        ['opening', '처음'],
      ] as const) {
        await scrollToSection(page, id);
        await expect(currentDot(page)).toHaveText(label);
        await expect(currentDot(page)).toHaveCount(1);
      }
      // 맨 아래(바닥글까지)에서도 맺음이 현재 구역입니다.
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(currentDot(page)).toHaveText('맺음');
    });
  }

  // AC2·AC3: 키보드로 점에 가서 Enter를 누르면 그 구역이 화면에 오고 초점도 그 구역에 갑니다. 초점 외곽선이 보입니다.
  test('키보드 Enter로 구역을 옮기고 초점이 그 구역으로 간다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/main');
    await page.getByRole('button', { name: /menu/i }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const dot = progress(page).getByRole('link', { name: '구조' });
    await expect(dot).toBeFocused();
    expect(await dot.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#structure$/);
    await expect(page.locator('#structure')).toBeFocused();
    await expect(page.getByRole('heading', { name: '세 개의 흐름' })).toBeInViewport();
    await expect(currentDot(page)).toHaveText('구조');
    await expectNoViolations(page);
  });

  // AC2·AC4: 누르는 영역은 24×24px 이상이고, 메뉴·맨 위로·바닥글과 겹치지 않습니다.
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [1440, 900],
  ] as const) {
    test(`${width}px 너비에서 점이 24px 이상이고 메뉴·맨 위로·바닥글과 겹치지 않는다`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height });
      await page.goto('/main');
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.getByRole('button', { name: /맨 위로/ })).toBeVisible();
      const others = [
        page.getByRole('button', { name: /menu/i }),
        page.getByRole('button', { name: /맨 위로/ }),
        page.getByText('© 2026 project zero'),
      ];
      for (const dot of await progress(page).getByRole('link').all()) {
        const box = await dot.boundingBox();
        expect(box).not.toBeNull();
        if (!box) continue;
        expect(box.width).toBeGreaterThanOrEqual(24);
        expect(box.height).toBeGreaterThanOrEqual(24);
        for (const other of others) {
          const b = await other.boundingBox();
          expect(b).not.toBeNull();
          if (!b) continue;
          const overlaps = box.x < b.x + b.width && b.x < box.x + box.width && box.y < b.y + b.height && b.y < box.y + box.height;
          expect(overlaps).toBe(false);
        }
      }
    });
  }
});

// #110: 맺음 구역의 '링크 공유' 단추. 브라우저마다 기기 공유·클립보드 지원이 달라, 페이지가 뜨기 전에 대역을 넣어 갈래마다 확인합니다.
test.describe('메인 링크 공유(#110)', () => {
  const SHARE_URL = 'https://zero.ryushin0.co.kr/main';

  /** 기기 공유(share)와 클립보드 쓰기(writeText)의 동작을 정하고, 불린 인자를 window.__shareCalls에 남깁니다. */
  async function openMain(page: Page, mode: { share: boolean; copy: boolean }) {
    await page.addInitScript((m) => {
      const calls: unknown[] = [];
      Object.assign(window, { __shareCalls: calls });
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: m.share ? (data: unknown) => (calls.push(['share', data]), Promise.resolve()) : undefined,
      });
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: (text: string) => (calls.push(['copy', text]), m.copy ? Promise.resolve() : Promise.reject(new Error('denied'))),
        },
      });
    }, mode);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/main');
  }

  const calls = (page: Page) => page.evaluate(() => Reflect.get(window, '__shareCalls'));

  test('키보드로 단추를 눌러 주소를 복사하고 상태 칸으로 알린다(AC1·AC3·AC5)', async ({ page }) => {
    await openMain(page, { share: false, copy: true });
    const closing = page.locator('#closing');
    const button = closing.getByRole('button', { name: '링크 공유' });
    // 인트로 링크 다음 Tab 순서에 있습니다.
    await closing.getByRole('link', { name: 'Return to Intro' }).focus();
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    const box = (await button.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);

    await page.keyboard.press('Enter');
    await expect(closing.getByRole('status')).toHaveText('링크를 복사했어요');
    expect(await calls(page)).toEqual([['copy', SHARE_URL]]);
    // 초점은 단추에 그대로 남습니다.
    await expect(button).toBeFocused();
    await expectNoViolations(page);
  });

  test('기기 공유가 있으면 제목과 대표 주소로 공유 창을 연다(AC2)', async ({ page }) => {
    await openMain(page, { share: true, copy: true });
    await page.locator('#closing').getByRole('button', { name: '링크 공유' }).click();
    await expect.poll(() => calls(page)).toEqual([['share', { title: '프로젝트 제로', url: SHARE_URL }]]);
    await expect(page.locator('#closing').getByRole('status')).toBeEmpty();
  });

  test('복사도 실패하면 주소를 선택할 수 있는 칸으로 보여 주고 접근성 위반이 없다(AC4)', async ({ page }) => {
    await openMain(page, { share: false, copy: false });
    const closing = page.locator('#closing');
    await closing.getByRole('button', { name: '링크 공유' }).click();
    await expect(closing.getByRole('status')).toHaveText('복사하지 못했어요. 아래 주소를 직접 복사해 주세요.');
    const field = closing.getByRole('textbox', { name: '공유할 주소' });
    await expect(field).toHaveValue(SHARE_URL);
    await expect(field).not.toBeEditable();
    await expectNoOverflow(page);
    await expectNoViolations(page);
  });

  test('320px 맨 아래에서 공유 단추·주소 칸이 고정 MENU·TOP 단추와 겹치지 않는다(AC5)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openMain(page, { share: false, copy: false });
    const closing = page.locator('#closing');
    await closing.getByRole('button', { name: '링크 공유' }).click();
    await expect(closing.getByRole('textbox', { name: '공유할 주소' })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const fixed = [page.getByRole('button', { name: /menu/i }), page.getByRole('button', { name: /맨 위로/ })];
    await expect(fixed[1]).toBeVisible();
    for (const target of [closing.getByRole('button', { name: '링크 공유' }), closing.getByRole('textbox', { name: '공유할 주소' })]) {
      const a = (await target.boundingBox())!;
      for (const other of fixed) {
        const b = (await other.boundingBox())!;
        const overlaps = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
        expect(overlaps).toBe(false);
      }
    }
  });

  // 좁은 화면에서는 링크와 단추가 줄바꿈되고 서로 겹치지 않습니다(AC5).
  for (const width of [320, 390, 1440]) {
    test(`${width}px에서 인트로 링크와 공유 단추가 겹치지 않는다`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openMain(page, { share: false, copy: true });
      const closing = page.locator('#closing');
      const a = (await closing.getByRole('link', { name: 'Return to Intro' }).boundingBox())!;
      const b = (await closing.getByRole('button', { name: '링크 공유' }).boundingBox())!;
      const overlaps = a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      expect(overlaps).toBe(false);
      await expectNoOverflow(page);
    });
  }
});

test.describe('운영 준비', () => {
  test('없는 주소는 404 상태와 한국어 안내 화면을 보여 주고 접근성 위반이 없다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto('/no-such-page');
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: '페이지를 찾을 수 없습니다' })).toBeVisible();
    await expect(page).toHaveTitle('페이지를 찾을 수 없음 | 프로젝트 제로');
    await expectNoOverflow(page);
    await expectNoViolations(page);
    await page.getByRole('link', { name: '메인으로 가기' }).click();
    await expect(page).toHaveURL(/\/main$/);
  });

  test('보안 헤더와 공유 메타데이터를 보낸다', async ({ page, isMobile }) => {
    // 응답 헤더와 메타데이터는 기기마다 같으므로 데스크톱 프로젝트에서 한 번만 확인합니다.
    test.skip(isMobile, '응답 헤더와 메타데이터는 화면 크기와 상관없습니다');
    const response = await page.goto('/main');
    const headers = response!.headers();
    expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy']).toContain("'wasm-unsafe-eval'");
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    // HSTS는 max-age만 두고 includeSubDomains·preload는 넣지 않습니다(대표 결정 없이 범위를 넓히지 않음).
    expect(headers['strict-transport-security']).toBe('max-age=31536000');

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://zero.ryushin0.co.kr/main');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      'content',
      /^https:\/\/zero\.ryushin0\.co\.kr\/opengraph-image\.jpg/,
    );
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', 'ko_KR');
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  });

  // #80: "SF 전쟁"에서 "SF"를 뺀 문구가 화면·검색 설명·공유 미리보기 어디에나 같게 보여야 합니다.
  test('인트로와 메인 어디에도 "SF 전쟁"이 없고, 사이트 설명과 전쟁 아크는 "전쟁"으로 보인다', async ({ page, isMobile }) => {
    // 문구와 메타데이터는 기기마다 같으므로 데스크톱 프로젝트에서 한 번만 확인합니다.
    test.skip(isMobile, '문구와 메타데이터는 화면 크기와 상관없습니다');
    // 기대 문구는 소스의 상수를 가져오지 않고 그대로 적어, 상수가 바뀌면 이 테스트가 잡게 합니다.
    const description = '다양한 신화관이 얽히고 우주적 규모로 확대되어 전쟁까지 이어지는 대서사시, 소설 프로젝트 제로.';
    // 동작 줄이기에서는 모든 장의 글이 한 번에 보이므로 숨은 문장 없이 확인할 수 있습니다.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of ['/', '/main']) {
      await page.goto(path);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
      await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description);
      // 보이는 글뿐 아니라 메타 태그까지 담긴 HTML 전체에서 찾습니다.
      expect(await page.content()).not.toContain('SF 전쟁');
    }
    // 마지막으로 연 메인에서 전쟁 아크 설명을 확인합니다.
    await expect(page.getByText('거대한 서사는 전쟁으로 이어집니다.')).toBeVisible();
  });

  test('robots.txt와 sitemap.xml을 내준다', async ({ request, isMobile }) => {
    // 페이지를 띄우지 않는 파일 요청이라 기기와 상관없어 데스크톱 프로젝트에서 한 번만 확인합니다.
    test.skip(isMobile, '파일 응답은 화면 크기와 상관없습니다');
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap: https://zero.ryushin0.co.kr/sitemap.xml');
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('<loc>https://zero.ryushin0.co.kr/main</loc>');
  });

  test('함께 배포한 Storybook은 같은 출처 iframe으로 열린다', async ({ page, isMobile }) => {
    // Storybook이 같은 출처 iframe으로 열리는지는 기기와 상관없어 데스크톱 프로젝트에서 한 번만 확인합니다.
    test.skip(isMobile, 'Storybook은 데스크톱에서만 확인합니다');
    const response = await page.goto('/storybook/index.html');
    expect(response?.headers()['x-frame-options']).toBe('SAMEORIGIN');
    // 미리보기 iframe 안의 스토리가 CSP에 막히지 않고 그려지는지 봅니다.
    const preview = page.frameLocator('#storybook-preview-iframe');
    await expect(preview.locator('#storybook-root')).not.toBeEmpty({ timeout: 30_000 });
  });
});
