"use client"

import { useEffect, useRef } from "react"

const MAX_CLEAR = 6
const TIERS = 6
const FLOATS_PER_POINT = 12
const STRIDE = FLOATS_PER_POINT * 4
const STRIPES = 23

const FLOW_PERIOD = 150
const SCROLL_FLOW = 0.05
const BEND_PER_VH = 0.09
const DEFAULT_INK = 0.08
const CLEAR_PAD_PX = 72
const CLEAR_PAD_K = 0.3
const REDUCED_TIME = 36
const FPS_ACTIVE = 60
const FPS_IDLE = 30

const VERT = `
precision highp float;

attribute vec4 aPath;
attribute vec4 aGrain;
attribute vec4 aTone;

uniform vec2  uRes;
uniform float uDpr;
uniform float uFlow;
uniform float uTime;
uniform float uBend;
uniform float uIntensity;
uniform float uWeight;
uniform vec2  uShape;
uniform vec4  uClear[6];
uniform float uClearAmt[6];
uniform vec3  uTier[6];

varying vec3  vColor;
varying float vAlpha;

const float TAU = 6.28318531;
const float CLEAR_DEPTH = 0.84;

float ease(float u) {
  float c = clamp(u, 0.0, 1.0);
  return c * c * (3.0 - 2.0 * c);
}

void main() {
  float t = fract(aPath.x + uFlow * aPath.y);
  float w = uRes.x;
  float h = uRes.y;
  float over = 0.1;

  float x = (-over + t * (1.0 + 2.0 * over)) * w;

  float wave   = sin(TAU * (t * 0.92 + 0.58 + uBend));
  float ripple = sin(TAU * (t * 2.1 - uBend * 1.6 + 0.15 + uTime * 0.004));
  float amp = h * (uShape.y + 0.025 * sin(uTime * 0.05));
  float y = h * uShape.x - amp * wave - h * 0.045 * ripple - h * uShape.y * 1.1 * (t - 0.5);

  float band  = h * 0.15 * (0.5 + 0.5 * pow(max(abs(wave), 1e-4), 0.7));
  float swirl = sin(x * 0.0037 + uTime * 0.11) * cos(y * 0.0051 - uTime * 0.09)
              + 0.5 * sin(x * 0.0091 - y * 0.0068 + uTime * 0.07);

  y += aPath.z * band
     + swirl * band * 0.2
     + aGrain.z
     + aGrain.w * sin(aTone.y * 1.7 + uTime * 0.5);
  x += aGrain.y;

  float edge    = h * 0.05;
  float shimmer = 0.86 + 0.14 * sin(aTone.y + uTime * 0.8);
  float ink = aPath.w * uWeight * shimmer * ease(y / edge) * ease((h - y) / edge);

  for (int i = 0; i < 6; i++) {
    vec4 zone   = uClear[i];
    float reach = length((vec2(x, y) - zone.xy) / max(zone.zw, vec2(1.0)));
    float veil  = 1.0 - smoothstep(0.2, 1.0, reach);
    ink *= 1.0 - uClearAmt[i] * CLEAR_DEPTH * veil * veil * (3.0 - 2.0 * veil);
  }
  ink *= uIntensity;

  float warmth = ease((t - 0.3) / 0.55) * (0.6 + 0.4 * aTone.z);

  gl_Position  = vec4(x / w * 2.0 - 1.0, 1.0 - y / h * 2.0, 0.0, 1.0);
  float px     = aGrain.x * uDpr;
  float size   = max(1.6, px);
  gl_PointSize = size;
  vColor = mix(uTier[int(aTone.x)], uTier[int(aTone.w)], warmth);
  vAlpha = min(1.0, ink) * clamp((px * px) / (size * size), 0.4, 1.0);
}
`

const FRAG = `
precision mediump float;
varying vec3  vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float a = vAlpha * (1.0 - smoothstep(0.26, 0.5, d));
  gl_FragColor = vec4(vColor * a, a);
}
`

function parseCssColorToRgb(colorStr: string): [number, number, number] | null {
  if (!colorStr) return null
  const canvas = document.createElement("canvas")
  canvas.width = 1
  canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = colorStr
  ctx.fillRect(0, 0, 1, 1)
  const imgData = ctx.getImageData(0, 0, 1, 1).data
  return [imgData[0] / 255, imgData[1] / 255, imgData[2] / 255]
}

function mixRgb(c1: [number, number, number], c2: [number, number, number], factor: number): [number, number, number] {
  return [
    c1[0] + (c2[0] - c1[0]) * factor,
    c1[1] + (c2[1] - c1[1]) * factor,
    c1[2] + (c2[2] - c1[2]) * factor,
  ]
}

function buildPaletteTiers(isDark: boolean): Float32Array {
  const root = document.documentElement
  const computed = getComputedStyle(root)
  const primaryStr = computed.getPropertyValue("--primary").trim()
  const foregroundStr = computed.getPropertyValue("--foreground").trim()
  const mutedForegroundStr = computed.getPropertyValue("--muted-foreground").trim()

  const defaultPrimary: [number, number, number] = isDark ? [0.65, 0.45, 0.95] : [0.55, 0.25, 0.85]
  const defaultFg: [number, number, number] = isDark ? [0.95, 0.95, 0.95] : [0.15, 0.15, 0.18]
  const defaultMuted: [number, number, number] = isDark ? [0.7, 0.72, 0.75] : [0.5, 0.52, 0.55]

  const primary = parseCssColorToRgb(primaryStr) ?? defaultPrimary
  const foreground = parseCssColorToRgb(foregroundStr) ?? defaultFg
  const muted = parseCssColorToRgb(mutedForegroundStr) ?? defaultMuted

  const tiers: [number, number, number][] = [
    primary,
    mixRgb(primary, muted, 0.4),
    mixRgb(primary, foreground, 0.3),
    muted,
    mixRgb(primary, [0.98, 0.7, 0.55], isDark ? 0.45 : 0.6),
    mixRgb(primary, [0.95, 0.55, 0.45], isDark ? 0.4 : 0.55),
  ]

  const pal = new Float32Array(3 * TIERS)
  tiers.forEach((c, i) => {
    pal[3 * i] = c[0]
    pal[3 * i + 1] = c[1]
    pal[3 * i + 2] = c[2]
  })
  return pal
}

const gauss = () => {
  const u = Math.max(Math.random(), 1e-6)
  const v = Math.random()
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function particleCount(w: number, h: number): number {
  const density = w < 768 ? 0.11 : 0.15
  return Math.round(Math.min(240000, Math.max(26000, w * h * density)))
}

function buildParticles(n: number): Float32Array {
  const buf = new Float32Array(n * FLOATS_PER_POINT)
  for (let i = 0; i < n; i++) {
    const kind = Math.random()
    let lateral: number
    let alpha = rand(0.22, 0.66)
    if (kind < 0.06) {
      lateral = 1.15 * gauss()
      alpha *= 0.6
    } else if (kind < 0.4) {
      lateral = 0.38 * gauss()
    } else {
      lateral = (Math.floor(Math.random() * STRIPES) / (STRIPES - 1)) * 2 - 1 + 0.016 * gauss()
    }
    alpha *= Math.exp(-lateral * lateral * 1.35)

    const o = i * FLOATS_PER_POINT
    buf[o + 0] = Math.random()
    buf[o + 1] = rand(0.82, 1.18)
    buf[o + 2] = lateral
    buf[o + 3] = alpha
    buf[o + 4] = rand(0.75, 2.1)
    buf[o + 5] = 1.4 * gauss()
    buf[o + 6] = 1.4 * gauss()
    buf[o + 7] = kind < 0.06 ? rand(2, 9) : rand(0, 2.5)
    buf[o + 8] = Math.floor(4 * Math.random())
    buf[o + 9] = Math.random() * Math.PI * 2
    buf[o + 10] = Math.random()
    buf[o + 11] = 4 + Math.floor(2 * Math.random())
  }
  return buf
}

interface UniformLocations {
  res: WebGLUniformLocation | null
  dpr: WebGLUniformLocation | null
  flow: WebGLUniformLocation | null
  time: WebGLUniformLocation | null
  bend: WebGLUniformLocation | null
  intensity: WebGLUniformLocation | null
  weight: WebGLUniformLocation | null
  shape: WebGLUniformLocation | null
  clear: WebGLUniformLocation | null
  clearAmt: WebGLUniformLocation | null
  tier: WebGLUniformLocation | null
}

interface DitherState {
  flow: number
  time: number
  bend: number
  intensity: number
  clear: Float32Array
  clearAmount: Float32Array
}

function createDitherField(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    powerPreference: "low-power",
  })
  if (!gl) return null

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
  }

  const vs = compile(gl.VERTEX_SHADER, VERT)
  const fs = compile(gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null

  const prog = gl.createProgram()
  if (!prog) return null
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)

  const aPath = gl.getAttribLocation(prog, "aPath")
  const aGrain = gl.getAttribLocation(prog, "aGrain")
  const aTone = gl.getAttribLocation(prog, "aTone")

  const u: UniformLocations = {
    res: gl.getUniformLocation(prog, "uRes"),
    dpr: gl.getUniformLocation(prog, "uDpr"),
    flow: gl.getUniformLocation(prog, "uFlow"),
    time: gl.getUniformLocation(prog, "uTime"),
    bend: gl.getUniformLocation(prog, "uBend"),
    intensity: gl.getUniformLocation(prog, "uIntensity"),
    weight: gl.getUniformLocation(prog, "uWeight"),
    shape: gl.getUniformLocation(prog, "uShape"),
    clear: gl.getUniformLocation(prog, "uClear[0]"),
    clearAmt: gl.getUniformLocation(prog, "uClearAmt[0]"),
    tier: gl.getUniformLocation(prog, "uTier[0]"),
  }

  const vbo = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  if (aPath >= 0) gl.enableVertexAttribArray(aPath)
  if (aGrain >= 0) gl.enableVertexAttribArray(aGrain)
  if (aTone >= 0) gl.enableVertexAttribArray(aTone)

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)

  let count = 0

  function ensureParticles(w: number, h: number) {
    if (!gl) return
    const n = particleCount(w, h)
    if (count > 0 && Math.abs(n - count) < 0.15 * count) return
    count = n
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
    gl.bufferData(gl.ARRAY_BUFFER, buildParticles(n), gl.STATIC_DRAW)
    if (aPath >= 0) gl.vertexAttribPointer(aPath, 4, gl.FLOAT, false, STRIDE, 0)
    if (aGrain >= 0) gl.vertexAttribPointer(aGrain, 4, gl.FLOAT, false, STRIDE, 16)
    if (aTone >= 0) gl.vertexAttribPointer(aTone, 4, gl.FLOAT, false, STRIDE, 32)
  }

  function setDark(dark: boolean) {
    if (!gl) return
    const pal = buildPaletteTiers(dark)
    gl.uniform3fv(u.tier, pal)
    gl.uniform1f(u.weight, dark ? 0.95 : 1.55)
  }

  return {
    resize(w: number, h: number, dpr: number) {
      if (!gl) return
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(u.res, w, h)
      gl.uniform1f(u.dpr, dpr)
      const portrait = h > 1.1 * w
      gl.uniform2f(u.shape, portrait ? 0.82 : 0.6, portrait ? 0.09 : 0.2)
      ensureParticles(w, h)
    },
    setDark,
    draw(s: DitherState) {
      if (!gl) return
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (s.intensity <= 0.001 || count === 0) return
      gl.uniform1f(u.flow, s.flow)
      gl.uniform1f(u.time, s.time)
      gl.uniform1f(u.bend, s.bend)
      gl.uniform1f(u.intensity, s.intensity)
      gl.uniform4fv(u.clear, s.clear)
      gl.uniform1fv(u.clearAmt, s.clearAmount)
      gl.drawArrays(gl.POINTS, 0, count)
    },
    dispose() {
      if (!gl) return
      gl.deleteBuffer(vbo)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    },
  }
}

function sectionIntensity(vh: number): number {
  let covered = 0
  let sum = 0
  const sections = document.querySelectorAll("[data-dither]")
  sections.forEach((el) => {
    const htmlEl = el as HTMLElement
    const r = htmlEl.getBoundingClientRect()
    const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0)
    if (visible <= 0) return
    const f = visible / vh
    covered += f
    sum += f * Number(htmlEl.dataset.dither ?? DEFAULT_INK)
  })
  return covered === 0 ? DEFAULT_INK : covered >= 1 ? sum / covered : sum + DEFAULT_INK * (1 - covered)
}

function collectClearZones(state: DitherState, vh: number) {
  let i = 0
  const clearEls = document.querySelectorAll("[data-dither-clear]")
  for (const el of clearEls) {
    if (i >= MAX_CLEAR) break
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    const hw = r.width / 2
    const hh = r.height / 2
    const pad = CLEAR_PAD_PX + CLEAR_PAD_K * Math.max(hw, hh)
    const ry = hh + pad
    const cy = r.top + hh
    if (cy + ry < 0 || cy - ry > vh) continue
    state.clear.set([r.left + hw, cy, hw + pad, ry], 4 * i)
    state.clearAmount[i] = 1
    i++
  }
  state.clearAmount.fill(0, i)
}

const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * Math.min(1, rate * dt)

export function ParticleWaveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const field = createDitherField(canvas)
    if (!field) return
    const activeField = field

    const root = document.documentElement
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reduceMotion = mediaQuery.matches

    let vw = window.innerWidth
    let vh = window.innerHeight
    let lastY = window.scrollY
    let lastT = performance.now()
    let raf = 0
    let isHidden = document.hidden

    const s: DitherState = {
      flow: Math.random(),
      time: reduceMotion ? REDUCED_TIME : 0,
      bend: (window.scrollY / Math.max(vh, 1)) * BEND_PER_VH,
      intensity: 0,
      clear: new Float32Array(4 * MAX_CLEAR),
      clearAmount: new Float32Array(MAX_CLEAR),
    }

    const resize = () => {
      vw = window.innerWidth
      vh = window.innerHeight
      activeField.resize(vw, vh, Math.min(window.devicePixelRatio || 1, 2))
    }

    const syncTheme = () => {
      activeField.setDark(root.classList.contains("dark"))
      if (reduceMotion) drawStatic()
    }

    const drawStatic = () => {
      s.bend = (window.scrollY / Math.max(vh, 1)) * BEND_PER_VH
      s.intensity = sectionIntensity(vh)
      collectClearZones(s, vh)
      activeField.draw(s)
    }

    resize()
    syncTheme()

    const mo = new MutationObserver(syncTheme)
    mo.observe(root, { attributes: true, attributeFilter: ["class"] })

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reduceMotion = e.matches
      if (reduceMotion) {
        cancelAnimationFrame(raf)
        drawStatic()
      } else {
        lastT = performance.now()
        startLoop()
      }
    }
    mediaQuery.addEventListener("change", handleMotionChange)

    const onVisibilityChange = () => {
      isHidden = document.hidden
      if (!isHidden && !reduceMotion) {
        lastT = performance.now()
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange)

    const onResize = () => {
      resize()
      if (reduceMotion) drawStatic()
    }
    window.addEventListener("resize", onResize)

    const onScrollStatic = () => {
      if (reduceMotion) drawStatic()
    }
    window.addEventListener("scroll", onScrollStatic, { passive: true })

    let contextLost = false
    const onContextLost = (e: Event) => {
      e.preventDefault()
      contextLost = true
      cancelAnimationFrame(raf)
    }
    canvas.addEventListener("webglcontextlost", onContextLost)

    function loop(now: number) {
      raf = requestAnimationFrame(loop)
      if (isHidden || contextLost) return

      const y = window.scrollY
      const minInterval = 1000 / (y === lastY ? FPS_IDLE : FPS_ACTIVE) - 1
      if (now - lastT < minInterval) return

      const dt = Math.min((now - lastT) / 1000, 0.1)
      lastT = now
      const dy = Math.abs(y - lastY)
      lastY = y

      s.time += dt
      s.flow += dt / FLOW_PERIOD + (dy / Math.max(vh, 1)) * SCROLL_FLOW
      s.bend = damp(s.bend, (y / Math.max(vh, 1)) * BEND_PER_VH, 3, dt)
      s.intensity = damp(s.intensity, sectionIntensity(vh), 2.4, dt)
      collectClearZones(s, vh)
      activeField.draw(s)
    }

    function startLoop() {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(loop)
    }

    if (reduceMotion) {
      drawStatic()
    } else {
      startLoop()
    }

    return () => {
      cancelAnimationFrame(raf)
      mo.disconnect()
      mediaQuery.removeEventListener("change", handleMotionChange)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener("resize", onResize)
      window.removeEventListener("scroll", onScrollStatic)
      canvas.removeEventListener("webglcontextlost", onContextLost)
      activeField.dispose()
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-1000"
        style={{
          animation: "particle-canvas-fade 1.8s cubic-bezier(0.22, 1, 0.36, 1) 0.15s forwards",
        }}
      />
      <style>{`
        @keyframes particle-canvas-fade {
          to { opacity: 1; }
        }
      `}</style>
    </div>
  )
}
