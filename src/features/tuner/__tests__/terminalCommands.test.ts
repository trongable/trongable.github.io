import { describe, it, expect } from 'vitest'
import { resolveTerminalCommand } from '@/features/tuner/terminalCommands'

describe('terminalCommands', () => {
  it('resolves tuner enable/disable/toggle, navigation, empty, and unknown commands', () => {
    expect(resolveTerminalCommand('  tuner ON ')).toEqual({
      type: 'tuner-enable',
      statusMessage: '[tuner enabled]',
    })
    expect(resolveTerminalCommand('tuner disable')).toEqual({
      type: 'tuner-disable',
      statusMessage: '[tuner disabled]',
    })
    expect(resolveTerminalCommand('tuner')).toEqual({
      type: 'tuner-toggle',
      statusMessage: '[tuner toggled]',
    })
    expect(resolveTerminalCommand('ui-catalog')).toEqual({
      type: 'navigate',
      path: '/ui-catalog',
      statusMessage: '[navigating to ui-catalog]',
    })
    expect(resolveTerminalCommand('bismuth')).toEqual({
      type: 'navigate',
      path: '/bismuth',
      statusMessage: '[navigating to bismuth]',
    })
    expect(resolveTerminalCommand('   ')).toEqual({
      type: 'empty',
      statusMessage: null,
    })
    expect(resolveTerminalCommand('foobar')).toEqual({
      type: 'unknown',
      statusMessage: '[unknown command: "foobar"]',
    })
  })
})
