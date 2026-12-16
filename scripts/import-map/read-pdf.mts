// Reads one page of a PDF into flat lists of painted paths and text runs,
// each tagged with the optional content group (Illustrator layer) it sits in.
// Coordinates are page points with y pointing down, as in SVG.

import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

type Matrix = [number, number, number, number, number, number]

export interface PdfPath {
  kind: 'path'
  layer: string
  order: number
  /** Absolute SVG path data, page coordinates, y down. */
  d: string
  /** Each subpath as a flat list of on-curve and control points [x0, y0, x1, y1, ...]. */
  points: number[][]
  closed: boolean
  fill?: string
  stroke?: string
  strokeWidth?: number
  dash?: number[]
  evenOdd?: boolean
  opacity?: number
  bbox: [number, number, number, number]
}

export interface PdfTextRun {
  kind: 'text'
  layer: string
  order: number
  /** Index of the text object (one per BT ... ET block). */
  block: number
  /** Index of the text matrix inside the block (one per Tm). */
  object: number
  text: string
  /** PostScript font name without the subset prefix, e.g. "MyriadPro-BoldCond". */
  font: string
  /** Em height in page points. */
  size: number
  /** Horizontal scale of the glyphs relative to their height (1 = normal). */
  scaleX: number
  /** Clockwise rotation in degrees, SVG convention. */
  angle: number
  /** Letter spacing (Tc) in page points. */
  letterSpacing: number
  /** Baseline origin of the first glyph. */
  x: number
  y: number
  /** Baseline end point after the last glyph. */
  endX: number
  endY: number
  fill: string
}

export interface PdfPage {
  width: number
  height: number
  /** Layer id to layer name, in document order. */
  layers: Record<string, string>
  paths: PdfPath[]
  texts: PdfTextRun[]
  /** Painted images, per layer: the import does not carry them, so they are only counted. */
  images: { layer: string, name: string }[]
}

const round = (n: number) => Math.round(n * 100) / 100

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[1] * n[2],
    m[0] * n[1] + m[1] * n[3],
    m[2] * n[0] + m[3] * n[2],
    m[2] * n[1] + m[3] * n[3],
    m[4] * n[0] + m[5] * n[2] + n[4],
    m[4] * n[1] + m[5] * n[3] + n[5],
  ]
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
}

interface GraphicsState {
  ctm: Matrix
  fill: string
  stroke: string
  lineWidth: number
  dash: number[]
  fillAlpha: number
  strokeAlpha: number
  font: string
  fontSize: number
  charSpacing: number
  wordSpacing: number
  hScale: number
  leading: number
  rise: number
}

export async function readPdfPage(file: string): Promise<PdfPage> {
  // pdfjs-dist's legacy build runs in Node without a canvas.
  const require = createRequire(import.meta.url)
  const pdfjs = await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs'))
  const OPS = pdfjs.OPS
  const data = new Uint8Array(readFileSync(file))
  const loading = pdfjs.getDocument({ data, verbosity: 0, fontExtraProperties: true, isEvalSupported: false })
  const doc = await loading.promise
  const page = await doc.getPage(1)
  const [, , width, height] = page.view as [number, number, number, number]
  const ops = await page.getOperatorList()

  const layers: Record<string, string> = {}
  const config = await doc.getOptionalContentConfig()
  for (const [id, group] of config) layers[id] = group.name

  const fontNames = new Map<string, string>()
  const fontName = (id: string) => {
    if (!fontNames.has(id)) {
      const f = page.commonObjs.get(id)
      fontNames.set(id, String(f.name ?? id).replace(/^[A-Z]{6}\+/, ''))
    }
    return fontNames.get(id)!
  }

  // Flip to y down.
  const flip: Matrix = [1, 0, 0, -1, 0, height]

  let gs: GraphicsState = {
    ctm: [1, 0, 0, 1, 0, 0], fill: '#000000', stroke: '#000000', lineWidth: 1, dash: [],
    fillAlpha: 1, strokeAlpha: 1, font: '', fontSize: 0, charSpacing: 0, wordSpacing: 0, hScale: 1, leading: 0, rise: 0,
  }
  const stack: GraphicsState[] = []
  const layerStack: string[] = []
  let tm: Matrix = [1, 0, 0, 1, 0, 0]
  let lm: Matrix = [1, 0, 0, 1, 0, 0]
  let block = -1
  let object = -1

  const paths: PdfPath[] = []
  const texts: PdfTextRun[] = []
  const images: { layer: string, name: string }[] = []
  const currentLayer = () => {
    for (let i = layerStack.length - 1; i >= 0; i--) if (layerStack[i]) return layerStack[i]!
    return ''
  }

  const scaleOf = (m: Matrix) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))

  // Emits one text run per word: runs are split at spaces so that words in
  // separate places (two badges set as one line, say) can be told apart.
  const showGlyphs = (glyphs: unknown[]) => {
    const fs = gs.fontSize
    const th = gs.hScale
    const renderMatrix = () => multiply(multiply([fs * th, 0, 0, fs, 0, gs.rise], tm), multiply(gs.ctm, flip))
    let text = ''
    let start = renderMatrix()
    const flush = () => {
      if (!text) return
      const end = renderMatrix()
      // Lengths of the text space's unit vectors in page space.
      const xLen = Math.hypot(start[0], start[1])
      const yLen = Math.hypot(start[2], start[3])
      texts.push({
        kind: 'text',
        layer: currentLayer(),
        order: texts.length + paths.length,
        block,
        object,
        // The source fonts map the fj ligature to U+001F; spell it out, and
        // spell out typographic ligatures such as "ﬂ".
        text: text.replace(/\u001f/g, 'fj').replace(/[\ufb00-\ufb06]/g, c => c.normalize('NFKC')),
        font: fontName(gs.font),
        size: round(yLen),
        scaleX: Math.round((xLen / yLen) * 1000) / 1000,
        angle: round((Math.atan2(start[1], start[0]) * 180) / Math.PI),
        letterSpacing: fs ? round((gs.charSpacing * xLen) / fs) : 0,
        x: round(start[4]),
        y: round(start[5]),
        endX: round(end[4]),
        endY: round(end[5]),
        fill: gs.fill,
      })
      text = ''
    }
    for (const g of glyphs) {
      if (typeof g === 'number') {
        tm = multiply([1, 0, 0, 1, (-g / 1000) * fs * th, 0], tm)
        continue
      }
      const glyph = g as { unicode: string, width: number, isSpace: boolean }
      if (glyph.isSpace || glyph.unicode === ' ') flush()
      else {
        if (!text) start = renderMatrix()
        text += glyph.unicode
      }
      const advance = ((glyph.width / 1000) * fs + gs.charSpacing + (glyph.isSpace ? gs.wordSpacing : 0)) * th
      tm = multiply([1, 0, 0, 1, advance, 0], tm)
    }
    flush()
  }

  const fn = ops.fnArray as number[]
  const args = ops.argsArray as any[]
  for (let i = 0; i < fn.length; i++) {
    const op = fn[i]
    const a = args[i]
    switch (op) {
      case OPS.beginMarkedContentProps:
        layerStack.push(a[0] === 'OC' && a[1]?.type === 'OCG' ? a[1].id : '')
        break
      case OPS.beginMarkedContent:
        layerStack.push('')
        break
      case OPS.endMarkedContent:
        layerStack.pop()
        break
      case OPS.save:
        stack.push({ ...gs, dash: [...gs.dash] })
        break
      case OPS.restore:
        if (stack.length) gs = stack.pop()!
        break
      case OPS.transform:
        gs.ctm = multiply(a as Matrix, gs.ctm)
        break
      case OPS.paintFormXObjectBegin:
        stack.push({ ...gs, dash: [...gs.dash] })
        if (a[0]) gs.ctm = multiply(a[0] as Matrix, gs.ctm)
        break
      case OPS.paintFormXObjectEnd:
        if (stack.length) gs = stack.pop()!
        break
      case OPS.setFillRGBColor:
        gs.fill = a[0]
        break
      case OPS.setStrokeRGBColor:
        gs.stroke = a[0]
        break
      case OPS.setLineWidth:
        gs.lineWidth = a[0]
        break
      case OPS.setDash:
        gs.dash = [...(a[0] as number[])]
        break
      case OPS.setGState:
        for (const [key, value] of a[0] as [string, any][]) {
          if (key === 'LW') gs.lineWidth = value
          else if (key === 'ca') gs.fillAlpha = value
          else if (key === 'CA') gs.strokeAlpha = value
          else if (key === 'D') gs.dash = [...value[0]]
          else if (key === 'Font') { gs.font = value[0]; gs.fontSize = value[1] }
        }
        break
      case OPS.constructPath: {
        const paint = a[0] as number
        if (paint === OPS.endPath) break // clipping path, not painted
        const m = multiply(gs.ctm, flip)
        const raw = a[1][0] as ArrayLike<number> | null
        if (!raw) break
        let d = ''
        const subpaths: number[][] = []
        let current: number[] = []
        let closed = false
        const pt = (x: number, y: number) => {
          const [px, py] = apply(m, x, y)
          current.push(round(px), round(py))
          return `${round(px)} ${round(py)}`
        }
        for (let j = 0; j < raw.length;) {
          switch (raw[j++]) {
            case 0:
              if (current.length) subpaths.push(current)
              current = []
              d += `M${pt(raw[j++]!, raw[j++]!)}`
              break
            case 1:
              d += `L${pt(raw[j++]!, raw[j++]!)}`
              break
            case 2:
              d += `C${pt(raw[j++]!, raw[j++]!)} ${pt(raw[j++]!, raw[j++]!)} ${pt(raw[j++]!, raw[j++]!)}`
              break
            case 3:
              d += `Q${pt(raw[j++]!, raw[j++]!)} ${pt(raw[j++]!, raw[j++]!)}`
              break
            case 4:
              d += 'Z'
              closed = true
              break
          }
        }
        if (current.length) subpaths.push(current)
        const all = subpaths.flat()
        const xs = all.filter((_, k) => k % 2 === 0)
        const ys = all.filter((_, k) => k % 2 === 1)
        const fills = [OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint)
        const strokes = [OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint)
        if ([OPS.closeStroke, OPS.closeFillStroke, OPS.closeEOFillStroke].includes(paint) && !d.endsWith('Z')) {
          d += 'Z'
          closed = true
        }
        const scale = scaleOf(gs.ctm)
        const path: PdfPath = {
          kind: 'path',
          layer: currentLayer(),
          order: texts.length + paths.length,
          d,
          points: subpaths,
          closed,
          bbox: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
        }
        if (fills) path.fill = gs.fill
        if (strokes) {
          path.stroke = gs.stroke
          path.strokeWidth = round(gs.lineWidth * scale)
          if (gs.dash.length) path.dash = gs.dash.map(n => round(n * scale))
        }
        if ([OPS.eoFill, OPS.eoFillStroke, OPS.closeEOFillStroke].includes(paint)) path.evenOdd = true
        const alpha = fills ? gs.fillAlpha : gs.strokeAlpha
        if (alpha !== 1) path.opacity = alpha
        paths.push(path)
        break
      }
      case OPS.paintImageXObject:
        images.push({ layer: currentLayer(), name: a[0] })
        break
      case OPS.beginText:
        tm = [1, 0, 0, 1, 0, 0]
        lm = [1, 0, 0, 1, 0, 0]
        block++
        object = -1
        break
      case OPS.setFont:
        gs.font = a[0]
        gs.fontSize = a[1]
        break
      case OPS.setCharSpacing:
        gs.charSpacing = a[0]
        break
      case OPS.setWordSpacing:
        gs.wordSpacing = a[0]
        break
      case OPS.setHScale:
        gs.hScale = a[0] / 100
        break
      case OPS.setLeading:
        gs.leading = a[0]
        break
      case OPS.setTextRise:
        gs.rise = a[0]
        break
      case OPS.setTextMatrix:
        tm = [...(Array.isArray(a[0]) || ArrayBuffer.isView(a[0]) ? a[0] : a)] as Matrix
        lm = [...tm] as Matrix
        object++
        break
      case OPS.moveText:
        lm = multiply([1, 0, 0, 1, a[0], a[1]], lm)
        tm = [...lm] as Matrix
        break
      case OPS.setLeadingMoveText:
        gs.leading = -a[1]
        lm = multiply([1, 0, 0, 1, a[0], a[1]], lm)
        tm = [...lm] as Matrix
        break
      case OPS.nextLine:
        lm = multiply([1, 0, 0, 1, 0, -gs.leading], lm)
        tm = [...lm] as Matrix
        break
      case OPS.showText:
      case OPS.showSpacedText:
        showGlyphs(a[0])
        break
      case OPS.nextLineShowText:
        lm = multiply([1, 0, 0, 1, 0, -gs.leading], lm)
        tm = [...lm] as Matrix
        showGlyphs(a[0])
        break
      case OPS.nextLineSetSpacingShowText:
        gs.wordSpacing = a[0]
        gs.charSpacing = a[1]
        lm = multiply([1, 0, 0, 1, 0, -gs.leading], lm)
        tm = [...lm] as Matrix
        showGlyphs(a[2])
        break
    }
  }

  await loading.destroy()
  return { width: round(width), height: round(height), layers, paths, texts, images }
}
