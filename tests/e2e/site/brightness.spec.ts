import { expect, test, type Page } from '@playwright/test'

test.use({ locale: 'sv-SE' })

const open = (page: Page, step: string) => page.goto(`./step/${step}/?lang=sv`)
const controls = (page: Page) => page.locator('[data-demo-controls]')

test('each surround changes the background and leaves every photographic pixel untouched', async ({ page }) => {
  await open(page, 'surround')
  const photo = page.locator('[data-photo-surround] canvas')
  await expect(photo).toHaveJSProperty('width', 1600)
  const pixels = () => photo.evaluate((element) => (element as HTMLCanvasElement).toDataURL())
  const original = await pixels()
  for (const [id, shade] of [['black', 'rgb(0, 0, 0)'], ['white', 'rgb(255, 255, 255)'], ['grey', 'rgb(119, 119, 119)']]) {
    const choice = controls(page).locator(`[data-option="${id}"]`)
    await choice.click()
    await expect(choice).toHaveAttribute('aria-checked', 'true')
    await expect(page.locator('[data-photo-surround]')).toHaveCSS('background-color', shade!)
    expect(await pixels()).toBe(original)
  }
})

test('the three switches independently raise screen white, scale the print, and raise print black', async ({ page }) => {
  await open(page, 'why-dark')
  const screen = page.locator('[data-range="screen"]')
  const print = page.locator('[data-range="print"]')
  const ends = (bar: typeof screen) => bar.evaluate((node: HTMLElement) => {
    const lower = parseFloat(node.style.bottom)
    const upper = lower + parseFloat(node.style.height)
    return [lower, Math.round(upper * 1e6) / 1e6]
  })
  const toggle = (name: string) => controls(page).getByRole('switch', { name })
  expect(await ends(screen)).toEqual([1, 60])
  expect(await ends(print)).toEqual([1, 60])
  await toggle('Ljusare skärm').click()
  expect(await ends(screen)).toEqual([1, 90])
  expect(await ends(print)).toEqual([1, 60])
  await toggle('Svagare rumsljus').click()
  expect(await ends(print)).toEqual([0.5, 30])
  await toggle('Matt papper').click()
  expect(await ends(screen)).toEqual([1, 90])
  expect(await ends(print)).toEqual([1.5, 30])
  for (const [label, target] of [
    ['Gör papperstestet', 'paper-test'],
    ['Se vad ljuset gör', 'room-light'],
    ['Jämför kontrastomfång', 'contrast-range'],
  ]) {
    await expect(controls(page).getByRole('link', { name: label! })).toHaveAttribute('href', new RegExp(`/step/${target}/\\?lang=sv$`))
  }
})
