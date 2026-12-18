import { describe, expect, it } from 'vitest'
import { isToursAnswer, panelCards, seeAllUrl } from '../shared/utils/tour-cards'

const card = (id: string, overrides: Record<string, unknown> = {}) => ({
  id,
  title: `Tour ${id}`,
  vendor: 'Seller ehf.',
  price: '12.900 ISK',
  duration: '3 hours',
  url: `https://publictransport.tourdesk.is/Tour/Item/${id}`,
  photo: `https://wp.publictransport.is/wp-content/uploads/pt-tours/${id}.jpg`,
  ...overrides,
})

describe('an answer from the tours endpoint', () => {
  it('is accepted with a list of tickets and a list of tours', () => {
    expect(isToursAnswer({ tickets: [card('1-1')], tours: [card('2-1', { photo: null })] })).toBe(true)
    expect(isToursAnswer({ tickets: [], tours: [] })).toBe(true)
  })

  it('is refused when it is not an object with both lists', () => {
    expect(isToursAnswer(null)).toBe(false)
    expect(isToursAnswer('{"tickets":[],"tours":[]}')).toBe(false)
    expect(isToursAnswer({ tickets: [] })).toBe(false)
    expect(isToursAnswer({ tickets: {}, tours: [] })).toBe(false)
    expect(isToursAnswer({ code: 'rest_no_route', message: 'No route was found' })).toBe(false)
  })

  it('is refused when a card lacks a field or has one of the wrong type', () => {
    expect(isToursAnswer({ tickets: [{ id: '1-1', title: 'Bus' }], tours: [] })).toBe(false)
    expect(isToursAnswer({ tickets: [], tours: [card('2-1', { price: 12900 })] })).toBe(false)
    expect(isToursAnswer({ tickets: [], tours: [card('2-1', { photo: 7 })] })).toBe(false)
    expect(isToursAnswer({ tickets: [null], tours: [] })).toBe(false)
  })
})

// A random source that keeps the order: each draw picks the last unshuffled card.
const keepOrder = () => 0.999999

const ids = (cards: { id: string }[]) => cards.map(c => c.id)

describe('the cards a panel shows', () => {
  it('drops a card whose link is not https on tourdesk.is or a subdomain of it', () => {
    const answer = {
      tickets: [
        card('1-1'),
        card('2-1', { url: 'http://publictransport.tourdesk.is/Tour/Item/2-1' }),
        card('3-1', { url: 'https://tourdesk.is/Tour/Item/3-1' }),
        card('4-1', { url: 'https://tourdesk.is.example.com/Tour/Item/4-1' }),
        card('5-1', { url: 'https://evil-tourdesk.is/Tour/Item/5-1' }),
      ],
      tours: [
        card('6-1', { url: 'javascript:alert(1)' }),
        card('7-1', { url: 'not a link' }),
        card('8-1', { url: 'https://user@example.com/@publictransport.tourdesk.is/' }),
      ],
    }
    const shown = panelCards(answer, keepOrder)
    expect(ids(shown.tickets)).toEqual(['1-1', '3-1'])
    expect(shown.tours).toEqual([])
  })

  it('shuffles each list with the random source it is given', () => {
    const answer = { tickets: [card('1-1'), card('2-1'), card('3-1')], tours: [card('4-1'), card('5-1'), card('6-1')] }
    // Worked by hand: a Fisher–Yates shuffle that always draws 0 moves the
    // first card to the end, then swaps the first two: a b c → c b a → b c a.
    const shown = panelCards(answer, () => 0)
    expect(ids(shown.tickets)).toEqual(['2-1', '3-1', '1-1'])
    expect(ids(shown.tours)).toEqual(['5-1', '6-1', '4-1'])
    expect(ids(panelCards(answer, keepOrder).tickets)).toEqual(['1-1', '2-1', '3-1'])
  })

  it('shows a ticket or tour once, and a ticket never again among the tours', () => {
    const answer = {
      tickets: [card('1-1'), card('1-1'), card('2-1')],
      tours: [card('2-1'), card('3-1'), card('3-1'), card('4-1')],
    }
    const shown = panelCards(answer, keepOrder)
    expect(ids(shown.tickets)).toEqual(['1-1', '2-1'])
    expect(ids(shown.tours)).toEqual(['3-1', '4-1'])
  })

  it('shows at most 4 tickets and 3 tours, drawn after the shuffle', () => {
    const answer = {
      tickets: ['1-1', '2-1', '3-1', '4-1', '5-1', '6-1', '7-1', '8-1'].map(id => card(id)),
      tours: ['11-1', '12-1', '13-1', '14-1', '15-1'].map(id => card(id)),
    }
    const kept = panelCards(answer, keepOrder)
    expect(ids(kept.tickets)).toEqual(['1-1', '2-1', '3-1', '4-1'])
    expect(ids(kept.tours)).toEqual(['11-1', '12-1', '13-1'])
    // Always drawing 0 moves the first card to the end (see above), so the
    // fifth card, past the cap in the answer's order, shows.
    const drawn = panelCards(answer, () => 0)
    expect(ids(drawn.tickets)).toEqual(['2-1', '3-1', '4-1', '5-1'])
    expect(ids(drawn.tours)).toEqual(['12-1', '13-1', '14-1'])
  })

  it('shows nothing for an empty answer', () => {
    expect(panelCards({ tickets: [], tours: [] }, keepOrder)).toEqual({ tickets: [], tours: [] })
  })
})

describe('the "See all on TourDesk" link', () => {
  it('is a TourDesk search or seller page', () => {
    expect(seeAllUrl('https://publictransport.tourdesk.is/Tour?vendorId=181')).toBe('https://publictransport.tourdesk.is/Tour?vendorId=181')
    expect(seeAllUrl('https://tourdesk.is/Tour/Search?q=Akureyri')).toBe('https://tourdesk.is/Tour/Search?q=Akureyri')
  })

  it('is not shown for a single ticket\'s page, which is one of the cards again', () => {
    expect(seeAllUrl('https://publictransport.tourdesk.is/Tour/Item/1353/1/blue-lagoon')).toBeNull()
    expect(seeAllUrl('https://publictransport.tourdesk.is/tour/item/25007/1')).toBeNull()
  })

  it('is not shown for another site, or without a link', () => {
    expect(seeAllUrl('https://www.re.is/tours')).toBeNull()
    expect(seeAllUrl('http://publictransport.tourdesk.is/Tour')).toBeNull()
    expect(seeAllUrl(null)).toBeNull()
  })
})
