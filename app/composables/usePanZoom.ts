// Pan and zoom (spec, "Site"): pointer, wheel, pinch, double-tap and keyboard
// input on one element turned into a view of the drawing, limited to between
// whole-map and eight times whole-map, with the drawing kept on screen.
//
// The view is a rectangle of the drawing with the element's aspect ratio, in
// drawing coordinates, ready for the map renderer's `view` prop.
//
// Button, key and double-tap changes glide; under reduced motion they
// cross-fade instead. Drag, pinch and wheel follow the input directly.

import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import type { Ref } from 'vue'
import type { MapBox, Point } from '~~/shared/types/map-document'

/** Centre of the view in drawing coordinates, and zoom as a multiple of whole-map. */
export interface PanZoomState {
  center: Point
  zoom: number
}

export interface PanZoomOptions {
  /** The view to open with, given the element's width and height in CSS pixels. */
  start: (width: number, height: number) => PanZoomState
  /** Called once the element has a size and the start view is set. */
  onStart?: () => void
}

const MAX_ZOOM = 8
const STEP = 2 // zoom factor of a button, key or double-tap
const KEY_PAN = 0.2 // share of the element an arrow key pans
const GLIDE_MS = 320 // --duration-slow
const FADE_MS = 200 // --duration-base
const DRAG_THRESHOLD = 4 // px a pointer moves before a press becomes a drag
const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_SLOP = 24

// Approximates --ease-standard, cubic-bezier(0.2, 0, 0, 1).
const ease = (t: number) => 1 - (1 - t) ** 4

export function usePanZoom(target: Ref<HTMLElement | null>, box: MapBox, options: PanZoomOptions) {
  const size = ref({ width: 0, height: 0 })
  const state = shallowRef<PanZoomState>({ center: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, zoom: 1 })

  /** Pixels per drawing unit at whole-map. */
  const fit = () => Math.min(size.value.width / box.width, size.value.height / box.height) || 1

  function clamp(s: PanZoomState): PanZoomState {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, s.zoom))
    const scale = fit() * zoom
    const axis = (c: number, start: number, length: number, visible: number) => {
      if (visible >= length) return start + length / 2
      return Math.min(start + length - visible / 2, Math.max(start + visible / 2, c))
    }
    return {
      zoom,
      center: {
        x: axis(s.center.x, box.x, box.width, size.value.width / scale),
        y: axis(s.center.y, box.y, box.height, size.value.height / scale),
      },
    }
  }

  const view = computed<MapBox>(() => {
    const scale = fit() * state.value.zoom
    const width = (size.value.width || box.width) / scale
    const height = (size.value.height || box.height) / scale
    return { x: state.value.center.x - width / 2, y: state.value.center.y - height / 2, width, height }
  })

  // ---- Changing the view ----

  let frame = 0
  const stopGlide = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }

  function set(s: PanZoomState) {
    state.value = clamp(s)
  }

  /** Zoom by `factor` keeping the drawing point under `anchor` (element pixels) in place. */
  function zoomedAbout(s: PanZoomState, factor: number, anchor: Point): PanZoomState {
    const zoom = Math.min(MAX_ZOOM, Math.max(1, s.zoom * factor))
    const before = fit() * s.zoom
    const after = fit() * zoom
    const dx = anchor.x - size.value.width / 2
    const dy = anchor.y - size.value.height / 2
    return {
      zoom,
      center: {
        x: s.center.x + dx / before - dx / after,
        y: s.center.y + dy / before - dy / after,
      },
    }
  }

  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /** Move to `to` with a glide, or a cross-fade under reduced motion. */
  function go(to: PanZoomState) {
    stopGlide()
    const end = clamp(to)
    const from = state.value
    if (from.zoom === end.zoom && from.center.x === end.center.x && from.center.y === end.center.y) return
    if (reducedMotion()) {
      crossFade()
      state.value = end
      return
    }
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / GLIDE_MS)
      const k = ease(t)
      // Zoom moves evenly in log space; the centre follows the screen-space path.
      const zoom = from.zoom * (end.zoom / from.zoom) ** k
      const w = (1 / from.zoom - 1 / end.zoom) === 0 ? k : (1 / from.zoom - 1 / zoom) / (1 / from.zoom - 1 / end.zoom)
      set({
        zoom,
        center: {
          x: from.center.x + (end.center.x - from.center.x) * w,
          y: from.center.y + (end.center.y - from.center.y) * w,
        },
      })
      frame = t < 1 ? requestAnimationFrame(step) : 0
    }
    frame = requestAnimationFrame(step)
  }

  /** Lays a still copy of the current drawing over the element and fades it out. */
  function crossFade() {
    const el = target.value
    const svg = el?.querySelector('svg')
    if (!el || !svg) return
    el.querySelectorAll('[data-pan-zoom-fade]').forEach(n => n.remove())
    const copy = svg.cloneNode(true) as SVGSVGElement
    copy.setAttribute('data-pan-zoom-fade', '')
    copy.setAttribute('aria-hidden', 'true')
    Object.assign(copy.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' })
    el.appendChild(copy)
    copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, easing: 'linear' }).finished
      .finally(() => copy.remove())
  }

  const middle = () => ({ x: size.value.width / 2, y: size.value.height / 2 })
  const zoomIn = () => go(zoomedAbout(state.value, STEP, middle()))
  const zoomOut = () => go(zoomedAbout(state.value, 1 / STEP, middle()))
  const showWholeMap = () => go({ center: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, zoom: 1 })
  /**
   * Bring `area` (drawing coordinates) whole into view, centred on it,
   * zooming out only as far as it needs to fit and never zooming in. Does
   * nothing when it is already well inside the element.
   */
  function revealArea(area: MapBox, options: { instant?: boolean } = {}) {
    const margin = 32
    const scale = fit() * state.value.zoom
    const v = view.value
    const left = (area.x - v.x) * scale
    const top = (area.y - v.y) * scale
    const right = (area.x + area.width - v.x) * scale
    const bottom = (area.y + area.height - v.y) * scale
    if (left >= margin && right <= size.value.width - margin && top >= margin && bottom <= size.value.height - margin) return
    const room = { width: size.value.width - 2 * margin, height: size.value.height - 2 * margin }
    const fits = Math.min(
      area.width > 0 ? room.width / (area.width * fit()) : Infinity,
      area.height > 0 ? room.height / (area.height * fit()) : Infinity,
    )
    const to = { zoom: Math.min(state.value.zoom, fits), center: { x: area.x + area.width / 2, y: area.y + area.height / 2 } }
    if (options.instant) set(to)
    else go(to)
  }

  /** Bring `point` (drawing coordinates) into view at the current zoom. */
  const reveal = (point: Point, options: { instant?: boolean } = {}) =>
    revealArea({ x: point.x, y: point.y, width: 0, height: 0 }, options)

  /** Glide to show `area` (drawing coordinates) whole, with `margin` as a share of its size on each side. */
  function showArea(area: MapBox, margin = 0.1) {
    const width = Math.max(area.width * (1 + margin * 2), 1)
    const height = Math.max(area.height * (1 + margin * 2), 1)
    const zoom = Math.min(size.value.width / width, size.value.height / height) / fit()
    go({ center: { x: area.x + area.width / 2, y: area.y + area.height / 2 }, zoom })
  }

  const isWholeMap = computed(() => state.value.zoom <= 1)
  const isMaxZoom = computed(() => state.value.zoom >= MAX_ZOOM)

  // ---- Input ----

  const pointers = new Map<number, Point>()
  let press: { start: Point, dragging: boolean } | null = null
  let pinch: { distance: number, middle: Point } | null = null
  let lastTap: { time: number, at: Point } | null = null
  let suppressClick = false
  let lastPointerType = 'mouse'

  const local = (e: { clientX: number, clientY: number }): Point => {
    const r = target.value!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  function pinchOf(): { distance: number, middle: Point } {
    const [a, b] = [...pointers.values()] as [Point, Point]
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } }
  }

  function onPointerDown(e: PointerEvent) {
    lastPointerType = e.pointerType
    if (e.pointerType === 'mouse' && e.button !== 0) return
    stopGlide()
    pointers.set(e.pointerId, local(e))
    if (pointers.size === 1) {
      press = { start: local(e), dragging: false }
      suppressClick = false
    }
    else if (pointers.size === 2) {
      press = null
      pinch = pinchOf()
      suppressClick = true
    }
  }

  function onPointerMove(e: PointerEvent) {
    const previous = pointers.get(e.pointerId)
    if (!previous) return
    const at = local(e)
    pointers.set(e.pointerId, at)

    if (pointers.size >= 2 && pinch) {
      const now = pinchOf()
      let s = zoomedAbout(state.value, now.distance / pinch.distance, now.middle)
      const scale = fit() * s.zoom
      s = { zoom: s.zoom, center: { x: s.center.x - (now.middle.x - pinch.middle.x) / scale, y: s.center.y - (now.middle.y - pinch.middle.y) / scale } }
      set(s)
      pinch = now
      return
    }

    if (!press) return
    if (!press.dragging) {
      if (Math.hypot(at.x - press.start.x, at.y - press.start.y) < DRAG_THRESHOLD) return
      press.dragging = true
      suppressClick = true
      // Captured only once dragging, so a tap still reaches the element under it.
      target.value?.setPointerCapture(e.pointerId)
    }
    const scale = fit() * state.value.zoom
    set({ zoom: state.value.zoom, center: { x: state.value.center.x - (at.x - previous.x) / scale, y: state.value.center.y - (at.y - previous.y) / scale } })
  }

  function onPointerUp(e: PointerEvent) {
    if (!pointers.has(e.pointerId)) return
    const at = local(e)
    const wasTap = press !== null && !press.dragging && pointers.size === 1
    pointers.delete(e.pointerId)
    if (pointers.size < 2) pinch = null
    if (pointers.size === 1) {
      // One finger left after a pinch: carry on as a drag from where it is.
      press = { start: [...pointers.values()][0]!, dragging: true }
    }
    if (pointers.size === 0) press = null

    // Double-tap on touch and pen; a mouse uses the browser's double-click.
    if (!wasTap || e.pointerType === 'mouse') return
    const now = performance.now()
    if (lastTap && now - lastTap.time < DOUBLE_TAP_MS && Math.hypot(at.x - lastTap.at.x, at.y - lastTap.at.y) < DOUBLE_TAP_SLOP) {
      lastTap = null
      go(zoomedAbout(state.value, STEP, at))
    }
    else {
      lastTap = { time: now, at }
    }
  }

  function onPointerCancel(e: PointerEvent) {
    pointers.delete(e.pointerId)
    if (pointers.size < 2) pinch = null
    if (pointers.size === 0) press = null
  }

  function onClickCapture(e: MouseEvent) {
    if (!suppressClick) return
    suppressClick = false
    e.stopPropagation()
    e.preventDefault()
  }

  function onDoubleClick(e: MouseEvent) {
    e.preventDefault()
    if (lastPointerType !== 'mouse') return
    go(zoomedAbout(state.value, e.shiftKey ? 1 / STEP : STEP, local(e)))
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    stopGlide()
    const lines = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? size.value.height : 1
    // A trackpad pinch arrives as a wheel event with ctrlKey set.
    const rate = e.ctrlKey ? 0.01 : 0.002
    set(zoomedAbout(state.value, Math.exp(-e.deltaY * lines * rate), local(e)))
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const s = state.value
    const scale = fit() * s.zoom
    const panX = (size.value.width * KEY_PAN) / scale
    const panY = (size.value.height * KEY_PAN) / scale
    const moves: Record<string, () => void> = {
      ArrowLeft: () => go({ zoom: s.zoom, center: { x: s.center.x - panX, y: s.center.y } }),
      ArrowRight: () => go({ zoom: s.zoom, center: { x: s.center.x + panX, y: s.center.y } }),
      ArrowUp: () => go({ zoom: s.zoom, center: { x: s.center.x, y: s.center.y - panY } }),
      ArrowDown: () => go({ zoom: s.zoom, center: { x: s.center.x, y: s.center.y + panY } }),
      '+': zoomIn,
      '=': zoomIn,
      '-': zoomOut,
      '_': zoomOut,
    }
    const move = moves[e.key]
    if (!move) return
    e.preventDefault()
    move()
  }

  // ---- Size ----

  let observer: ResizeObserver | null = null
  let started = false

  function measure() {
    const el = target.value
    if (!el) return
    size.value = { width: el.clientWidth, height: el.clientHeight }
    if (!size.value.width || !size.value.height) return
    if (!started) {
      started = true
      set(options.start(size.value.width, size.value.height))
      options.onStart?.()
    }
    else {
      set(state.value)
    }
  }

  onMounted(() => {
    const el = target.value
    if (!el) return
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    el.addEventListener('pointercancel', onPointerCancel)
    el.addEventListener('click', onClickCapture, true)
    el.addEventListener('dblclick', onDoubleClick)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('keydown', onKeyDown)
    observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
  })

  onBeforeUnmount(() => {
    stopGlide()
    observer?.disconnect()
    const el = target.value
    if (!el) return
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerUp)
    el.removeEventListener('pointercancel', onPointerCancel)
    el.removeEventListener('click', onClickCapture, true)
    el.removeEventListener('dblclick', onDoubleClick)
    el.removeEventListener('wheel', onWheel)
    el.removeEventListener('keydown', onKeyDown)
  })

  return { view, zoomIn, zoomOut, showWholeMap, showArea, reveal, revealArea, isWholeMap, isMaxZoom }
}
