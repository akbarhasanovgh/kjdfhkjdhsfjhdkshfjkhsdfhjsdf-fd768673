import { test, expect, Page } from "@playwright/test";

const HARNESS = "/__test/selection-lookup";

/** Selects the Nth word inside the passage and returns its bounding rect. */
async function selectWord(page: Page, wordIndex: number) {
  await page.evaluate((idx) => {
    const p = document.querySelector('[data-testid="passage"]') as HTMLElement;
    if (!p) throw new Error("passage missing");
    const text = p.firstChild as Text;
    const full = text.textContent || "";
    // Find word boundaries
    const re = /[A-Za-z][A-Za-z'-]+/g;
    const matches: Array<{ start: number; end: number }> = [];
    let m: RegExpExecArray | null;
    while ((m = re.exec(full))) matches.push({ start: m.index, end: m.index + m[0].length });
    const target = matches[idx];
    if (!target) throw new Error("word index out of range");
    const range = document.createRange();
    range.setStart(text, target.start);
    range.setEnd(text, target.end);
    const sel = window.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(range);
    // Mirror what the user does — fire mouseup on the container so the
    // component's listener picks it up.
    const container = document.querySelector('[data-testid="reader-container"]') as HTMLElement;
    container.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  }, wordIndex);
}

async function getPopupRect(page: Page) {
  return page.locator('[data-testid="selection-lookup-popup"]').boundingBox();
}

async function getContainerRect(page: Page) {
  return page.locator('[data-testid="reader-container"]').boundingBox();
}

function within(child: { x: number; y: number; width: number; height: number } | null,
                parent: { x: number; y: number; width: number; height: number } | null,
                pad = 1) {
  expect(child).not.toBeNull();
  expect(parent).not.toBeNull();
  expect(child!.x).toBeGreaterThanOrEqual(parent!.x - pad);
  expect(child!.y).toBeGreaterThanOrEqual(parent!.y - pad);
  expect(child!.x + child!.width).toBeLessThanOrEqual(parent!.x + parent!.width + pad);
  expect(child!.y + child!.height).toBeLessThanOrEqual(parent!.y + parent!.height + pad);
}

test.describe("StorySelectionLookup positioning", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(HARNESS);
    await page.waitForSelector('[data-testid="passage"]');
  });

  test("compact pill stays inside container on first selection", async ({ page }) => {
    await selectWord(page, 5);
    await page.waitForSelector("[data-testid="selection-lookup-popup"]");
    const popup = await getPopupRect(page);
    const container = await getContainerRect(page);
    within(popup, container);
  });

  test("expanded card never overflows when triggered near top edge", async ({ page }) => {
    // Word index 0 = first word in the passage (closest to top of container)
    await selectWord(page, 0);
    await page.waitForSelector("[data-testid="selection-lookup-popup"]");
    // Click search icon to expand
    await page.locator('button[aria-label*="qidirish"]').click();
    // Wait for expanded card heading
    await page.waitForSelector("h4");
    // Allow ResizeObserver + reposition to settle
    await page.waitForTimeout(150);

    const popup = await getPopupRect(page);
    const container = await getContainerRect(page);
    within(popup, container, 2);
  });

  test("expanded card stays in container when selecting near bottom", async ({ page }) => {
    // Scroll container so a word near the bottom is visible
    await page.evaluate(() => {
      const c = document.querySelector('[data-testid="reader-container"]') as HTMLElement;
      c.scrollTo({ top: c.scrollHeight, behavior: "instant" as ScrollBehavior });
    });
    await page.waitForTimeout(50);
    await selectWord(page, 30);
    await page.waitForSelector("[data-testid="selection-lookup-popup"]");
    await page.locator('button[aria-label*="qidirish"]').click();
    await page.waitForSelector("h4");
    await page.waitForTimeout(150);

    const popup = await getPopupRect(page);
    const container = await getContainerRect(page);
    within(popup, container, 2);
  });

  test("ResizeObserver re-clamps on viewport resize", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await selectWord(page, 10);
    await page.waitForSelector("[data-testid="selection-lookup-popup"]");

    // Shrink viewport — popup should re-clamp via ResizeObserver
    await page.setViewportSize({ width: 480, height: 800 });
    await page.waitForTimeout(200);

    const popup = await getPopupRect(page);
    const container = await getContainerRect(page);
    within(popup, container, 2);
  });
});
