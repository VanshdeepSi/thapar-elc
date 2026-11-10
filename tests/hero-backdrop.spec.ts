import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('engineering scene supports pause, launch, offscreen suspension and reduced motion', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const scene = page.locator('.engineering-scene')
  const drawing = () =>
    scene.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await expect(scene).toHaveAttribute('data-running', 'true')
  const start = await drawing()
  await expect.poll(drawing).not.toBe(start)
  await page.getByRole('button', { name: 'Pause animation' }).click()
  await expect(scene).toHaveAttribute('data-running', 'false')
  const paused = await drawing()
  await page.waitForTimeout(150)
  expect(await drawing()).toBe(paused)
  await expect(page.getByRole('button', { name: 'Launch rocket' })).toBeDisabled()
  await page.getByRole('button', { name: 'Play animation' }).click()
  await page.getByRole('button', { name: 'Launch rocket' }).focus()
  await page.keyboard.press('Enter')
  await expect(scene.getByRole('status')).toHaveText('Rocket launched.')
  await expect(page.getByRole('button', { name: 'In flight' })).toBeDisabled()
  await page.waitForTimeout(1200)
  await page.screenshot({ path: testInfo.outputPath('rocket-liftoff.png') })
  await expect(scene.getByRole('status')).toHaveText('Flight complete. Ready for another launch.', {
    timeout: 8000,
  })
  await page.evaluate(() => scrollTo({ top: innerHeight + 200, behavior: 'instant' }))
  await expect(scene).toHaveAttribute('data-running', 'false')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect(scene).toHaveAttribute('data-running', 'true')
  await page.getByRole('button', { name: 'Launch rocket' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(scene).toHaveAttribute('data-running', 'false')
  await expect(page.getByRole('button', { name: 'Motion reduced' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Launch rocket' })).toBeDisabled()
  const reduced = await drawing()
  await page.waitForTimeout(150)
  expect(await drawing()).toBe(reduced)
})

for (const width of [390, 1440]) {
  test(`hero controls and scene fit without overlap at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const intro = await page.locator('.engineering-intro').boundingBox()
    const car = await page.getByRole('button', { name: 'Explore THAR-EV' }).boundingBox()
    const dock = await page.locator('.site-header').boundingBox()
    expect(intro!.y).toBeGreaterThan(dock!.y + dock!.height)
    expect(car!.y).toBeGreaterThan(intro!.y + intro!.height)
    await expect(
      page.getByRole('link', { name: 'Explore activities', exact: true }),
    ).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Launch rocket' })).toBeInViewport()
    await page.screenshot({ path: testInfo.outputPath(`hero-${width}.png`) })
  })
}

for (const width of [390, 1440]) {
  test(`THAR-EV preview supports hover, keyboard and project navigation at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 })
    await page.goto('/')
    const trigger = page.getByRole('button', { name: 'Explore THAR-EV' })
    const preview = page.getByRole('region', { name: 'A Thar. Re-engineered.' })
    await expect(trigger).toBeVisible()
    const movingCar = await trigger.boundingBox()
    await page.mouse.move(movingCar!.x + movingCar!.width / 2, movingCar!.y + movingCar!.height / 2)
    await expect(preview).toBeVisible()
    await expect(page.locator('.engineering-scene')).toHaveAttribute('data-running', 'false')
    const hoverCard = await preview.boundingBox()
    await page.mouse.move(hoverCard!.x + hoverCard!.width / 2, hoverCard!.y + hoverCard!.height / 2)
    await expect(preview).toBeVisible()
    const box = await preview.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(10)
    expect(box!.x + box!.width).toBeLessThanOrEqual(width - 10)
    expect(box!.y).toBeGreaterThan(90)
    await expect(preview).toHaveCSS('opacity', '1')
    await page.screenshot({ path: testInfo.outputPath(`thar-preview-${width}.png`) })
    await page.mouse.move(width - 10, 110)
    await expect(preview).toHaveCount(0)
    await trigger.focus()
    await expect(preview).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(preview).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(preview).toBeVisible()
    await preview.getByRole('button', { name: 'Close THAR-EV preview' }).click()
    await expect(preview).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    await preview.getByRole('link', { name: 'Explore the project' }).click()
    await expect(page).toHaveURL(/#project-thar-ev$/)
    await expect(page.locator('#project-thar-ev')).toBeInViewport()
  })
}

test.describe('touch interaction', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('THAR-EV opens on tap with reduced motion and remains accessible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.getByRole('button', { name: 'Explore THAR-EV' }).tap()
    const preview = page.getByRole('region', { name: 'A Thar. Re-engineered.' })
    await expect(preview).toBeVisible()
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect(
      result.violations.map((item) => ({
        id: item.id,
        nodes: item.nodes.map((node) => node.target),
      })),
    ).toEqual([])
    await preview.getByRole('button', { name: 'Close THAR-EV preview' }).tap()
    await expect(preview).toHaveCount(0)
  })
})

for (const [width, height] of [
  [1920, 1080],
  [2560, 1440],
  [3840, 2060],
]) {
  test(`large hero stays proportionate at ${width} by ${height}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const intro = await page.locator('.engineering-intro').boundingBox()
    const dock = await page.locator('.site-header').boundingBox()
    const car = await page.getByRole('button', { name: 'Explore THAR-EV' }).boundingBox()
    const hero = await page.locator('.engineering-hero').boundingBox()
    expect(intro!.x / width).toBeLessThan(0.06)
    expect(dock!.width / width).toBeGreaterThan(0.6)
    expect(car!.width / width).toBeGreaterThan(0.18)
    expect(car!.y - (intro!.y + intro!.height)).toBeLessThan(height * 0.25)
    expect(car!.y).toBeGreaterThan(intro!.y + intro!.height)
    expect(Math.abs(hero!.height - height)).toBeLessThan(2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath(`hero-large-${width}.png`) })
    await page.getByRole('button', { name: 'Explore THAR-EV' }).focus()
    await expect(page.getByRole('region', { name: 'A Thar. Re-engineered.' })).toBeVisible()
    const preview = await page.getByRole('region', { name: 'A Thar. Re-engineered.' }).boundingBox()
    expect(preview!.y).toBeGreaterThan(dock!.y + dock!.height)
    await page.screenshot({ path: testInfo.outputPath(`hero-large-preview-${width}.png`) })
    await page.keyboard.press('Escape')
  })
}
