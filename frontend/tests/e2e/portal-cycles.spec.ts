import { test, expect } from '@playwright/test'
import { ADMIN, FACULTY, apiAs, data, unique } from './portal-helpers'

// Switching the active cycle affects every other portal test, so this file runs in its own
// Playwright project after all the others have finished (see playwright.config.ts).
test('exactly one cycle is active, and closing it stops new openings', async () => {
  const admin = await apiAs(ADMIN)
  const faculty = await apiAs(FACULTY)
  const name = `Switch cycle ${unique()}`
  const { id } = await data<{ id: string }>(
    await admin.post('/api/admin/cycles', {
      data: { name, startDate: '2099-06-01', endDate: '2099-07-31' },
    }),
  )
  const active = async () =>
    (
      await data<{ cycles: { id: string; isActive: boolean }[] }>(
        await admin.get('/api/admin/cycles'),
      )
    ).cycles
      .filter((cycle) => cycle.isActive)
      .map((cycle) => cycle.id)

  try {
    expect(await active()).toEqual(['cyc_dev'])
    expect((await faculty.post(`/api/admin/cycles/${id}/activate`)).status()).toBe(403)
    expect((await admin.post(`/api/admin/cycles/${id}/activate`)).ok()).toBe(true)
    expect(await active()).toEqual([id])

    expect((await admin.post(`/api/admin/cycles/${id}/deactivate`)).ok()).toBe(true)
    expect(await active()).toEqual([])
    const blocked = await faculty.post('/api/faculty/projects', {
      data: { title: 'Opening without a cycle', seatsTotal: 2 },
    })
    expect(blocked.status()).toBe(409)
    expect((await admin.post('/api/admin/cycles/cyc_missing/activate')).status()).toBe(404)
  } finally {
    // Leave the seeded cycle active for any later run against the same database.
    expect((await admin.post('/api/admin/cycles/cyc_dev/activate')).ok()).toBe(true)
  }
  expect(await active()).toEqual(['cyc_dev'])
})
