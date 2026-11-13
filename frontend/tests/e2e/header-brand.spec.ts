import { test, expect } from '@playwright/test'

for (const width of [320, 390, 768, 1440]) {
  test(`floating dock stays accessible and stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const header = page.locator('.site-header')
    const original = await header.boundingBox()
    expect(original!.y).toBeGreaterThan(0)
    expect(original!.x).toBeGreaterThan(0)
    expect(original!.x + original!.width).toBeLessThan(width)
    await page.evaluate(() => scrollTo({ top: 1100, behavior: 'instant' }))
    expect(await header.boundingBox()).toEqual(original)
    const home = page.getByRole('link', { name: 'Experiential Learning Centre — home' })
    await expect(home).toBeVisible()
    await home.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    const nav = page.getByRole('navigation', { name: 'Main navigation' })
    await nav.getByRole('link', { name: 'Activities', exact: true }).click()
    await expect(page).toHaveURL(/\/activities$/)
    const title = page.getByRole('heading', {
      name: '26 activities across semesters 1 to 5',
      exact: true,
    })
    await expect(title).toBeVisible()
    await expect
      .poll(async () => (await title.boundingBox())?.y ?? -1)
      .toBeGreaterThan(original!.y + original!.height)
    await home.click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Build it before')
  })
}

test('dock deep links leave the destination heading visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#about')
  await expect(page.getByRole('heading', { name: 'About the centre' })).toBeInViewport()
  const heading = await page.getByRole('heading', { name: 'About the centre' }).boundingBox()
  const dock = await page.locator('.site-header').boundingBox()
  expect(heading!.y).toBeGreaterThan(dock!.y + dock!.height)
})

const letters = ['E', 'L', 'C']

type SpinObservation = {
  order: string[]
  overlap: boolean
  stationary: boolean
  finished: boolean
  samples: Record<string, number>
}

test('dock blocks flip sequentially on hover and keyboard activation', async ({ page }) => {
  await page.goto('/')
  const mark = page.getByRole('link', { name: 'Experiential Learning Centre — home' })
  // Observe every rendered frame so short spins cannot fall between test polls.
  await page.evaluate(() => {
    const observation: SpinObservation = {
      order: [],
      overlap: false,
      stationary: true,
      finished: false,
      samples: { E: 0, L: 0, C: 0 },
    }
    ;(window as Window & { spinObservation: SpinObservation }).spinObservation = observation
    const panels = Array.from(document.querySelectorAll('.spin-letter'))
    const stationary = Array.from(document.querySelectorAll('.logo-object, .logo-caption'))
    const initial = stationary.map((el) => getComputedStyle(el).transform)
    function observe() {
      const active = panels
        .filter((el) => {
          const matrix = new DOMMatrixReadOnly(getComputedStyle(el).transform)
          return Math.abs(matrix.m23) + Math.abs(matrix.m33 - 1) > 0.02
        })
        .map((el) => el.getAttribute('data-letter')!)
      if (active.length > 1) observation.overlap = true
      for (const letter of active) {
        observation.samples[letter] += 1
        if (observation.order.at(-1) !== letter) observation.order.push(letter)
      }
      if (stationary.some((el, index) => getComputedStyle(el).transform !== initial[index]))
        observation.stationary = false
      if (observation.order.length >= 3 && active.length === 0) {
        observation.finished = true
        return
      }
      requestAnimationFrame(observe)
    }
    requestAnimationFrame(observe)
  })
  await mark.hover()
  // Repeated activation while playing must not overlap or restart the sequence.
  await mark.click()
  const observations = () =>
    page.evaluate(() => (window as Window & { spinObservation: SpinObservation }).spinObservation)
  await expect.poll(async () => (await observations()).finished).toBe(true)
  const result = await observations()
  expect(result.order).toEqual(letters)
  expect(result.overlap).toBe(false)
  expect(result.stationary).toBe(true)
  for (const letter of letters) expect(result.samples[letter]).toBeGreaterThan(2)
  await page.waitForTimeout(150)
  await page.mouse.move(4, 100)
  await mark.focus()
  await page.keyboard.press('Enter')
  const rotation = (letter: string) =>
    page
      .locator(`[data-letter="${letter}"]`)
      .evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23))
  await expect.poll(() => rotation('E'), { intervals: [20, 30, 50] }).toBeGreaterThan(0.1)
  expect(await rotation('L')).toBeLessThan(0.001)
  expect(await rotation('C')).toBeLessThan(0.001)
})

test('reduced motion disables spins and cancels an active sequence', async ({ page }) => {
  const transforms = () =>
    page
      .locator('.spin-letter')
      .evaluateAll((blocks) =>
        blocks.map((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23)),
      )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const mark = page.getByRole('link', { name: 'Experiential Learning Centre — home' })
  await mark.hover()
  await mark.click()
  await page.waitForTimeout(150)
  expect(await transforms()).toEqual([0, 0, 0])
  expect(await page.locator('html').evaluate((el) => getComputedStyle(el).scrollBehavior)).toBe(
    'auto',
  )
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.waitForTimeout(100)
  await mark.click()
  await expect.poll(async () => (await transforms())[0]).toBeGreaterThan(0.1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(transforms).toEqual([0, 0, 0])
  await page.waitForTimeout(1100)
  expect(await transforms()).toEqual([0, 0, 0])
})

test('dock items gain depth on hover while page navigation leaves the dock anchored', async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const dock = page.locator('.site-header')
  const originalDock = await dock.boundingBox()
  const activities = page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Activities', exact: true })
  await activities.hover()
  await expect
    .poll(() =>
      activities.evaluate(
        (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).m42,
      ),
    )
    .toBeLessThan(-3)
  await expect
    .poll(() =>
      activities.evaluate(
        (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a,
      ),
    )
    .toBeGreaterThan(1.04)
  expect(await dock.boundingBox()).toEqual(originalDock)
  await page.screenshot({ path: testInfo.outputPath('dock-hover.png') })
  await activities.click()
  await expect(
    page.getByRole('heading', { name: '26 activities across semesters 1 to 5', exact: true }),
  ).toBeVisible()
  expect(await dock.boundingBox()).toEqual(originalDock)
  await page.mouse.move(20, 140)
  await activities.evaluate((element: HTMLElement) => element.blur())
  await expect
    .poll(() =>
      activities.evaluate(
        (element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a,
      ),
    )
    .toBe(1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await activities.hover()
  await expect(activities).toHaveCSS('transform', 'none')
})
