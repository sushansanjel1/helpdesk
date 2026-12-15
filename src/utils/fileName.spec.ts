import { describe, expect, it } from 'vitest'
import { getUniqueFileNames } from './fileName'

describe('getUniqueFileNames', () => {
  it('adds numbered suffixes for existing and same-batch name collisions', () => {
    expect(
      getUniqueFileNames(
        ['photo.jpg', 'photo.jpg'],
        ['photo.jpg', 'photo (1).jpg'],
      ),
    ).toEqual(['photo (2).jpg', 'photo (3).jpg'])
  })

  it('checks names without regard to case and preserves their extension', () => {
    expect(getUniqueFileNames(['Logo.PNG'], ['logo.png'])).toEqual(['Logo (1).PNG'])
  })

  it('keeps names that do not collide unchanged', () => {
    expect(getUniqueFileNames(['photo.jpg'], [])).toEqual(['photo.jpg'])
  })
})
