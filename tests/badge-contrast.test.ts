import { describe, expect, it } from 'vitest'
import { badgeTextColour } from '../shared/utils/badge-contrast'

const nearBlack = '#111111'
const white = '#ffffff'

describe('badge text on an operator colour', () => {
  it('is white on a dark operator colour', () => {
    expect(badgeTextColour('#222220')).toBe(white)
    expect(badgeTextColour('#1B61AA')).toBe(white)
  })

  it('is near-black on a light operator colour', () => {
    expect(badgeTextColour('#DFBC12')).toBe(nearBlack)
    expect(badgeTextColour('#ACC434')).toBe(nearBlack)
  })

  it('picks whichever has the higher contrast for mid greys either side of the turn', () => {
    // #767676: 4.54:1 with white, 4.15:1 with #111111.
    expect(badgeTextColour('#767676')).toBe(white)
    // #808080: 3.95:1 with white, 4.78:1 with #111111.
    expect(badgeTextColour('#808080')).toBe(nearBlack)
  })

  it('gives the map\'s badges the text that passes on each web map colour', () => {
    // Worked out by hand from WCAG 2.2's formula.
    expect(badgeTextColour('#c10d19')).toBe(white) // Strætó red: 6.29:1 white, 3.00:1 near-black
    expect(badgeTextColour('#e4ab33')).toBe(nearBlack) // orange: 2.06:1 white, 9.15:1 near-black
    expect(badgeTextColour('#abc335')).toBe(nearBlack) // green: 1.98:1 white, 9.52:1 near-black
    expect(badgeTextColour('#5c98d2')).toBe(nearBlack) // Highland blue: 3.05:1 white, 6.18:1 near-black
    expect(badgeTextColour('#222220')).toBe(white) // black: 15.94:1 white
  })

  it('reads the colour forms the dataset uses: short hex, lower case and rgba', () => {
    expect(badgeTextColour('#fff')).toBe(nearBlack)
    expect(badgeTextColour('#c20d19')).toBe(white)
    expect(badgeTextColour('rgba(255, 255, 255, 1)')).toBe(nearBlack)
    expect(badgeTextColour('rgb(17, 17, 17)')).toBe(white)
  })
})
