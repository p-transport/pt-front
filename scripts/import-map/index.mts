// Imports the map drawing (the Illustrator PDF) into a draft map document and
// a background SVG. See `docs/agents/commands.md` for how to run it.
//
//   node scripts/import-map/index.mts [--dataset <dataset.json>] [--pdf <file>] [--out <map-document.json>] [--background <background.svg>]
//
// Reads the network layer, the English text layer and the background layers;
// skips the unused routes and the German and Icelandic text layers. Matches
// each place label to a place in the dataset by its text and prints the
// labels it could not match. Lines and badges take the web map's colours
// (web-colours.mts); it prints any drawing colour the table lacks. It keeps
// the tagging (routes on segments, badges and symbols, and place matches) and
// the hand-moved labels of the map document it replaces. It stops on a font cut with no open stand-in. The output
// depends only on the inputs.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import type { LineStyle, MapDocument, MapLabel, MapNote, MapPlace, MapPlaceSymbol, MapRouteBadge, MapSegment, MapSymbol, MapSymbolPath, MapTextLine, TextStyle } from '../../shared/types/map-document.ts'
import type { Dataset } from '../../shared/types/dataset.ts'
import { sourceCutOf, standInFor } from '../../shared/utils/map-fonts.ts'
import { readPdfPage, type PdfPath, type PdfTextRun } from './read-pdf.mts'
import { webColour } from './web-colours.mts'

const root = resolve(import.meta.dirname, '../..')
const { values: args } = parseArgs({
  options: {
    pdf: { type: 'string', default: 'map-source/PT2026kort_EN_05jun2026.pdf' },
    dataset: { type: 'string', default: 'tests/fixtures/dataset.json' },
    out: { type: 'string', default: 'data/map-document.json' },
    background: { type: 'string', default: 'public/map/background.svg' },
  },
})

// Layers by name, as the spec names them. Any other layer stops the import,
// because whether it is network, text or background is a decision to make.
const NETWORK = 'Actual_Map'
const TEXT = 'EN_texts'
const SKIPPED = ['Unused_routes', 'DE_texts', 'IS_texts']
const isBackground = (name: string) => name.startsWith('Background')

const page = await readPdfPage(resolve(root, args.pdf))
const layerId: Record<string, string> = {}
for (const [id, name] of Object.entries(page.layers)) {
  if (name !== NETWORK && name !== TEXT && !SKIPPED.includes(name) && !isBackground(name)) {
    throw new Error(`Unknown layer "${name}" in the drawing: decide whether it is network, text or background.`)
  }
  layerId[name] = id
}
for (const name of [NETWORK, TEXT]) if (!layerId[name]) throw new Error(`The drawing has no "${name}" layer.`)
const backgroundIds = Object.entries(page.layers).filter(([, n]) => isBackground(n)).map(([id]) => id)
const networkId = layerId[NETWORK]!
const textId = layerId[TEXT]!
const outside = [...page.paths, ...page.texts].filter(x => !x.layer)
if (outside.length) throw new Error(`${outside.length} items in the drawing sit outside any layer.`)

const r2 = (n: number) => Math.round(n * 100) / 100
type Box = [number, number, number, number]
const centre = (b: Box): [number, number] => [r2((b[0] + b[2]) / 2), r2((b[1] + b[3]) / 2)]
const gap = (a: Box, b: Box) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]))
const union = (boxes: Box[]): Box => [
  Math.min(...boxes.map(b => b[0])), Math.min(...boxes.map(b => b[1])),
  Math.max(...boxes.map(b => b[2])), Math.max(...boxes.map(b => b[3])),
]
const inside = (x: number, y: number, b: Box) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3]

// ---------------------------------------------------------------------------
// Network paths: segments, place marks, badges and symbols.

const network = page.paths.filter(p => p.layer === networkId)
const used = new Set<PdfPath>()
// Line and badge colours not in the web colour table (web-colours.mts).
const noWebColour = new Set<string>()

// A segment is an open stroked line of route width (thin strokes belong to symbols).
const isSegment = (p: PdfPath) => !!p.stroke && !p.fill && !p.closed && (p.strokeWidth ?? 0) >= 1.3
const segments: MapSegment[] = []
network.filter(isSegment).forEach((p, i) => {
  // A line drawn in white is invisible on the land and carries no route
  // (Arnór, 17 Dec 2026, on segment-015 at Geysir): it stays in the background.
  // The other segments keep their numbers.
  if (p.stroke === '#ffffff') return
  used.add(p)
  const style: LineStyle = { kind: 'solid', colour: webColour(p.stroke!, noWebColour), width: p.strokeWidth! }
  if (p.dash) {
    style.dash = p.dash
    // A dash no longer than the line is wide reads as a dot.
    style.kind = p.dash[0]! <= p.strokeWidth! ? 'dotted' : 'dashed'
  }
  segments.push({ id: `segment-${String(i + 1).padStart(3, '0')}`, geometry: p.d, style, routes: [] })
})

// Place marks: a white fill directly followed by its dark outline, same shape.
const marks: { symbol: MapPlaceSymbol, box: Box }[] = []
for (let i = 0; i + 1 < network.length; i++) {
  const fill = network[i]!
  const outline = network[i + 1]!
  if (fill.fill !== '#ffffff' || fill.stroke || !outline.stroke || outline.fill) continue
  if (fill.points.length !== 1 || outline.points.length !== 1) continue
  if (fill.bbox.some((v, k) => Math.abs(v - outline.bbox[k]!) > 0.3)) continue
  if (outline.strokeWidth! >= 1.3) continue
  used.add(fill).add(outline)
  const [x, y] = centre(fill.bbox)
  // Round stops are drawn with curves only; interchanges have straight sides.
  const kind = /L/.test(outline.d) ? 'interchange' : 'stop'
  marks.push({ symbol: { kind, position: { x, y }, geometry: outline.d, strokeWidth: outline.strokeWidth! }, box: fill.bbox })
}

// Route badges: small filled rectangles with white text inside.
const isRect = (p: PdfPath) => p.closed && p.points.length === 1 && p.points[0]!.length === 8 && !!p.fill && !p.stroke
const words = page.texts.filter(t => t.layer === networkId || t.layer === textId)
const badgeWords = new Set<PdfTextRun>()
const routeBadges: MapRouteBadge[] = []
for (const p of network.filter(isRect)) {
  const w = p.bbox[2] - p.bbox[0]
  const h = p.bbox[3] - p.bbox[1]
  if (w < 12 || w > 26 || h < 9 || h > 15) continue
  const inner = words.filter(t => t.fill === '#ffffff' && inside((t.x + t.endX) / 2, t.y - t.size * 0.3, p.bbox))
  if (!inner.length) continue
  used.add(p)
  inner.forEach(t => badgeWords.add(t))
  const [x, y] = centre(p.bbox)
  inner.sort((a, b) => a.x - b.x)
  const text = inner.map((t, k) => (k && t.x - inner[k - 1]!.endX > 0.12 * t.size ? ' ' : '') + t.text).join('')
  routeBadges.push({ route: '', text, position: { x, y }, width: r2(w), height: r2(h), colour: webColour(p.fill!, noWebColour) })
}

// Symbols: the remaining artwork, grouped by touching shapes.
const artwork = network.filter(p => !used.has(p) && Math.max(p.bbox[2] - p.bbox[0], p.bbox[3] - p.bbox[1]) < 30)
const groups: PdfPath[][] = []
for (const p of artwork) {
  const near = groups.filter(g => g.some(q => gap(p.bbox, q.bbox) <= 0.5))
  const merged = [p, ...near.flat()].sort((a, b) => a.order - b.order)
  for (const g of near) groups.splice(groups.indexOf(g), 1)
  groups.push(merged)
}
groups.sort((a, b) => a[0]!.order - b[0]!.order)
const symbols: MapSymbol[] = []
const unclassified: PdfPath[][] = []
for (const g of groups) {
  let kind: MapSymbol['kind'] | undefined
  if (g.some(p => p.fill === '#0b81c8')) kind = 'airport'
  else if (g.some(p => p.points.length === 3)) kind = 'carFerry' // body with two cut-outs, and wheels
  else if (g.length === 2 && g.some(p => p.stroke && !p.fill) && g.some(p => p.fill && p.points[0]!.length === 6)) kind = 'oneWay' // shaft and arrowhead
  else if (g.length === 2 && g.every(p => p.fill && !p.stroke)) kind = 'ferry' // two halves of a hull
  else if (g.length === 1 && g[0]!.fill && !g[0]!.stroke && g[0]!.points.length === 1 && g[0]!.bbox[2] - g[0]!.bbox[0] > 20) kind = 'airport' // the large plane
  if (!kind) {
    unclassified.push(g)
    continue
  }
  g.forEach(p => used.add(p))
  const [x, y] = centre(union(g.map(p => p.bbox)))
  const paths: MapSymbolPath[] = g.map((p) => {
    const sp: MapSymbolPath = { d: p.d }
    if (p.fill) sp.fill = p.fill
    if (p.stroke) {
      sp.stroke = p.stroke
      sp.strokeWidth = p.strokeWidth!
    }
    if (p.evenOdd) sp.evenOdd = true
    return sp
  })
  symbols.push({ kind, position: { x, y }, route: '', paths })
}
if (unclassified.length) {
  throw new Error(`Unclassified artwork in ${NETWORK}: ${unclassified.map(g => g.map(p => `${p.order}@${centre(p.bbox)}`).join('+')).join(', ')}`)
}

// ---------------------------------------------------------------------------
// Text: words to lines, lines to labels and notes.

interface Line {
  words: PdfTextRun[]
  text: string
  font: string
  size: number
  angle: number
  fill: string
  layer: string
  // Start and end of the baseline.
  x0: number
  y0: number
  x1: number
  y1: number
}

const rad = (deg: number) => (deg * Math.PI) / 180
// Coordinates of a point in a line's own frame: u along the baseline, v across it (down).
const frame = (angle: number, x: number, y: number) => {
  const c = Math.cos(rad(angle))
  const s = Math.sin(rad(angle))
  return { u: x * c + y * s, v: -x * s + y * c }
}

const lines: Line[] = []
for (const w of words.filter(t => !badgeWords.has(t))) {
  const last = lines.at(-1)
  if (last && last.layer === w.layer && last.font === w.font && Math.abs(last.size - w.size) < 0.05 && last.angle === w.angle && last.fill === w.fill) {
    const end = frame(w.angle, last.x1, last.y1)
    const start = frame(w.angle, w.x, w.y)
    const along = start.u - end.u
    if (Math.abs(start.v - end.v) < 0.15 * w.size && along > -0.15 * w.size && along < 0.45 * w.size) {
      last.text += along > 0.12 * w.size ? ` ${w.text}` : w.text
      last.words.push(w)
      last.x1 = w.endX
      last.y1 = w.endY
      continue
    }
  }
  lines.push({ words: [w], text: w.text, font: w.font, size: w.size, angle: w.angle, fill: w.fill, layer: w.layer, x0: w.x, y0: w.y, x1: w.endX, y1: w.endY })
}

// A line continues the block above it when it sits one line height below,
// overlapping it. A hyphenated line allows a looser line height.
const blocks: Line[][] = []
for (const line of lines) {
  const block = blocks.at(-1)
  const prev = block?.at(-1)
  if (block && prev && prev.layer === line.layer && prev.angle === line.angle && prev.fill === line.fill) {
    const a0 = frame(line.angle, prev.x0, prev.y0)
    const a1 = frame(line.angle, prev.x1, prev.y1)
    const b0 = frame(line.angle, line.x0, line.y0)
    const b1 = frame(line.angle, line.x1, line.y1)
    const step = (b0.v - a0.v) / Math.max(prev.size, line.size)
    const overlap = Math.min(a1.u, b1.u) - Math.max(a0.u, b0.u)
    if (step > 0.6 && step <= (prev.text.endsWith('-') ? 1.2 : 1.05) && overlap > 0) {
      block.push(line)
      continue
    }
  }
  blocks.push([line])
}

const blockBox = (block: Line[]): Box => union(block.map((l) => {
  // Ascender and descender of the line, rotated with it.
  const c = Math.cos(rad(l.angle))
  const s = Math.sin(rad(l.angle))
  const up = 0.75 * l.size
  const down = 0.2 * l.size
  const pts = [[l.x0, l.y0], [l.x1, l.y1]].flatMap(([x, y]) => [[x! + s * up, y! - c * up], [x! - s * down, y! + c * down]])
  return [Math.min(...pts.map(p => p[0]!)), Math.min(...pts.map(p => p[1]!)), Math.max(...pts.map(p => p[0]!)), Math.max(...pts.map(p => p[1]!))] as Box
}))

const styleOf = (l: Line): TextStyle => {
  const w = l.words[0]!
  // "MyriadPro-BoldCond" is family "Myriad Pro", weight 700, condensed.
  const [family = w.font, cut = 'Regular'] = w.font.split('-')
  const style: TextStyle = {
    font: family.replace(/([a-z])([A-Z])/g, '$1 $2'),
    size: w.size,
    weight: /Bold/.test(cut) ? '700' : /Semibold/.test(cut) ? '600' : /Medium/.test(cut) ? '500' : '400',
    italic: /It(alic)?$/.test(cut),
    colour: w.fill,
  }
  if (/Cond/.test(cut)) style.condensed = true
  if (w.scaleX !== 1) style.scaleX = w.scaleX
  // Letter spacing varies by a hair inside kerned words; take the most common value.
  const counts = new Map<number, number>()
  for (const x of l.words) counts.set(x.letterSpacing, (counts.get(x.letterSpacing) ?? 0) + x.text.length)
  const spacing = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0]
  if (spacing) style.letterSpacing = spacing
  return style
}
const sameStyle = (a: TextStyle, b: TextStyle) => JSON.stringify(a) === JSON.stringify(b)

// Anchor point of a line for an alignment.
const anchor = (l: Line, align: MapLabel['alignment']): [number, number] => {
  const t = align === 'start' ? 0 : align === 'middle' ? 0.5 : 1
  return [r2(l.x0 + (l.x1 - l.x0) * t), r2(l.y0 + (l.y1 - l.y0) * t)]
}

// Alignment of a multi-line block: the edge its lines share.
// A single line is aligned away from its place mark, when it has one.
const alignOf = (block: Line[], mark?: MapPlaceSymbol): MapLabel['alignment'] => {
  const angle = block[0]!.angle
  const spans = block.map(l => [frame(angle, l.x0, l.y0).u, frame(angle, l.x1, l.y1).u] as const)
  if (block.length > 1) {
    const spread = (f: (s: readonly [number, number]) => number) => Math.max(...spans.map(f)) - Math.min(...spans.map(f))
    const options = [['start', spread(s => s[0])], ['middle', spread(s => (s[0] + s[1]) / 2)], ['end', spread(s => s[1])]] as const
    return [...options].sort((a, b) => a[1] - b[1])[0]![0]
  }
  if (!mark) return 'start'
  const m = frame(angle, mark.position.x, mark.position.y).u
  const [u0, u1] = spans[0]!
  if (m >= u1 - 1) return 'end'
  if (m <= u0 + 1) return 'start'
  return 'middle'
}

const buildLabel = (block: Line[], mark?: MapPlaceSymbol): MapLabel => {
  const align = alignOf(block, mark)
  const [x, y] = anchor(block[0]!, align)
  const label: MapLabel = { text: block.map(l => l.text).join('\n'), position: { x, y }, alignment: align, style: styleOf(block[0]!) }
  if (block[0]!.angle) label.angle = block[0]!.angle
  if (block.length > 1) {
    label.lines = block.map((l) => {
      const [x, y] = anchor(l, align)
      const line: MapTextLine = { text: l.text, position: { x, y } }
      const style = styleOf(l)
      if (!sameStyle(style, label.style)) line.style = style
      return line
    })
  }
  return label
}

// Notes such as "(Summer only)" are set in Franklin Gothic Medium Italic.
// Everything else names a place, including the area and glacier names in
// Myriad Semibold Italic, which the dataset lists as places.
const isNoteFont = (font: string) => font === 'FranklinGothic-MediumItalic'

// Pair place labels with place marks, nearest pairs first.
// Distances are taken in the label's own frame, so a rotated label is measured
// along its slant and not by its upright bounding box.
const LABEL_REACH = 8
const frameBox = (angle: number, b: Box): Box => {
  const pts = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([x, y]) => frame(angle, x!, y!))
  return [Math.min(...pts.map(p => p.u)), Math.min(...pts.map(p => p.v)), Math.max(...pts.map(p => p.u)), Math.max(...pts.map(p => p.v))]
}
const labelFrameBox = (block: Line[]): Box => union(block.map((l) => {
  const a = frame(l.angle, l.x0, l.y0)
  const b = frame(l.angle, l.x1, l.y1)
  return [Math.min(a.u, b.u), a.v - 0.75 * l.size, Math.max(a.u, b.u), a.v + 0.2 * l.size] as Box
}))
// In the English text layer only the upright lines name places ("Heydalur
// crossroads"); slanted text there runs along a line and is a note.
const isLabelBlock = (b: Line[]) => !isNoteFont(b[0]!.font) && !(b[0]!.layer === textId && b[0]!.angle !== 0)
const labelBlocks = blocks.filter(isLabelBlock)
const pairs: { block: Line[], mark: number, distance: number }[] = []
for (const block of labelBlocks) {
  const angle = block[0]!.angle
  const box = labelFrameBox(block)
  marks.forEach((m, i) => {
    const distance = gap(box, frameBox(angle, m.box))
    if (distance <= LABEL_REACH) pairs.push({ block, mark: i, distance })
  })
}
const markOf = new Map<Line[], number>()
const taken = new Set<number>()
const pairUp = (list: typeof pairs) => {
  list.sort((a, b) => a.distance - b.distance || a.block[0]!.words[0]!.order - b.block[0]!.words[0]!.order || a.mark - b.mark)
  for (const p of list) {
    if (markOf.has(p.block) || taken.has(p.mark)) continue
    markOf.set(p.block, p.mark)
    taken.add(p.mark)
  }
}
pairUp(pairs)
// A second, wider pass for upright place names still without a mark: a few
// labels stand further off, past a badge or a symbol. Area and glacier names
// (Myriad Semibold Italic) are labels only and are left out.
const LABEL_FAR_REACH = 25
const farPairs: typeof pairs = []
for (const block of labelBlocks) {
  if (markOf.has(block) || block[0]!.angle !== 0 || block[0]!.font === 'MyriadPro-SemiboldIt') continue
  const box = labelFrameBox(block)
  marks.forEach((m, i) => {
    if (taken.has(i)) return
    const distance = gap(box, frameBox(0, m.box))
    if (distance <= LABEL_FAR_REACH) farPairs.push({ block, mark: i, distance })
  })
}
pairUp(farPairs)

const places: MapPlace[] = []
const notes: MapNote[] = []
const textBoxes = page.paths.filter(p => p.layer === textId && isRect(p))
for (const block of blocks) {
  const i = markOf.get(block)
  if (isLabelBlock(block) && (i !== undefined || block[0]!.angle === 0)) {
    const place: MapPlace = { slug: '', label: buildLabel(block, i === undefined ? undefined : marks[i]!.symbol) }
    if (i !== undefined) place.symbol = marks[i]!.symbol
    places.push(place)
    continue
  }
  const note: MapNote = buildLabel(block)
  const box = textBoxes.find(p => gap(p.bbox, blockBox(block)) === 0)
  if (box) {
    used.add(box)
    note.box = { x: box.bbox[0], y: box.bbox[1], width: r2(box.bbox[2] - box.bbox[0]), height: r2(box.bbox[3] - box.bbox[1]), colour: box.fill! }
  }
  notes.push(note)
}
// Marks with no label of their own are the same place drawn again on a
// parallel line, or a line's end at a terminus: they join the nearest
// labelled mark's place.
const MARK_REACH = 20
const lonelyMarks: MapPlaceSymbol[] = []
marks.forEach((m, i) => {
  if (taken.has(i)) return
  const owner = places
    .filter(p => p.symbol)
    .map(p => ({ p, distance: gap(m.box, marks.find(x => x.symbol === p.symbol)!.box) }))
    .filter(x => x.distance <= MARK_REACH)
    .sort((a, b) => a.distance - b.distance)[0]
  if (owner) (owner.p.marks ??= []).push(m.symbol)
  else lonelyMarks.push(m.symbol)
})
if (lonelyMarks.length) throw new Error(`Place marks with no label near them: ${lonelyMarks.map(m => `${m.position.x},${m.position.y}`).join('; ')}`)

// Every text style must have an open stand-in for the site to draw it in.
const textStyles = [...places.map(p => p.label), ...notes].filter(t => t.text).flatMap(t => [t.style, ...(t.lines ?? []).flatMap(l => l.style ? [l.style] : [])])
const noStandIn = [...new Set(textStyles.filter(s => !standInFor(s)).map(sourceCutOf))]
if (noStandIn.length) throw new Error(`No open stand-in for the source cuts ${noStandIn.join(', ')}: add them to shared/utils/map-fonts.ts.`)

// ---------------------------------------------------------------------------
// Match place labels to the dataset by text.

const decode = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(Number.parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, '\'').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
// Hyphenated line ends join; other punctuation and case do not count.
const key = (s: string) => decode(s).normalize('NFC').replace(/-\n/g, '').toLowerCase().replace(/[\s\-–—()]+/g, ' ').trim()

const dataset = JSON.parse(readFileSync(resolve(root, args.dataset), 'utf8')) as Dataset
const byKey = new Map<string, { slug: string, title: string }[]>()
for (const p of dataset.places) byKey.set(key(p.title), [...(byKey.get(key(p.title)) ?? []), p])

const candidates = places.map((p) => {
  if (!p.label.text) return []
  const full = byKey.get(key(p.label.text))
  if (full) return full
  // A label with a second, bracketed line, such as "Mývatn (Reykjahlíð)", may be listed by its first line.
  const lines = p.label.text.split('\n')
  if (lines.length > 1 && lines.at(-1)!.startsWith('(')) return byKey.get(key(lines.slice(0, -1).join('\n'))) ?? []
  return []
})
const claims = new Map<string, number>()
for (const c of candidates) if (c.length === 1) claims.set(c[0]!.slug, (claims.get(c[0]!.slug) ?? 0) + 1)
const unmatchedWhy = new Map<MapPlace, string>()
places.forEach((p, i) => {
  const c = candidates[i]!
  if (c.length === 1 && claims.get(c[0]!.slug) === 1) p.slug = c[0]!.slug
  else unmatchedWhy.set(p, !p.label.text ? 'no label' : c.length > 1 ? 'several places have this name' : c.length === 1 ? `another label also matches "${c[0]!.slug}"` : 'no place has this name')
})

// ---------------------------------------------------------------------------
// Keep the tagging. The map document being replaced holds the routes on each
// segment, badge and symbol, the place matches made since (on the tagging
// page or by hand) and the labels moved by hand. Each is carried over to the item drawn at the same
// geometry and position in the new import; what no longer matches is printed.

const outPath = resolve(root, args.out)
const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, 'utf8')) as MapDocument : undefined
const at = (a: { x: number, y: number }, b: { x: number, y: number }) => a.x === b.x && a.y === b.y
const kept = { segments: 0, places: 0, routeBadges: 0, symbols: 0, moved: 0 }
const lost: string[] = []
if (previous) {
  for (const old of previous.segments) {
    const s = segments.find(s => s.geometry === old.geometry)
    if (s) {
      s.routes = [...old.routes]
      kept.segments++
    }
    else if (old.routes.length) lost.push(`  ${old.id} (${old.routes.join(', ')}): no segment with the same path`)
  }
  for (const old of previous.places) {
    // A place drawn as a mark only was split out of another place's marks: split it again.
    if (!old.label.text && old.symbol) {
      const owner = places.find(p => p.marks?.some(m => at(m.position, old.symbol!.position)))
      if (!owner) {
        lost.push(`  place ${old.slug}: no mark at ${old.symbol.position.x}, ${old.symbol.position.y}`)
        continue
      }
      // Its further marks, such as an airport's second mark, may come from other places.
      const take = (position: { x: number, y: number }) => {
        const from = places.find(p => p.marks?.some(m => at(m.position, position)))
        if (!from) return undefined
        const mark = from.marks!.find(m => at(m.position, position))!
        from.marks = from.marks!.filter(m => m !== mark)
        if (!from.marks.length) delete from.marks
        return mark
      }
      const split: MapPlace = { slug: old.slug, symbol: take(old.symbol.position)!, label: old.label }
      const further = (old.marks ?? []).flatMap((m) => {
        const mark = take(m.position)
        if (!mark) lost.push(`  place ${old.slug}: no mark at ${m.position.x}, ${m.position.y}`)
        return mark ? [mark] : []
      })
      if (further.length) split.marks = further
      places.push(split)
      kept.places++
      continue
    }
    const p = places.find(p => p.label.text === old.label.text && at(p.label.position, old.label.position))
    if (p) {
      p.slug = old.slug
      if (old.orientation) p.orientation = true
      if (old.label.offset) {
        p.label.offset = { ...old.label.offset }
        kept.moved++
      }
      if (p.slug || p.orientation) unmatchedWhy.delete(p)
      kept.places++
    }
    else if (old.slug || old.orientation) lost.push(`  place ${old.slug || 'orientation label'} (${JSON.stringify(old.label.text)}): no label with the same text and position`)
  }
  for (const old of previous.routeBadges) {
    const b = routeBadges.find(b => b.text === old.text && at(b.position, old.position))
    if (b) {
      b.route = old.route
      kept.routeBadges++
    }
    else if (old.route) lost.push(`  badge ${old.text} (${old.route}): no badge with the same text and position`)
  }
  for (const old of previous.symbols) {
    const s = symbols.find(s => s.kind === old.kind && at(s.position, old.position))
    if (s) {
      if (old.route) s.route = old.route
      else delete s.route
      kept.symbols++
    }
    else if (old.route) lost.push(`  ${old.kind} symbol (${old.route}): no symbol of that kind at the same position`)
  }
  for (const old of previous.notes) {
    if (!old.offset) continue
    const n = notes.find(n => n.text === old.text && at(n.position, old.position))
    if (n) {
      n.offset = { ...old.offset }
      kept.moved++
    }
    else lost.push(`  moved note ${JSON.stringify(old.text)}: no note with the same text and position`)
  }
}
for (const s of symbols) if (s.route === '') delete s.route

const unmatched = [...unmatchedWhy].map(([p, why]) => `  ${JSON.stringify(p.label.text || `(mark at ${p.symbol!.position.x}, ${p.symbol!.position.y})`)}: ${why}`)
const matchedSlugs = new Set(places.map(p => p.slug).filter(Boolean))
const unplaced = dataset.places.filter(p => !matchedSlugs.has(p.slug)).map(p => `  ${p.slug} (${decode(p.title)})`)

// ---------------------------------------------------------------------------
// Background: the background layers, and network-layer artwork that is not network.

const leftovers = network.filter(p => !used.has(p))
const backgroundPaths = [...page.paths.filter(p => backgroundIds.includes(p.layer)), ...leftovers]
const backgroundImages = page.images.filter(i => backgroundIds.includes(i.layer))

const contentBox = union([
  ...page.paths.filter(p => p.layer === networkId || p.layer === textId || (backgroundIds.includes(p.layer) && p.fill === '#ffffff')).map(p => p.bbox),
  ...blocks.map(blockBox),
])
const MARGIN = 10
const box = {
  x: Math.floor(contentBox[0] - MARGIN),
  y: Math.floor(contentBox[1] - MARGIN),
  width: 0,
  height: 0,
}
box.width = Math.ceil(contentBox[2] + MARGIN) - box.x
box.height = Math.ceil(contentBox[3] + MARGIN) - box.y

const attr = (p: PdfPath) => [
  `d="${p.d}"`,
  `fill="${p.fill ?? 'none'}"`,
  p.evenOdd ? 'fill-rule="evenodd"' : '',
  p.stroke ? `stroke="${p.stroke}" stroke-width="${p.strokeWidth}"` : '',
  p.dash ? `stroke-dasharray="${p.dash.join(' ')}"` : '',
  p.opacity !== undefined ? `opacity="${p.opacity}"` : '',
].filter(Boolean).join(' ')
const svg = [
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}">`,
  ...backgroundPaths.map(p => `<path ${attr(p)}/>`),
  '</svg>',
  '',
].join('\n')

// ---------------------------------------------------------------------------
// Write.

const backgroundPath = resolve(root, args.background)
const publicDir = resolve(root, 'public')
const doc: MapDocument = {
  box,
  background: `/${relative(publicDir, backgroundPath)}`,
  segments,
  places,
  routeBadges,
  symbols,
  notes,
}
mkdirSync(dirname(outPath), { recursive: true })
mkdirSync(dirname(backgroundPath), { recursive: true })
writeFileSync(outPath, `${JSON.stringify(doc, null, 2)}\n`)
writeFileSync(backgroundPath, svg)

const count = (xs: { kind: string }[]) => Object.entries(Object.groupBy(xs, x => x.kind)).map(([k, v]) => `${v!.length} ${k}`).join(', ')
console.log(`Wrote ${relative(root, outPath)} and ${relative(root, backgroundPath)}`)
console.log(`  ${segments.length} segments (${count(segments.map(s => s.style))})`)
console.log(`  ${places.length} places (${count(places.filter(p => p.symbol).map(p => p.symbol!))}, ${places.filter(p => !p.symbol).length} label only; ${places.reduce((n, p) => n + (p.marks?.length ?? 0), 0)} further marks on ${places.filter(p => p.marks).length} places)`)
console.log(`  ${routeBadges.length} route badges`)
console.log(`  ${symbols.length} symbols (${count(symbols)})`)
console.log(`  ${notes.length} notes`)
console.log(`  background: ${backgroundPaths.length} paths (${leftovers.length} from ${NETWORK}); ${backgroundImages.length} images not carried`)
console.log(`Skipped layers: ${SKIPPED.join(', ')}`)
if (previous) {
  console.log(`Kept the tagging of ${kept.segments} segments, ${kept.places} places, ${kept.routeBadges} route badges and ${kept.symbols} symbols, and ${kept.moved} labels and notes moved by hand, from the previous map document.`)
  console.log(`${lost.length} tagged items not found in the new drawing:`)
  console.log(lost.join('\n') || '  none')
}
console.log(`\n${noWebColour.size} line and badge colours with no web colour in scripts/import-map/web-colours.mts (kept as drawn):`)
console.log([...noWebColour].sort().map(c => `  ${c}`).join('\n') || '  none')
console.log(`\n${unmatched.length} place labels not matched to the dataset:`)
console.log(unmatched.join('\n') || '  none')
console.log(`\n${unplaced.length} dataset places with no matched label on the map:`)
console.log(unplaced.join('\n') || '  none')
