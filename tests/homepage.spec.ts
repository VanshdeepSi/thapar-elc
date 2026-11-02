import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('ELC letters spin individually in E, L, C order, and motion can be paused', async ({
  page,
}) => {
  await page.goto('/')
  const mark = page.getByRole('button', { name: /Spin the ELC letters/ })
  const letters = page.locator('.spin-letter')
  const word = page.locator('.logo-object')
  await expect(mark).toBeVisible()
  await page.mouse.move(5, 100)
  const wordTransform = await word.evaluate((el) => getComputedStyle(el).transform)
  const isSpinning = async () =>
    letters.evaluateAll((items) =>
      items
        .filter((item) => item.getAttribute('data-spinning') === 'true')
        .map((item) => item.getAttribute('data-letter'))
        .join(''),
    )
  const rotation = (letter: string) =>
    page
      .locator('[data-letter="' + letter + '"]')
      .evaluate((el) => Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).m23))
  await mark.hover()
  for (const letter of ['E', 'L', 'C']) {
    await expect.poll(isSpinning).toBe(letter)
    await expect.poll(() => rotation(letter)).toBeGreaterThan(0.1)
    for (const other of ['E', 'L', 'C'].filter((other) => other !== letter))
      expect(await rotation(other)).toBeLessThan(0.001)
    expect(await word.evaluate((el) => getComputedStyle(el).transform)).toBe(wordTransform)
  }
  await expect.poll(isSpinning).toBe('')
  await page.mouse.move(5, 100)
  await mark.focus()
  await page.keyboard.press('Enter')
  await expect.poll(isSpinning).toBe('E')
  await page.getByRole('button', { name: 'Turn animations off' }).click()
  await expect(page.getByRole('button', { name: 'Turn animations on' })).toBeVisible()
  await expect.poll(isSpinning).toBe('')
  await mark.hover()
  await page.waitForTimeout(350)
  for (const letter of ['E', 'L', 'C']) expect(await rotation(letter)).toBeLessThan(0.001)
})

test('project details open and Escape returns focus to the project', async ({ page }) => {
  await page.goto('/')
  const project = page.getByRole('button', { name: 'Explore THAR–EV' })
  await project.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'THAR–EV', exact: true })).toBeVisible()
  await expect(page.getByText('WHAT CAME TO LIFE')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(project).toBeFocused()
  await page.getByRole('button', { name: 'Explore JEE–1 VENTILATOR' }).click()
  await expect(page.getByRole('heading', { name: 'JEE–1 VENTILATOR', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Back to exploring' }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()
})

test('semester tabs support keyboard navigation and reveal real activity details', async ({
  page,
}) => {
  await page.goto('/')
  const secondSemester = page.getByRole('tab', { name: 'SEMESTER 02' })
  await secondSemester.click()
  await expect(secondSemester).toHaveAttribute('aria-selected', 'true')
  const robotics = page.getByRole('button', { name: /Robotic arm \/ Arduino programming/ })
  await robotics.click()
  await expect(robotics).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByText('Design, build, program, and test a robotic arm')).toBeVisible()
  await secondSemester.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'SEMESTER 03' })).toBeFocused()
  await expect(page.getByText('Connect. Analyse. Improve.')).toBeVisible()
  await page.keyboard.press('End')
  await expect(page.getByText('Bring it all together.')).toBeVisible()
})

test('mobile navigation works and the page fits narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open navigation menu' }).click()
  const menu = page.getByRole('dialog', { name: 'Navigation' })
  await expect(menu).toBeVisible()
  await menu.getByRole('link', { name: /Our projects/ }).click()
  await expect(menu).not.toBeVisible()
  await expect(page).toHaveURL(/#projects$/)
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('reduced-motion preference starts with decorative animations disabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Turn animations on' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'off')
  await page.getByRole('button', { name: /Spin the ELC letters/ }).hover()
  await page.waitForTimeout(300)
  expect(
    await page
      .locator('.spin-letter')
      .evaluateAll((letters) =>
        letters.every(
          (letter) =>
            letter.getAttribute('data-spinning') === 'false' &&
            Math.abs(new DOMMatrixReadOnly(getComputedStyle(letter).transform).m23) < 0.001,
        ),
      ),
  ).toBe(true)
})

test('homepage passes automated WCAG accessibility checks and loads all images', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  // Bring every lazy image and reveal into view before checking the whole page.
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y <= height; y += 600) {
    await page.evaluate((y) => scrollTo(0, y), y)
    await page.waitForTimeout(100)
  }
  await page.waitForTimeout(900)
  const images = await page
    .locator('main img')
    .evaluateAll((images) =>
      images.every(
        (image) =>
          (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0,
      ),
    )
  expect(images).toBe(true)
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(
    accessibility.violations.map((violation) => ({
      id: violation.id,
      nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
    })),
  ).toEqual([])
})
