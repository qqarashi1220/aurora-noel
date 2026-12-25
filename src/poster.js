import QRCode from 'qrcode'

function loadImage(src) {
  return new Promise(resolve => {
    if (!src) { resolve(null); return }
    const img = new Image()
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundedPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawCover(ctx, img, x, y, w, h, r) {
  ctx.save()
  roundedPath(ctx, x, y, w, h, r)
  ctx.clip()
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  const scale = Math.max(w / iw, h / ih)
  const dw = iw * scale
  const dh = ih * scale
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  ctx.restore()
}

function drawMiniFrame(ctx, img, cx, cy, size, deg) {
  if (!img) return
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((deg * Math.PI) / 180)
  const half = size / 2
  const pad = 7

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 14

  const borderGrad = ctx.createLinearGradient(-half, -half, half, half)
  borderGrad.addColorStop(0, 'rgba(255, 232, 180, 0.9)')
  borderGrad.addColorStop(1, 'rgba(188, 144, 82, 0.62)')
  roundedPath(ctx, -half, -half, size, size, 16)
  ctx.fillStyle = borderGrad
  ctx.fill()

  ctx.shadowColor = 'transparent'
  drawCover(ctx, img, -half + pad, -half + pad, size - pad * 2, size - pad * 2, 10)
  ctx.restore()
}

function wrapText(ctx, text, maxWidth, maxLines = 3) {
  const lines = []
  let current = ''
  for (const ch of Array.from(text)) {
    const test = current + ch
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current)
      current = ch
      if (lines.length === maxLines - 1) break
    } else {
      current = test
    }
  }
  const consumed = lines.join('').length
  const rest = Array.from(text).slice(consumed).join('')
  if (rest) {
    let last = rest
    while (ctx.measureText(last).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1)
    }
    if (last !== rest) last = last.slice(0, -1) + '…'
    lines.push(last)
  }
  return lines
}

export async function generateInvitationPoster({ name = '', message = '', url, photos = [] }) {
  try { await document.fonts?.ready } catch {}

  const W = 1080
  const H = 1920
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // 1. Background gradient + ambient aurora & golden glow
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#040d18')
  bg.addColorStop(0.46, '#071625')
  bg.addColorStop(0.78, '#050f1c')
  bg.addColorStop(1, '#030912')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  const glow1 = ctx.createRadialGradient(W * 0.5, H * 0.24, 20, W * 0.5, H * 0.24, 540)
  glow1.addColorStop(0, 'rgba(30, 140, 130, 0.24)')
  glow1.addColorStop(1, 'rgba(30, 140, 130, 0)')
  ctx.fillStyle = glow1
  ctx.fillRect(0, 0, W, H)

  const glow2 = ctx.createRadialGradient(W * 0.5, H * 0.62, 20, W * 0.5, H * 0.62, 460)
  glow2.addColorStop(0, 'rgba(245, 200, 118, 0.14)')
  glow2.addColorStop(1, 'rgba(245, 200, 118, 0)')
  ctx.fillStyle = glow2
  ctx.fillRect(0, 0, W, H)

  // 2. Load hero tree image + up to 3 floating album photos
  const baseUrl = import.meta.env.BASE_URL || './'
  const [heroImg, ...miniImgs] = await Promise.all([
    loadImage(baseUrl + 'share-cover.jpg'),
    ...photos.slice(0, 3).map(item => loadImage(item.url)),
  ])

  if (heroImg) {
    const heroCanvas = document.createElement('canvas')
    heroCanvas.width = W
    heroCanvas.height = 1040
    const hc = heroCanvas.getContext('2d')
    drawCover(hc, heroImg, 0, 0, W, 1040, 0)
    hc.globalCompositeOperation = 'destination-in'
    const mask = hc.createLinearGradient(0, 0, 0, 1040)
    mask.addColorStop(0, 'rgba(0,0,0,0)')
    mask.addColorStop(0.10, 'rgba(0,0,0,0.92)')
    mask.addColorStop(0.58, 'rgba(0,0,0,1)')
    mask.addColorStop(0.80, 'rgba(0,0,0,0.75)')
    mask.addColorStop(1, 'rgba(0,0,0,0)')
    hc.fillStyle = mask
    hc.fillRect(0, 0, W, 1040)
    ctx.drawImage(heroCanvas, 0, 120)
  }

  // 3. Floating golden photo frames
  const frameSpecs = [
    { cx: 150, cy: 506, size: 152, deg: -7 },
    { cx: 162, cy: 756, size: 132, deg: 6 },
    { cx: 931, cy: 603, size: 146, deg: 7 },
  ]
  miniImgs.forEach((img, idx) => {
    const spec = frameSpecs[idx]
    if (img && spec) drawMiniFrame(ctx, img, spec.cx, spec.cy, spec.size, spec.deg)
  })

  // 4. Outer subtle champagne-gold double border
  ctx.save()
  roundedPath(ctx, 34, 34, W - 68, H - 68, 36)
  ctx.strokeStyle = 'rgba(245, 216, 154, 0.28)'
  ctx.lineWidth = 1.5
  ctx.stroke()
  roundedPath(ctx, 44, 44, W - 88, H - 88, 28)
  ctx.strokeStyle = 'rgba(245, 216, 154, 0.11)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.restore()

  // 5. Top label
  ctx.save()
  ctx.fillStyle = 'rgba(245, 216, 154, 0.86)'
  ctx.font = '500 25px Cormorant, Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('✦   A U R O R A   N O Ë L   ·   W I N T E R   M A G I C   ✦', W / 2, 92)
  ctx.restore()

  // 6. Merry Christmas serif headline
  ctx.save()
  ctx.textBaseline = 'alphabetic'
  ctx.shadowColor = 'rgba(255, 212, 130, 0.34)'
  ctx.shadowBlur = 32
  const f1 = '500 112px Cormorant, Georgia, serif'
  const f2 = 'italic 500 112px Cormorant, Georgia, serif'
  ctx.font = f1
  const w1 = ctx.measureText('Merry ').width
  ctx.font = f2
  const w2 = ctx.measureText('Christmas').width
  const startX = (W - (w1 + w2)) / 2
  const headlineY = 1192
  ctx.textAlign = 'left'
  ctx.font = f1
  ctx.fillStyle = '#fff6e6'
  ctx.fillText('Merry ', startX, headlineY)
  ctx.font = f2
  ctx.fillStyle = '#f6d591'
  ctx.fillText('Christmas', startX + w1, headlineY)
  ctx.restore()

  // 7. Golden divider
  const divY = 1244
  const lineGradL = ctx.createLinearGradient(W / 2 - 200, divY, W / 2 - 26, divY)
  lineGradL.addColorStop(0, 'rgba(244, 208, 132, 0)')
  lineGradL.addColorStop(1, 'rgba(244, 208, 132, 0.65)')
  ctx.strokeStyle = lineGradL
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(W / 2 - 200, divY)
  ctx.lineTo(W / 2 - 26, divY)
  ctx.stroke()

  const lineGradR = ctx.createLinearGradient(W / 2 + 26, divY, W / 2 + 200, divY)
  lineGradR.addColorStop(0, 'rgba(244, 208, 132, 0.65)')
  lineGradR.addColorStop(1, 'rgba(244, 208, 132, 0)')
  ctx.strokeStyle = lineGradR
  ctx.beginPath()
  ctx.moveTo(W / 2 + 26, divY)
  ctx.lineTo(W / 2 + 200, divY)
  ctx.stroke()

  ctx.fillStyle = '#f4d084'
  ctx.font = '22px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('✦', W / 2, divY)

  // 8. Personalized blessing copy
  const cleanName = String(name || '').trim()
  const cleanMsg = String(message || '').trim() || '愿今夜的极光与星辰永远照亮你'
  let goldTitle = ''
  let bodyMsg = cleanMsg
  if (cleanName) {
    const match = cleanMsg.match(/^圣诞快乐[，,、！!\s]*(.*)$/)
    if (match && match[1]) {
      goldTitle = `${cleanName}，圣诞快乐`
      bodyMsg = match[1]
    } else {
      goldTitle = `${cleanName}，圣诞快乐`
      bodyMsg = cleanMsg
    }
  }

  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (goldTitle) {
    ctx.font = '600 46px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#ffe3a8'
    ctx.shadowColor = 'rgba(255, 217, 138, 0.28)'
    ctx.shadowBlur = 18
    ctx.fillText(goldTitle, W / 2, 1316)
    ctx.shadowBlur = 0

    ctx.font = '400 33px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = 'rgba(248, 240, 226, 0.92)'
    const lines = wrapText(ctx, bodyMsg, 860, 2)
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 1384 + i * 50)
    })
  } else {
    ctx.font = '500 36px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#ffe8bc'
    const lines = wrapText(ctx, bodyMsg, 860, 3)
    const startY = lines.length === 1 ? 1352 : 1326
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, startY + i * 54)
    })
  }
  ctx.restore()

  // 9. Bottom Frosted QR Card
  const cardX = 86
  const cardY = H - 92 - 316
  const cardW = W - 172
  const cardH = 316

  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
  ctx.shadowBlur = 46
  ctx.shadowOffsetY = 18
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH)
  cardGrad.addColorStop(0, 'rgba(13, 30, 48, 0.90)')
  cardGrad.addColorStop(1, 'rgba(7, 17, 30, 0.95)')
  roundedPath(ctx, cardX, cardY, cardW, cardH, 30)
  ctx.fillStyle = cardGrad
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = 'rgba(245, 216, 154, 0.36)'
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.restore()

  // White QR container + crisp generated QR
  const qrBoxSize = 248
  const qrBoxX = cardX + 40
  const qrBoxY = cardY + (cardH - qrBoxSize) / 2
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = 24
  roundedPath(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
  ctx.restore()

  const qrCanvas = document.createElement('canvas')
  await QRCode.toCanvas(qrCanvas, url, {
    width: 224,
    margin: 1,
    errorCorrectionLevel: 'Q',
    color: { dark: '#0b1828', light: '#ffffff' },
  })
  ctx.drawImage(qrCanvas, qrBoxX + 12, qrBoxY + 12, 224, 224)

  // Card text column
  const textX = qrBoxX + qrBoxSize + 38
  ctx.save()
  // Emerald pill
  const pillText = '✦ 3D 互动圣诞树 · 记得开声音'
  ctx.font = '500 21px "PingFang SC", "Microsoft YaHei", sans-serif'
  const pillW = ctx.measureText(pillText).width + 36
  const pillH = 42
  const pillY = cardY + 52
  roundedPath(ctx, textX, pillY, pillW, pillH, 999)
  ctx.fillStyle = 'rgba(113, 240, 186, 0.14)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(113, 240, 186, 0.36)'
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = '#9ff5d0'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(pillText, textX + 18, pillY + pillH / 2 + 1)

  // Title
  ctx.font = '600 38px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#fff3da'
  ctx.fillText('长按识别二维码', textX, cardY + 132)

  // Subtitle
  ctx.font = '400 25px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillStyle = 'rgba(245, 232, 210, 0.82)'
  ctx.fillText('点亮你的专属极光圣诞树', textX, cardY + 184)
  ctx.fillText('支持拖动旋转 · 点击翻看相册', textX, cardY + 220)

  // Host display
  let hostLabel = 'aurora-noel-wish.netlify.app'
  try { hostLabel = new URL(url).host } catch {}
  ctx.font = '400 20px "Segoe UI", sans-serif'
  ctx.fillStyle = 'rgba(245, 216, 154, 0.56)'
  ctx.fillText(hostLabel, textX, cardY + 266)
  ctx.restore()

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92))
  const safeName = (cleanName || '圣诞').replace(/[\\/:*?"<>|]/g, '').slice(0, 12)
  return { dataUrl, blob, filename: `极光圣诞邀请海报-${safeName}.jpg` }
}
