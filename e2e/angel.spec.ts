import { test, expect } from '@playwright/test'

test.describe('Angel Builder (/angel)', () => {
  test('renders 3D Angel studio with zero console errors and allows category customization', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/angel?paused=true')

    await expect(page.getByRole('heading', { name: 'angel builder' })).toBeAttached()
    await expect(page.getByTestId('angel-studio-canvas')).toBeVisible()
    await expect(page.locator('canvas')).toBeVisible()

    // Verify no "sonny" text appears on page
    const bodyText = await page.locator('body').innerText()
    expect(bodyText.toLowerCase()).not.toContain('sonny')
    expect(bodyText.toLowerCase()).not.toContain('angel builder')

    // Switch hair & top categories
    await page.getByTestId('tab-hair').click()
    await page.getByTestId('item-hair-short-crop').click()
    await page.getByTestId('tab-tops').click()
    await page.getByTestId('item-tops-oversized-hoodie').click()

    expect(errors).toEqual([])
  })

  test('opens Angel Tuner without pause button or topologies, blurs panel, and switches theme/backdrop', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/#/angel?paused=true&tuner=true')

    await expect(page.getByTestId('angel-scene-hud-pill')).toBeVisible()
    await expect(page.getByTestId('animation-pause-button')).toHaveCount(0)

    const panel = page.getByTestId('angel-customizer-panel')
    const pill = page.getByTestId('angel-scene-hud-pill')
    const panelBox = await panel.boundingBox()
    const pillBox = await pill.boundingBox()
    expect(panelBox).not.toBeNull()
    expect(pillBox).not.toBeNull()
    expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(pillBox!.y + 2)

    await page.getByLabel('Toggle parameter drawer').click()
    await expect(page.getByTestId('angel-studio-tuner-tab')).toBeVisible()
    await expect(panel).toHaveAttribute('data-blurred', 'true')

    await page.getByRole('button', { name: 'Stage enclosure: pedestal' }).click()

    await page.getByRole('button', { name: 'Theme & Power' }).click()
    await expect(page.getByTestId('angel-landscape-gradient-bar')).toBeVisible()
    await page.getByTestId('angel-theme-sunset').click()
    await page.getByRole('button', { name: 'Backdrop mode: pastel sky' }).click()
    await expect(page.getByTestId('angel-page')).toHaveAttribute('data-angel-theme', 'sunset')
    await expect(page.getByTestId('angel-page')).toHaveAttribute('data-angel-backdrop', 'pastel')

    await page.getByLabel('Close tuner').click()
    await expect(panel).not.toHaveAttribute('data-blurred', 'true')

    expect(errors).toEqual([])
  })

  test('supports mobile portrait HUD sidebars, icon-only sound toggle, and collapsible drag handle sheet', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#/angel?paused=true')

    const soundBtn = page.getByTestId('sound-toggle-button')
    await expect(soundBtn).toBeVisible()
    expect((await soundBtn.innerText()).trim()).toBe('')

    const leftRail = page.getByTestId('angel-left-sidebar')
    const rightRail = page.getByTestId('angel-right-sidebar')
    const panel = page.getByTestId('angel-customizer-panel')
    const handle = page.getByTestId('customizer-drag-handle')

    await expect(leftRail).toBeVisible()
    await expect(rightRail).toBeVisible()
    await expect(handle).toBeVisible()

    // Collapse via drag handle click, then re-expand via tapping a category tab
    await handle.click()
    await expect(panel).toHaveAttribute('data-collapsed', 'true')
    await page.getByTestId('tab-hair').click()
    await expect(panel).not.toHaveAttribute('data-collapsed', 'true')

    // Tapping active tab collapses the sheet
    await page.getByTestId('tab-hair').click()
    await expect(panel).toHaveAttribute('data-collapsed', 'true')
  })
})
