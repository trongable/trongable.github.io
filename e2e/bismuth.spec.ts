import { test, expect } from '@playwright/test'

test.describe('Bismuth Crystal Lab (/bismuth)', () => {
  test('navigates from home badge, grows unique crystals, rotates 3D view, and renders cleanly on mobile with zero errors', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    // 1. Verify home screen-reader/menu badge reaches /#/bismuth via keyboard activation
    await page.goto('/#/?expanded=true&paused=true')
    const bismuthNavBtn = page.getByRole('button', { name: 'bismuth' })
    await expect(bismuthNavBtn).toBeAttached()
    await bismuthNavBtn.focus()
    await page.keyboard.press('Enter')

    await expect(page.getByTestId('bismuth-page')).toBeVisible()
    await expect(page.getByTestId('bismuth-scene-container')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Return home' })).toBeVisible()

    // 2. Verify WebGL canvas mounts with real bounding box
    const canvas = page.locator('canvas')
    await expect(canvas).toBeVisible()
    await expect(async () => {
      const box = await canvas.boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThan(200)
      expect(box!.height).toBeGreaterThan(200)
    }).toPass({ timeout: 5000 })

    // 3. Deterministic paused & oriented state + HUD controls
    await page.goto('/#/bismuth?paused=true&seed=4217&yaw=25&pitch=18')
    await expect(page.getByTestId('bismuth-seed-readout')).toContainText('#4217')
    await expect(page.getByTestId('bismuth-stage-label')).toContainText('solid')

    await page.getByTestId('bismuth-vars-toggle').click()
    await expect(page.getByTestId('bismuth-vars-drawer')).toBeVisible()

    // Generate a fresh crystal seed
    await page.getByTestId('bismuth-new-piece-button').click()
    const updatedSeed = await page.getByTestId('bismuth-seed-readout').textContent()
    expect(updatedSeed).not.toContain('#4217')

    // 4. Orbit/rotate crystal in front of the camera
    const box = await canvas.boundingBox()
    expect(box).not.toBeNull()
    const cx = box!.x + box!.width * 0.5
    const cy = box!.y + box!.height * 0.5
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx + 120, cy - 40, { steps: 6 })
    await page.mouse.up()

    // 5. Mobile portrait viewport layout check
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(canvas).toBeVisible()
    await expect(page.getByTestId('bismuth-hud-dock')).toBeVisible()

    expect(errors).toEqual([])
  })
})
