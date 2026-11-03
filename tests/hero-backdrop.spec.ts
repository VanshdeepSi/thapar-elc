import { test, expect } from '@playwright/test'

test('hero background moves quietly, pauses offscreen and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const backdrop = page.locator('.hero-backdrop')
  const dots = page.locator('.hero-dot-grid')
  await expect(backdrop).toHaveAttribute('aria-hidden', 'true')
  await expect(dots).toHaveCSS('pointer-events', 'none')
  await expect(dots).toHaveCSS('animation-play-state', 'running')
  const firstFrame = await dots.evaluate((element) => getComputedStyle(element).transform)
  await expect
    .poll(() => dots.evaluate((element) => getComputedStyle(element).transform))
    .not.toBe(firstFrame)
  await page.evaluate(() => scrollTo({ top: innerHeight + 200, behavior: 'instant' }))
  await expect(dots).toHaveCSS('animation-play-state', 'paused')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect(backdrop).toHaveAttribute('data-animate', 'false')
  await expect(dots).toHaveCSS('animation-name', 'none')
  await expect(dots).toHaveCSS('transform', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(dots).toHaveCSS('animation-play-state', 'running')
})
