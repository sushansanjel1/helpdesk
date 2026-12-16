import { describe, expect, it } from 'vitest'
import { getPlainText } from './textChecker'

describe('getPlainText', () => {
  it('counts text across rich-text formatting and list markup only', () => {
    expect(
      getPlainText(
        '<p><strong>Bold</strong> and <em>italic</em></p><ul><li>first</li><li>second</li></ul>',
      ),
    ).toBe('Bold and italicfirstsecond')
  })

  it('decodes text entities and ignores markup attributes', () => {
    expect(getPlainText('<p title="ignored">A &amp; B</p>')).toBe('A & B')
  })
})
