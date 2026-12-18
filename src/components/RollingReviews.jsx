import { useEffect, useRef } from 'react'

const REVIEWS = [
  {
    quote: 'Hackstreet rebuilt our platform in weeks — clean, fast, and ready to scale.',
    name: 'Amara Okonkwo',
    role: 'COO, Meridian Savings',
    accent: '#d5b777',
  },
  {
    quote: 'They treat product and engineering as one craft. Our launch finally felt intentional.',
    name: 'Jordan Ellis',
    role: 'Founder, Flowpay',
    accent: '#7eb6ff',
  },
  {
    quote: 'From first workshop to production cloud, the team stayed sharp and accountable.',
    name: 'Priya Raman',
    role: 'CTO, Relay',
    accent: '#9ad7b4',
  },
  {
    quote: 'Rare partner who understands brand, UX, and infrastructure without dropping any of them.',
    name: 'Marcus Chen',
    role: 'Head of Product, Northline',
    accent: '#e1c894',
  },
  {
    quote: 'Delivery was calm under pressure. We shipped on time with room to grow.',
    name: 'Sofia Martins',
    role: 'VP Digital, Atlas Retail',
    accent: '#f0a87a',
  },
  {
    quote: 'The dashboard work alone paid for itself. Clients notice the difference immediately.',
    name: 'David Njoroge',
    role: 'Managing Partner, Mo-Shakers',
    accent: '#c9b4ff',
  },
  {
    quote: 'Thoughtful process, senior taste, and code we can actually maintain.',
    name: 'Elena Vogt',
    role: 'Engineering Lead, Cobalt',
    accent: '#7fd4c8',
  },
  {
    quote: 'They elevated our brand online without slowing the business behind it.',
    name: 'James Adeyemi',
    role: 'CEO, Harbor & Co.',
    accent: '#d5b777',
  },
]

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const STRIP_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform sampler2D uTex2;
uniform sampler2D uTex3;
uniform sampler2D uTex4;
uniform sampler2D uTex5;
uniform sampler2D uTex6;
uniform sampler2D uTex7;
uniform vec2 uResolution;
uniform float uTime;

vec4 sampleSlot(int i, vec2 uv) {
  if (i == 0) return texture(uTex0, uv);
  if (i == 1) return texture(uTex1, uv);
  if (i == 2) return texture(uTex2, uv);
  if (i == 3) return texture(uTex3, uv);
  if (i == 4) return texture(uTex4, uv);
  if (i == 5) return texture(uTex5, uv);
  if (i == 6) return texture(uTex6, uv);
  return texture(uTex7, uv);
}

void main() {
  // Exact Unicorn scene frame (1440×900) + texture aspect (~1395×871)
  float aspect = 1440.0 / 900.0;
  float texAspect = 1395.0 / 871.0;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);

  // galleryHeight 0.30 → mix(0.1, 0.8, 0.30) = 0.31 (baked Unicorn value)
  float galleryH = mix(0.1, 0.8, 0.30);
  float gap = mix(0.01, 0.2, 0.0);
  float centerY = (0.5366487540956302 - 0.5) + (0.27 - 0.5);
  p.y -= centerY;

  float w[8];
  float totalW = 0.0;
  for (int i = 0; i < 8; i++) {
    w[i] = texAspect * galleryH;
    totalW += w[i] + gap;
  }

  // speed 0.16 baked as continuous scroll
  float scrollX = uTime * 0.015;
  float localX = mod(p.x + scrollX, totalW);

  vec4 gallery = vec4(0.0);
  float cumulative = 0.0;
  for (int i = 0; i < 8; i++) {
    float itemW = w[i];
    float nextX = cumulative + itemW + gap;
    vec2 cardP = vec2(localX - (cumulative + itemW * 0.5), p.y);
    if (cardP.x > totalW * 0.5) cardP.x -= totalW;
    if (cardP.x < -totalW * 0.5) cardP.x += totalW;
    vec2 halfSize = vec2(itemW, galleryH) * 0.5;
    vec2 q = abs(cardP) - halfSize;
    float d = max(q.x, q.y);
    if (d < 0.01) {
      vec2 cardUV = cardP / vec2(itemW, galleryH) + 0.5;
      vec4 texColor = sampleSlot(i, cardUV);
      float mask = 1.0 - smoothstep(-0.001, 0.001, d);
      gallery = mix(gallery, vec4(texColor.rgb, 1.0), mask);
    }
    cumulative = nextX;
  }

  fragColor = vec4(gallery.rgb, gallery.a);
}`

const POST_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform float uBypass;

float easeInOutCubic(float t) {
  return t < 0.5 ? 4.0 * t * t * t : (t - 1.0) * (2.0 * t - 2.0) * (2.0 * t - 2.0) + 1.0;
}

vec2 rotate(vec2 v, float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return vec2(v.x * c - v.y * s, v.x * s + v.y * c);
}

vec2 stretchUV(vec2 uv) {
  float angle = (-0.2484 - 0.25) * -6.28318530718;
  float stretchX = 0.0;
  float stretchY = 4.0;
  vec2 pos = vec2(0.49345996851677604, 0.2018825416097877);
  vec2 offset = uv - pos;
  vec2 rotated = rotate(offset, -angle);
  float intensity = abs(rotated.x);
  float eased = easeInOutCubic(intensity);
  vec2 stretched = rotated;
  stretched.x = sign(rotated.x) * intensity / (1.0 + stretchX * eased);
  stretched.y = rotated.y / (1.0 + stretchY * eased * eased);
  return pos + rotate(stretched, angle);
}

vec3 chroma(vec3 color, vec2 uv, vec2 st, float amount) {
  vec2 offset = normalize(uv - 0.5) * amount / vec2(uResolution.x / uResolution.y, 1.0);
  float r = texture(uTexture, st - offset).r;
  float b = texture(uTexture, st + offset).b;
  return vec3(r, color.g, b);
}

vec2 pixelateUV(vec2 uv, float bypass) {
  vec2 pos = vec2(0.5);
  float aspect = uResolution.x / uResolution.y;
  float gridSize = (0.32 + 0.01) * 0.083;
  float baseGrid = 1.0 / gridSize;
  vec2 cellSize = vec2(1.0 / (baseGrid * aspect), 1.0 / baseGrid) * mix(aspect, 1.0 / aspect, 0.5);
  float skew = (1.0 - 0.5) * 4.0;
  cellSize *= vec2(1.0 + max(skew, 0.0), 1.0 + max(-skew, 0.0));
  vec2 offsetUv = uv - pos;
  vec2 cell = floor(offsetUv / cellSize);
  float rnd = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  if (rnd < bypass) return uv;
  vec2 cellCenter = (cell + 0.5) * cellSize + pos;
  return cellCenter;
}

void main() {
  vec2 uv = vUv;
  vec2 st = stretchUV(uv);
  st = pixelateUV(st, uBypass);
  vec4 color = texture(uTexture, st);
  color.rgb = chroma(color.rgb, uv, st, length(st - uv) * 0.05 * 1.55);
  fragColor = color;
}`

function createShader(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(info || 'Shader compile failed')
  }
  return shader
}

function createProgram(gl, vertSrc, fragSrc) {
  const program = gl.createProgram()
  const vs = createShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'Program link failed')
  }
  return program
}

function createReviewTexture(gl, review, index) {
  // Match Unicorn rolling-strip texture aspect (~1395×871 ≈ 1.60)
  const width = 1395
  const height = 871
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  const grad = ctx.createLinearGradient(0, 0, width, height)
  grad.addColorStop(0, '#12306a')
  grad.addColorStop(0.55, '#0e2858')
  grad.addColorStop(1, '#081933')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, width, height)

  ctx.fillStyle = `${review.accent}22`
  ctx.beginPath()
  ctx.arc(width - 140, 140, 200, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(245,244,238,0.14)'
  ctx.lineWidth = 2
  ctx.strokeRect(36, 36, width - 72, height - 72)

  ctx.fillStyle = review.accent
  ctx.beginPath()
  ctx.arc(86, 92, 9, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(245,244,238,0.55)'
  ctx.font = '600 24px Manrope, system-ui, sans-serif'
  ctx.fillText('CLIENT REVIEW', 110, 100)

  ctx.fillStyle = review.accent
  ctx.font = '700 32px Manrope, system-ui, sans-serif'
  ctx.fillText('★★★★★', 72, 168)

  ctx.fillStyle = '#f5f4ee'
  ctx.font = '500 48px Syne, Manrope, system-ui, sans-serif'
  wrapText(ctx, `“${review.quote}”`, 72, 260, width - 160, 62)

  ctx.fillStyle = '#f5f4ee'
  ctx.font = '700 36px Syne, Manrope, system-ui, sans-serif'
  ctx.fillText(review.name, 72, height - 120)

  ctx.fillStyle = 'rgba(245,244,238,0.62)'
  ctx.font = '500 26px Manrope, system-ui, sans-serif'
  ctx.fillText(review.role, 72, height - 78)

  ctx.fillStyle = 'rgba(213,183,119,0.4)'
  ctx.font = '700 22px Manrope, system-ui, sans-serif'
  ctx.fillText(`0${index + 1} / 08`, width - 170, height - 56)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas)
  return texture
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ')
  let line = ''
  let cursorY = y
  for (let n = 0; n < words.length; n += 1) {
    const test = `${line}${words[n]} `
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, cursorY)
      line = `${words[n]} `
      cursorY += lineHeight
    } else {
      line = test
    }
  }
  ctx.fillText(line.trim(), x, cursorY)
}

function createFramebuffer(gl, width, height) {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)

  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  return { framebuffer, texture, width, height }
}

export default function RollingReviews() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: true,
      premultipliedAlpha: false,
    })
    if (!gl) return undefined

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let disposed = false
    let raf = 0
    let stripProgram
    let postProgram
    let quad
    let fbo
    const textures = []

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.max(2, Math.floor(rect.width * dpr))
      const height = Math.max(2, Math.floor(rect.height * dpr))
      if (canvas.width === width && canvas.height === height && fbo) return
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
      if (fbo) {
        gl.deleteTexture(fbo.texture)
        gl.deleteFramebuffer(fbo.framebuffer)
      }
      fbo = createFramebuffer(gl, width, height)
    }

    try {
      stripProgram = createProgram(gl, VERT, STRIP_FRAG)
      postProgram = createProgram(gl, VERT, POST_FRAG)
      quad = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

      for (let i = 0; i < REVIEWS.length; i += 1) {
        textures.push(createReviewTexture(gl, REVIEWS[i], i))
      }
      resize()
    } catch {
      return undefined
    }

    const start = performance.now()

    const draw = (now) => {
      if (disposed) return
      resize()
      const elapsed = (now - start) / 1000
      const bypass = reduceMotion
        ? 1
        : Math.min(1, Math.max(0, (elapsed - 1.5) / 1.0))

      // Pass 1: rolling strip into FBO (transparent so section navy shows through)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.framebuffer)
      gl.viewport(0, 0, fbo.width, fbo.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(stripProgram)

      const aPosStrip = gl.getAttribLocation(stripProgram, 'aPos')
      gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.enableVertexAttribArray(aPosStrip)
      gl.vertexAttribPointer(aPosStrip, 2, gl.FLOAT, false, 0, 0)
      gl.uniform2f(gl.getUniformLocation(stripProgram, 'uResolution'), fbo.width, fbo.height)
      gl.uniform1f(gl.getUniformLocation(stripProgram, 'uTime'), reduceMotion ? 0.8 : elapsed)

      for (let i = 0; i < 8; i += 1) {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, textures[i])
        gl.uniform1i(gl.getUniformLocation(stripProgram, `uTex${i}`), i)
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      // Pass 2: cylindrical stretch + pixelate dissolve to screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(postProgram)
      const aPosPost = gl.getAttribLocation(postProgram, 'aPos')
      gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.enableVertexAttribArray(aPosPost)
      gl.vertexAttribPointer(aPosPost, 2, gl.FLOAT, false, 0, 0)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, fbo.texture)
      gl.uniform1i(gl.getUniformLocation(postProgram, 'uTexture'), 0)
      gl.uniform2f(gl.getUniformLocation(postProgram, 'uResolution'), canvas.width, canvas.height)
      gl.uniform1f(gl.getUniformLocation(postProgram, 'uBypass'), bypass)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    window.addEventListener('resize', resize)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      textures.forEach((texture) => gl.deleteTexture(texture))
      if (fbo) {
        gl.deleteTexture(fbo.texture)
        gl.deleteFramebuffer(fbo.framebuffer)
      }
      if (quad) gl.deleteBuffer(quad)
      if (stripProgram) gl.deleteProgram(stripProgram)
      if (postProgram) gl.deleteProgram(postProgram)
    }
  }, [])

  return (
    <div className="reviews__stage" aria-hidden="true">
      <canvas ref={canvasRef} className="reviews__canvas" />
    </div>
  )
}
