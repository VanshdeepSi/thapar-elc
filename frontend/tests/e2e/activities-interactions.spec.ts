import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('department menu, semester filters and previews preserve the browsing context', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/activities')
  await expect(page.locator('.activity-spec-row')).toHaveCount(26)
  await expect(page.locator('.semester-split-section')).toHaveCount(5)
  await page.getByLabel('Search activities').fill('robot')
  const department = page.getByRole('button', { name: /^Department: / })
  await department.click()
  const menu = page.getByRole('menu', { name: 'Filter by department' })
  await menu.getByRole('menuitemradio', { name: 'Computer Science', exact: true }).click()
  await expect(menu).toHaveCount(0)
  await expect(department).toHaveAccessibleName('Department: Computer Science')
  await page.getByLabel('Filter by semester', { exact: true }).selectOption('2')
  await page.reload()
  await expect(page.getByRole('status')).toHaveText('1 activity shown')
  await expect(department).toHaveAccessibleName('Department: Computer Science')
  await department.click()
  await expect(
    menu.getByRole('menuitemradio', { name: 'Computer Science', exact: true }),
  ).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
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
  await preview.getByRole('link', { name: 'Open full activity blueprint →', exact: true }).click()
  await expect(page).toHaveURL(/\/activities\/robotic-arm-arduino\?/)
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).toBe('')
  await page.getByRole('link', { name: 'All activities', exact: true }).click()
  await expect(page.getByLabel('Search activities')).toHaveValue('robot')
  await expect(department).toHaveAccessibleName('Department: Computer Science')
  await expect(page.getByLabel('Filter by semester', { exact: true })).toHaveValue('2')
  await page.getByRole('button', { name: 'Clear all', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('26 activities shown')
})

test('directory groups all activities, searches faculty and fits small screens', async ({
  page,
}, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/activities')
  await page
    .getByRole('group', { name: 'Display mode' })
    .getByRole('button', { name: 'Department', exact: true })
    .click()
  const groups = page.locator('.activity-department')
  await expect(groups).toHaveCount(4)
  expect(await groups.locator('.department-heading > span').allTextContents()).toEqual([
    '12 activities',
    '5 activities',
    '5 activities',
    '4 activities',
  ])
  for (const group of await groups.all()) {
    const semesters = (await group.locator('.activity-spec-sem-tag').allTextContents()).map(
      (label) => Number(label.match(/[1-5]/)![0]),
    )
    expect(semesters).toEqual([...semesters].sort())
  }
  await page.getByLabel('Search activities').fill('Samya semester 3')
  await expect(page.getByRole('status')).toHaveText('1 activity shown')
  await expect(page.locator('.activity-spec-row')).toContainText('Dr. Samya Muhuri')
  await page.getByLabel('Search activities').fill('semester 2')
  await expect(page.locator('.activity-spec-row')).toHaveCount(5)
  for (const label of await page.locator('.activity-spec-sem-tag').allTextContents())
    expect(label).toContain('2')
  await page.getByRole('button', { name: 'Clear all', exact: true }).click()
  for (const width of [280, 320, 390, 768, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.locator('.activity-spec-row')).toHaveCount(26)
    if (width === 390 || width === 1440) {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: testInfo.outputPath(`activities-${width}.png`) })
    }
  }
  expect(errors).toEqual([])
})
