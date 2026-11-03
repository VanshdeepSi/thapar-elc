import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('topic filters, display modes and quick previews preserve the browsing context', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/activities')
  await page.getByRole('button', { name: 'Robotics', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Robotics', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByLabel('Search activities')).toHaveValue('robot')
  await page.getByLabel('Department', { exact: true }).selectOption('Computer Science')
  await page.getByLabel('Semester', { exact: true }).selectOption('2')
  await page.getByRole('button', { name: 'List view', exact: true }).click()
  await expect(page.locator('.activity-catalogue')).toHaveAttribute('data-view', 'list')
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('1 activity found')
  await expect(page.getByRole('button', { name: 'List view', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  const opener = page.getByRole('button', {
    name: 'Preview Robotic arm and Arduino programming',
    exact: true,
  })
  await opener.focus()
  await page.keyboard.press('Enter')
  const preview = page.getByRole('dialog')
  await expect(
    preview.getByRole('heading', { name: 'Robotic arm and Arduino programming', exact: true }),
  ).toBeVisible()
  await expect(preview.getByRole('img')).toHaveAttribute('src', '/images/elc-arm-team.webp')
  await page.setViewportSize({ width: 390, height: 844 })
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  expect(accessibility.violations.map((item) => item.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(opener).toBeFocused()
  await opener.click()
  await preview.getByRole('link', { name: 'Open full activity', exact: true }).click()
  await expect(page).toHaveURL(/\/activities\/robotic-arm-arduino\?/)
  expect(new URL(page.url()).searchParams.get('view')).toBe('list')
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('')
  await page.getByRole('link', { name: 'All activities', exact: true }).click()
  await expect(page.getByLabel('Search activities')).toHaveValue('robot')
  await expect(page.locator('.activity-catalogue')).toHaveAttribute('data-view', 'list')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(page.getByRole('status')).toHaveText('26 activities to explore')
  await expect(page.locator('.activity-catalogue')).toHaveAttribute('data-view', 'list')
})

test('activity photos load, both views fit the screen and reduced motion disables image zoom', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/activities')
  for (let count = 0; count < 3; count++)
    await page.getByRole('button', { name: 'Show more activities', exact: true }).click()
  await expect(page.locator('.activity-entry')).toHaveCount(26)
  await page.evaluate(async () => {
    for (const image of Array.from(document.images)) {
      image.loading = 'eager'
      await image.decode()
    }
  })
  for (const view of ['Card view', 'List view']) {
    await page.getByRole('button', { name: view, exact: true }).click()
    await expect(page.locator('.activity-entry')).toHaveCount(26)
    for (const width of [280, 320, 390, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  }
  await page.getByRole('button', { name: 'Card view', exact: true }).click()
  const cover = page.locator('.activity-cover-photo').first()
  await cover.hover()
  expect(await cover.locator('img').evaluate((image) => getComputedStyle(image).transform)).toBe(
    'none',
  )
  await expect(page.locator('svg')).toHaveCount(0)
  expect(errors).toEqual([])
})
