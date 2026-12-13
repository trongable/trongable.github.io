export type TerminalCommandAction =
  | { type: 'tuner-enable'; statusMessage: string }
  | { type: 'tuner-disable'; statusMessage: string }
  | { type: 'tuner-toggle'; statusMessage: string }
  | { type: 'navigate'; path: string; statusMessage: string }
  | { type: 'unknown'; statusMessage: string }
  | { type: 'empty'; statusMessage: null }

/**
 * Parses a raw `CyberTerminalLine` command string into a typed action + status readout.
 */
export function resolveTerminalCommand(rawCmd: string): TerminalCommandAction {
  const cmd = rawCmd.trim().toLowerCase()
  if (cmd === 'tuner enable' || cmd === 'tuner on') {
    return { type: 'tuner-enable', statusMessage: '[tuner enabled]' }
  }
  if (cmd === 'tuner disable' || cmd === 'tuner off') {
    return { type: 'tuner-disable', statusMessage: '[tuner disabled]' }
  }
  if (cmd === 'tuner' || cmd === 'tuner toggle') {
    return { type: 'tuner-toggle', statusMessage: '[tuner toggled]' }
  }
  if (cmd === 'ui-catalog') {
    return { type: 'navigate', path: '/ui-catalog', statusMessage: '[navigating to ui-catalog]' }
  }
  if (cmd === 'bismuth') {
    return { type: 'navigate', path: '/bismuth', statusMessage: '[navigating to bismuth]' }
  }
  if (cmd.length > 0) {
    return { type: 'unknown', statusMessage: `[unknown command: "${rawCmd}"]` }
  }
  return { type: 'empty', statusMessage: null }
}
