import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('scene pauses, launches, resets, suspends offscreen and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const scene = page.locator('.engineering-scene')
  const drawing = () =>
    scene.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())
  await expect(scene).toHaveAttribute('data-running', 'true')
  const start = await drawing()
  await expect.poll(async () => (await drawing()) !== start).toBe(true)
  await page.getByRole('button', { name: 'Pause animation' }).click()
  await expect(scene).toHaveAttribute('data-running', 'false')
  const paused = await drawing()
  await page.waitForTimeout(150)
  expect((await drawing()) === paused).toBe(true)
  await expect(page.getByRole('button', { name: 'Launch rocket' })).toBeDisabled()
  await page.getByRole('button', { name: 'Play animation' }).click()
  await page.getByRole('button', { name: 'Launch rocket' }).focus()
  await page.keyboard.press('Enter')
  await expect(scene.getByRole('status')).toHaveText('Rocket launched.')
  await expect(page.getByRole('button', { name: 'Rocket in flight' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Respawn rocket' })).toBeEnabled({ timeout: 12000 })
  await page.getByRole('button', { name: 'Respawn rocket' }).focus()
  await page.keyboard.press('Enter')
  await expect(scene.getByRole('status')).toHaveText('Rocket respawned onto launch pad.')
  await page.evaluate(() => scrollTo({ top: innerHeight + 200, behavior: 'instant' }))
  await expect(scene).toHaveAttribute('data-running', 'false')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await expect(scene).toHaveAttribute('data-running', 'true')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(scene).toHaveAttribute('data-running', 'false')
  await expect(page.getByRole('button', { name: 'Motion reduced' })).toBeDisabled()
  const reduced = await drawing()
  await page.waitForTimeout(150)
  expect((await drawing()) === reduced).toBe(true)
})

for (const width of [390, 1440]) {
  test(`THAR-EV supports hover, keyboard and project navigation at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: width < 600 ? 844 : 1000 })
    await page.goto('/')
    const trigger = page.getByRole('button', { name: 'Explore THAR-EV' })
    const preview = page.getByRole('region', { name: 'A Thar. Re-engineered.' })
    const movingCar = await trigger.boundingBox()
    await page.mouse.move(movingCar!.x + movingCar!.width / 2, movingCar!.y + movingCar!.height / 2)
    await expect(preview).toBeVisible()
    await expect(page.locator('.engineering-scene')).toHaveAttribute('data-running', 'false')
    const box = await preview.boundingBox()
    expect(box!.x).toBeGreaterThanOrEqual(10)
    expect(box!.x + box!.width).toBeLessThanOrEqual(width - 10)
    expect(box!.y).toBeGreaterThan(90)
    await page.screenshot({ path: testInfo.outputPath(`thar-${width}.png`) })
    await page.mouse.move(width - 10, 110)
    await expect(preview).toHaveCount(0)
    await trigger.focus()
    await expect(preview).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(preview).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')
    await preview.getByRole('button', { name: 'Close THAR-EV preview' }).click()
    await expect(preview).toHaveCount(0)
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
        targets: item.nodes.map((node) => node.target),
      })),
    ).toEqual([])
    await preview.getByRole('button', { name: 'Close THAR-EV preview' }).tap()
    await expect(preview).toHaveCount(0)
  })
})

test('hero controls remain clear of the dock and text across screen sizes', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [320, 844],
    [390, 844],
    [1440, 1000],
    [1920, 1080],
    [2560, 1440],
    [3840, 2060],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('button', { name: 'Launch rocket' })).toBeInViewport()
    const intro = await page.locator('.engineering-intro').boundingBox()
    const car = await page.getByRole('button', { name: 'Explore THAR-EV' }).boundingBox()
    const dock = await page.locator('.site-header').boundingBox()
    expect(intro!.y).toBeGreaterThan(dock!.y + dock!.height)
    expect(car!.y).toBeGreaterThan(intro!.y + intro!.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width === 390 || width === 1440)
      await page.screenshot({ path: testInfo.outputPath(`hero-${width}.png`) })
  }
})
