import { test, expect } from '@playwright/test'

for (const width of [1440, 390]) {
  test(`header follows the hero logo without moving navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    const header = page.locator('.site-header')
    const thapar = page.getByRole('link', {
      name: 'Thapar Institute of Engineering and Technology',
    })
    const elc = page.getByRole('link', { name: 'Experiential Learning Centre — home' })
    await expect(thapar).toBeVisible()
    await expect(elc).toHaveCount(0)
    const originalHeader = await header.boundingBox()
    const originalNav = await page.getByRole('navigation').boundingBox()
    const logo = await page.locator('.hero .logo-stage').boundingBox()
    const crossing = logo!.y + logo!.height - originalHeader!.height

    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), crossing - 6)
    await expect(thapar).toBeVisible()
    await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), crossing + 6)
    await expect(elc).toBeVisible()
    await expect(thapar).toHaveCount(0)
    await expect(page.locator('.header-brand-elc')).toHaveCSS('opacity', '1')
    expect(await header.boundingBox()).toEqual(originalHeader)
    expect(await page.getByRole('navigation').boundingBox()).toEqual(originalNav)
    await elc.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(thapar).toBeVisible()
    await expect(page.locator('.header-brand-elc')).toHaveAttribute('aria-hidden', 'true')
  })
}

test('ELC header branding handles deep links, responsive resizing and portal routes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#about')
  const elc = page.getByRole('link', { name: 'Experiential Learning Centre — home' })
  await expect(elc).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(elc).toBeVisible()
  expect(
    await page.locator('.site-header').evaluate((header) => header.getBoundingClientRect().height),
  ).toBe(128)
  await elc.click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole('link', { name: 'Thapar Institute of Engineering and Technology' }),
  ).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: 'Activities', exact: true }).click()
  await expect(elc).toBeVisible()
  await expect(page.locator('.header-brand-elc img')).toHaveJSProperty('naturalWidth', 1888)
  await elc.click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole('link', { name: 'Thapar Institute of Engineering and Technology' }),
  ).toBeVisible()
})
