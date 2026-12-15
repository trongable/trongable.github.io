// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import {
  isEditableEventTarget,
  isInsideTunerOverlay,
  setDocumentCursor,
} from '@/utils/domInteraction'

describe('domInteraction', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    document.body.style.cursor = ''
  })

  it('detects editable form elements and contentEditable targets', () => {
    expect(isEditableEventTarget(document.createElement('input'))).toBe(true)
    expect(isEditableEventTarget(document.createElement('textarea'))).toBe(true)
    expect(isEditableEventTarget(document.createElement('select'))).toBe(true)
    const editable = document.createElement('div')
    Object.defineProperty(editable, 'isContentEditable', { value: true })
    expect(isEditableEventTarget(editable)).toBe(true)
    expect(isEditableEventTarget(document.createElement('div'))).toBe(false)
    expect(isEditableEventTarget(null)).toBe(false)
  })

  it('detects events originating inside the geometry tuner overlay', () => {
    const tuner = document.createElement('div')
    tuner.setAttribute('data-testid', 'geometry-tuner')
    const child = document.createElement('input')
    tuner.appendChild(child)
    const outside = document.createElement('div')
    document.body.append(tuner, outside)

    expect(isInsideTunerOverlay(child)).toBe(true)
    expect(isInsideTunerOverlay(outside)).toBe(false)
    expect(isInsideTunerOverlay(null)).toBe(false)
  })

  it('updates document body cursor style', () => {
    setDocumentCursor('pointer')
    expect(document.body.style.cursor).toBe('pointer')
    setDocumentCursor('default')
    expect(document.body.style.cursor).toBe('default')
  })
})
