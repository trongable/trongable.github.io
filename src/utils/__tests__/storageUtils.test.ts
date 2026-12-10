// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  safeGetStorageItem,
  safeSetStorageItem,
  safeRemoveStorageItem,
  readStoredBoolean,
  readStoredEnum,
} from '@/utils/storageUtils'

describe('storageUtils', () => {
  afterEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
    vi.restoreAllMocks()
  })

  it('safely gets, sets, and removes localStorage keys', () => {
    expect(safeGetStorageItem('test_key')).toBeNull()
    safeSetStorageItem('test_key', 'abc')
    expect(safeGetStorageItem('test_key')).toBe('abc')
    safeRemoveStorageItem('test_key')
    expect(safeGetStorageItem('test_key')).toBeNull()
  })

  it('resolves booleans and enums with explicit > query > storage > fallback priority', () => {
    window.localStorage.setItem('flag_key', 'true')
    expect(readStoredBoolean(false, ['flag'], 'flag_key', true)).toBe(false)
    expect(readStoredBoolean(undefined, ['flag'], 'flag_key', false)).toBe(true)

    window.history.replaceState(null, '', '/?flag=0')
    expect(readStoredBoolean(undefined, ['flag'], 'flag_key', true)).toBe(false)

    window.localStorage.setItem('mode_key', 'beta')
    const validModes = ['alpha', 'beta'] as const
    expect(readStoredEnum(undefined, validModes, ['mode'], 'mode_key', 'alpha')).toBe('beta')
    window.history.replaceState(null, '', '/?mode=alpha')
    expect(readStoredEnum(undefined, validModes, ['mode'], 'mode_key', 'beta')).toBe('alpha')
  })
})
