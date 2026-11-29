import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TunerAboutTab } from '../TunerAboutTab'
import { DEFAULT_ABOUT_PARAMS } from '@/features/about/data/aboutTunerConfig'

describe('TunerAboutTab', () => {
  it('invokes callbacks for every gravitational swell, marble wrap, physics control, and action button', () => {
    const onAboutParamChange = vi.fn()
    const onResetAboutParams = vi.fn()
    const onRedropMarbles = vi.fn()

    render(
      <TunerAboutTab
        aboutParams={DEFAULT_ABOUT_PARAMS}
        onAboutParamChange={onAboutParamChange}
        onResetAboutParams={onResetAboutParams}
        onRedropMarbles={onRedropMarbles}
      />
    )

    fireEvent.click(screen.getByRole('checkbox', { name: 'Enable Swell' }))
    expect(onAboutParamChange).toHaveBeenCalledWith('swellEnabled', false)

    const sliderUpdates: Array<[string, string, keyof typeof DEFAULT_ABOUT_PARAMS, number]> = [
      ['Swell Bulge', '1.2', 'swellBulge', 1.2],
      ['Swell Radius', '0.5', 'swellRadius', 0.5],
      ['Radial Lensing', '0.12', 'swellLensing', 0.12],
      ['Swell Ring Glow', '0.08', 'swellRingOpacity', 0.08],
      ['Core Backdrop Glow', '0.05', 'swellGlowOpacity', 0.05],
      ['Text Edge Sharpness', '0.75', 'textSharpness', 0.75],
      ['Floor Lens Strength', '0.85', 'floorLensStrength', 0.85],
      ['Floor Lens Radius', '3.5', 'floorLensRadius', 3.5],
      ['Floor Gravity Well Strength', '7.5', 'floorGravityWellStrength', 7.5],
      ['Photo Wrap Zoom', '1.25', 'marbleWrapZoom', 1.25],
      ['Fisheye Curve', '0.5', 'marbleFisheye', 0.5],
      ['Glass Swirl', '0.12', 'marbleSwirlIntensity', 0.12],
      ['Ornament Gloss', '1.2', 'marbleGloss', 1.2],
      ['Glitch Chromatic Aberration', '0.04', 'marbleChromaticAberration', 0.04],
      ['Gravity', '11.2', 'marbleGravity', 11.2],
      ['Bounce Elasticity', '0.66', 'marbleRestitution', 0.66],
      ['Front Stop Z', '2.4', 'marblePileStopZ', 2.4],
    ]

    sliderUpdates.forEach(([label, rawVal, key, expected]) => {
      fireEvent.change(screen.getByRole('slider', { name: label }), {
        target: { value: rawVal },
      })
      expect(onAboutParamChange).toHaveBeenCalledWith(key, expected)
    })

    fireEvent.click(screen.getByRole('button', { name: 'equirect' }))
    expect(onAboutParamChange).toHaveBeenCalledWith('marbleWrapMode', 'equirect')

    fireEvent.click(screen.getByRole('button', { name: 'concave' }))
    expect(onAboutParamChange).toHaveBeenCalledWith('floorLensMode', 'concave')

    fireEvent.click(screen.getByRole('button', { name: 'off' }))
    expect(onAboutParamChange).toHaveBeenCalledWith('floorLensMode', 'off')

    fireEvent.click(screen.getByRole('button', { name: /re-drop randomized marbles/i }))
    expect(onRedropMarbles).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /reset about scene/i }))
    expect(onResetAboutParams).toHaveBeenCalledTimes(1)
  })
})
