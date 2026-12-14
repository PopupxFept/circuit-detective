import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { fresh, key, newSave } from '../src/game/session'

test('Playtest does not replace normal progress and exports only measurements of time', async ({
  page: p,
}, info) => {
  const click = (name: string) => p.getByRole('button', { name, exact: true }).click()
  await p.goto('./')
  await click('Circuit B')
  const saved = await p.evaluate((k) => localStorage.getItem(k), key)
  await click('Settings')
  await click('Start timed playtest')
  const choice = p.getByRole('button', { name: 'Circuit A', exact: true })
  if (info.project.name === 'mobile') await choice.tap()
  else await choice.press('Space')
  await click('Measure current')
  await click('Pause & report')
  await expect(p.getByRole('dialog')).toContainText('First measurement in Case 00')
  await expect(p.getByRole('dialog')).not.toContainText('pending')
  const pending = p.waitForEvent('download')
  await click('Download CSV')
  const path = await (await pending).path()
  const csv = await readFile(path, 'utf8')
  expect(csv.split('\r\n')).toHaveLength(8)
  expect(csv.split('\r\n')[1]).toMatch(/^0,[0-9.]+,0,[0-9.]+$/)
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toEqual(saved)
  await click('Exit and restore my progress')
  await expect(p.getByRole('button', { name: 'Circuit B', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(p.locator('.readout').first()).not.toContainText('25 mA')
})

test('An ambiguous quick measurement does not open the hidden box', async ({ page: p }) => {
  // Seed 0 draws a quick reading of 9.6 mA from a 100-ohm resistor at 1 V.
  const session = fresh(4, 0)
  const save = { ...newSave(), id: 4, sessions: { 4: session } }
  await p.addInitScript(({ k, data }) => localStorage.setItem(k, JSON.stringify(data)), {
    k: key,
    data: save,
  })
  await p.goto('./')
  const click = (name: string) => p.getByRole('button', { name, exact: true }).click()
  await click('100 Ω')
  await click('Plan measurement')
  await click('Measure · 1 cr')
  await expect(p.locator('.readout')).toContainText('9.6 mA')
  await click('100 Ω')
  await click('105 Ω')
  await click('Check against #1')
  await expect(p.locator('.finding')).toContainText('Both loads fit')
  await expect(p.locator('.sealed')).toHaveCount(1)
  await expect(p.locator('.opened')).toHaveCount(0)
})
test('Damaged or disabled storage still allows an investigation', async ({ page: p }) => {
  await p.addInitScript(({ k, save }) => localStorage.setItem(k, JSON.stringify(save)), {
    k: key,
    save: {
      ...newSave(),
      id: 5,
      sessions: { 5: { ...fresh(5), step: 3, rows: [{ probe: 'R2', value: 4, v: 5 }], cite: 0 } },
    },
  })
  await p.goto('./')
  await expect(p.locator('h1')).toHaveText('The Mystery')
  await p.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled in test')
      },
    }),
  )
  await p.reload()
  await expect(p.getByRole('alert')).toContainText('temporary')
  await p.getByRole('button', { name: 'Circuit A', exact: true }).click()
  await p.getByRole('button', { name: 'Measure current' }).click()
  await expect(p.locator('.readout').first()).toContainText('25 mA')
})
