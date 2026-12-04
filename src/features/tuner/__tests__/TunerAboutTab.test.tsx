import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { TunerAboutTab } from '../TunerAboutTab'
import { DEFAULT_ABOUT_BIO_PARAMS } from '@/features/about/data/aboutTunerConfig'

describe('TunerAboutTab', () => {
  it('invokes callbacks for every gravitational swell control and reset button', () => {
    const onAboutParamChange = vi.fn()
    const onResetAboutParams = vi.fn()

    render(
      <TunerAboutTab
        aboutParams={DEFAULT_ABOUT_BIO_PARAMS}
        onAboutParamChange={onAboutParamChange}
        onResetAboutParams={onResetAboutParams}
      />
    )

    fireEvent.click(screen.getByRole('checkbox', { name: 'Enable Swell' }))
    expect(onAboutParamChange).toHaveBeenCalledWith('swellEnabled', false)

    const sliderUpdates: Array<[string, string, keyof typeof DEFAULT_ABOUT_BIO_PARAMS, number]> = [
      ['Swell Bulge', '1.2', 'swellBulge', 1.2],
      ['Swell Radius', '0.5', 'swellRadius', 0.5],
      ['Radial Lensing', '0.12', 'swellLensing', 0.12],
      ['Swell Ring Glow', '0.08', 'swellRingOpacity', 0.08],
      ['Core Backdrop Glow', '0.05', 'swellGlowOpacity', 0.05],
      ['Text Edge Sharpness', '0.75', 'textSharpness', 0.75],
    ]

    sliderUpdates.forEach(([label, rawVal, key, expected]) => {
      fireEvent.change(screen.getByRole('slider', { name: label }), {
        target: { value: rawVal },
      })
      expect(onAboutParamChange).toHaveBeenCalledWith(key, expected)
    })

    fireEvent.click(screen.getByRole('button', { name: /reset about scene/i }))
    expect(onResetAboutParams).toHaveBeenCalledTimes(1)
  })
})
