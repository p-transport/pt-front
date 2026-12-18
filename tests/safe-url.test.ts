import { describe, expect, it } from 'vitest'
import { safeUrl } from '../shared/utils/safe-url'

describe('a dataset link the site may put in an href', () => {
  it('keeps a web address', () => {
    expect(safeUrl('https://www.straeto.is/en')).toBe('https://www.straeto.is/en')
    expect(safeUrl('http://example.com/timetable.pdf')).toBe('http://example.com/timetable.pdf')
  })

  it('drops a script or other scheme', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull()
    expect(safeUrl(' JavaScript:alert(1)')).toBeNull()
    expect(safeUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(safeUrl('mailto:info@example.com')).toBeNull()
  })

  it('drops an empty, missing or unreadable value', () => {
    expect(safeUrl('')).toBeNull()
    expect(safeUrl(null)).toBeNull()
    expect(safeUrl(undefined)).toBeNull()
    expect(safeUrl('www.example.com')).toBeNull()
  })
})
