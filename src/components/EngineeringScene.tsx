import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { projects } from '../content'
import useReducedMotion from '../hooks/useReducedMotion'

const thar = projects.find((project) => project.id === 'thar-ev')
const CYCLE_DURATION = 32.0

// Accelerating ease for rocket trajectory: cubic-bezier(.4, 0, .9, .5)
function solveCubicBezier(t: number, p1x: number, p1y: number, p2x: number, p2y: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  let u = t
  for (let i = 0; i < 8; i++) {
    const oneMinusU = 1 - u
    const x = 3 * oneMinusU * oneMinusU * u * p1x + 3 * oneMinusU * u * u * p2x + u * u * u
    const dx =
      3 * oneMinusU * oneMinusU * p1x + 6 * oneMinusU * u * (p2x - p1x) + 3 * u * u * (1 - p2x)
    if (Math.abs(x - t) < 1e-5 || Math.abs(dx) < 1e-6) break
    u -= (x - t) / dx
    u = Math.max(0, Math.min(1, u))
  }
  const oneMinusU = 1 - u
  return 3 * oneMinusU * oneMinusU * u * p1y + 3 * oneMinusU * u * u * p2y + u * u * u
}

function getRocketPosition(p: number, tX: number, pY: number, scale = 1) {
  const x = tX + 320 * scale * Math.pow(p, 1.4)
  const y = pY - (24 + 560 * p + 12 * Math.sin(Math.PI * p)) * scale
  return { x, y }
}

function getRocketTangent(p: number, tX: number, pY: number, scale = 1) {
  const step = 0.01
  const p1 = getRocketPosition(Math.max(0, p - step), tX, pY, scale)
  const p2 = getRocketPosition(Math.min(1, p + step), tX, pY, scale)
  return Math.atan2(p2.y - p1.y, p2.x - p1.x) + Math.PI / 2
}

// High-Craft Sleek Aerospace Launch Stand (precision titanium truss, machined platform deck, carbon footings, red umbilical arm & beacon)
function drawTower(
  ctx: CanvasRenderingContext2D,
  towerX: number,
  floorY: number,
  towerTopY: number,
  platformY: number,
  beaconBlink: boolean,
  scale = 1,
) {
  ctx.save()
  if (scale !== 1) {
    ctx.translate(towerX, floorY)
    ctx.scale(scale, scale)
    const rawH = (floorY - towerTopY) / scale
    const rawPlatOffset = (floorY - platformY) / scale
    towerX = 0
    floorY = 0
    towerTopY = -rawH
    platformY = -rawPlatOffset
  }
  const legSpread = 25
  const navy = 'rgba(15, 39, 86, 0.95)'
  const red = '#BE1E2D'
  const towerH = floorY - towerTopY

  // 1. Sleek Ground Anchor Base Plate & Footing Pads
  const baseGrad = ctx.createLinearGradient(
    towerX - legSpread - 10,
    floorY,
    towerX + legSpread + 10,
    floorY,
  )
  baseGrad.addColorStop(0, '#334155')
  baseGrad.addColorStop(0.5, '#475569')
  baseGrad.addColorStop(1, '#1e293b')

  ctx.fillStyle = baseGrad
  ctx.fillRect(towerX - legSpread - 10, floorY - 2.5, (legSpread + 10) * 2, 3)
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.strokeRect(towerX - legSpread - 10, floorY - 2.5, (legSpread + 10) * 2, 3)

  // Dual Carbon Anchor Footings with mounting bolts
  ;[-legSpread, legSpread].forEach((fx) => {
    ctx.fillStyle = '#1e293b'
    ctx.fillRect(towerX + fx - 5, floorY - 5, 10, 3)
    ctx.strokeStyle = navy
    ctx.lineWidth = 0.8
    ctx.strokeRect(towerX + fx - 5, floorY - 5, 10, 3)

    // Micro bolt head
    ctx.beginPath()
    ctx.arc(towerX + fx, floorY - 3.5, 1, 0, Math.PI * 2)
    ctx.fillStyle = '#94a3b8'
    ctx.fill()
  })

  // Central V-Flame Trench Deflector (channels smoke laterally)
  ctx.beginPath()
  ctx.moveTo(towerX - 14, floorY - 2.5)
  ctx.lineTo(towerX, floorY - 9)
  ctx.lineTo(towerX + 14, floorY - 2.5)
  ctx.closePath()
  ctx.fillStyle = '#1e293b'
  ctx.fill()
  ctx.lineWidth = 0.9
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.6)'
  ctx.stroke()

  // 2. Central Vertical Cable Trunk / Elevator Spine (Sleek dark carbon spine)
  ctx.fillStyle = 'rgba(30, 41, 59, 0.35)'
  ctx.fillRect(towerX - 1.5, towerTopY, 3, towerH - 9)
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.45)'
  ctx.lineWidth = 0.6
  // Precision micro ladder rungs every 8px
  for (let y = floorY - 12; y >= towerTopY + 4; y -= 8) {
    ctx.beginPath()
    ctx.moveTo(towerX - 1.5, y)
    ctx.lineTo(towerX + 1.5, y)
    ctx.stroke()
  }

  // 3. Inner Depth Legs (Hairline 3D perspective depth)
  ctx.beginPath()
  ctx.moveTo(towerX - legSpread * 0.55, floorY - 2.5)
  ctx.lineTo(towerX - 5, towerTopY)
  ctx.moveTo(towerX + legSpread * 0.55, floorY - 2.5)
  ctx.lineTo(towerX + 5, towerTopY)
  ctx.lineWidth = 0.75
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.28)'
  ctx.stroke()

  // 4. Horizontal Cross Struts & Diagonal K/X Lattice Trusses (Sleek 0.9px hairline)
  const levels = [0.22, 0.44, 0.68, 0.92]
  levels.forEach((lvl) => {
    const y = floorY - towerH * lvl
    const w = legSpread * (1 - lvl * 0.62)
    ctx.beginPath()
    ctx.moveTo(towerX - w, y)
    ctx.lineTo(towerX + w, y)
    ctx.lineWidth = 1.0
    ctx.strokeStyle = 'rgba(15, 39, 86, 0.55)'
    ctx.stroke()

    // Node gussets
    ;[-w, w].forEach((nx) => {
      ctx.beginPath()
      ctx.arc(towerX + nx, y, 1.2, 0, Math.PI * 2)
      ctx.fillStyle = '#64748b'
      ctx.fill()
    })
  })

  // Diagonal cross-bracing (Hairline precision)
  for (let i = 0; i < levels.length - 1; i++) {
    const yBot = floorY - towerH * levels[i]
    const yTop = floorY - towerH * levels[i + 1]
    const wBot = legSpread * (1 - levels[i] * 0.62)
    const wTop = legSpread * (1 - levels[i + 1] * 0.62)

    ctx.beginPath()
    ctx.moveTo(towerX - wBot, yBot)
    ctx.lineTo(towerX + wTop, yTop)
    ctx.moveTo(towerX + wBot, yBot)
    ctx.lineTo(towerX - wTop, yTop)
    ctx.lineWidth = 0.8
    ctx.strokeStyle = 'rgba(15, 39, 86, 0.38)'
    ctx.stroke()
  }

  // 5. Main Upright Structural Columns (Sleek, thin, gunmetal gradient)
  ctx.beginPath()
  // Left upright
  ctx.moveTo(towerX - legSpread, floorY - 2.5)
  ctx.lineTo(towerX - 9, towerTopY)
  // Right upright
  ctx.moveTo(towerX + legSpread, floorY - 2.5)
  ctx.lineTo(towerX + 9, towerTopY)
  ctx.lineWidth = 1.25
  ctx.strokeStyle = navy
  ctx.stroke()

  // 6. Machined Launch Table Platform Deck (Sleek 4.5px slab with red safety edge)
  const deckW = 38
  const deckH = 4.5
  const deckX = towerX - deckW / 2
  const deckY = platformY - 2.5

  const deckGrad = ctx.createLinearGradient(deckX, deckY, deckX + deckW, deckY)
  deckGrad.addColorStop(0, '#1e293b')
  deckGrad.addColorStop(0.3, '#334155')
  deckGrad.addColorStop(0.7, '#475569')
  deckGrad.addColorStop(1, '#1e293b')

  ctx.fillStyle = deckGrad
  ctx.fillRect(deckX, deckY, deckW, deckH)
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.strokeRect(deckX, deckY, deckW, deckH)

  // Red aerospace safety trim on outer deck edges
  ctx.fillStyle = red
  ctx.fillRect(deckX, deckY, 3, deckH)
  ctx.fillRect(deckX + deckW - 3, deckY, 3, deckH)

  // Diagonal support gussets beneath platform deck
  ctx.beginPath()
  ctx.moveTo(deckX + 4, deckY + deckH)
  ctx.lineTo(towerX - 10, deckY + deckH + 8)
  ctx.moveTo(deckX + deckW - 4, deckY + deckH)
  ctx.lineTo(towerX + 10, deckY + deckH + 8)
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.65)'
  ctx.stroke()

  // 7. Retractable Umbilical Service Arm (Connecting tower to rocket)
  const armY = platformY - 22
  ctx.beginPath()
  // Main articulated arm
  ctx.moveTo(towerX + 9, armY)
  ctx.lineTo(towerX + 4, armY)
  ctx.lineTo(towerX + 2, armY + 2)
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#475569'
  ctx.stroke()

  // Umbilical fluid coupler (Red aerospace connector)
  ctx.beginPath()
  ctx.arc(towerX + 2, armY + 2, 1.8, 0, Math.PI * 2)
  ctx.fillStyle = red
  ctx.fill()

  // Secondary data line
  ctx.beginPath()
  ctx.moveTo(towerX + 9, armY + 3)
  ctx.lineTo(towerX + 3.5, armY + 3)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = '#94a3b8'
  ctx.stroke()

  // 8. Slender Apex Lightning Mast & Blinking Aerospace Beacon
  ctx.beginPath()
  ctx.moveTo(towerX, towerTopY)
  ctx.lineTo(towerX, towerTopY - 18)
  ctx.lineWidth = 1.2
  ctx.strokeStyle = '#475569'
  ctx.stroke()

  // Cross-spar wind sensor / anemometer
  ctx.beginPath()
  ctx.moveTo(towerX - 3.5, towerTopY - 10)
  ctx.lineTo(towerX + 3.5, towerTopY - 10)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.7)'
  ctx.stroke()

  // High-Tech Blinking LED Beacon at mast tip
  ctx.beginPath()
  ctx.arc(towerX, towerTopY - 18, 2.5, 0, Math.PI * 2)
  if (beaconBlink) {
    ctx.fillStyle = red
    ctx.fill()
    ctx.beginPath()
    ctx.arc(towerX, towerTopY - 18, 7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(190, 30, 45, 0.45)'
    ctx.fill()
  } else {
    ctx.fillStyle = 'rgba(15, 39, 86, 0.35)'
    ctx.fill()
  }

  ctx.restore()
}

// Atmospheric Launch Pad Exhaust Smoke Blast Effect
function drawLaunchPadSmoke(
  ctx: CanvasRenderingContext2D,
  towerX: number,
  platformY: number,
  tLaunch: number,
  scale = 1,
) {
  if (tLaunch <= 0 || tLaunch >= 3.5) return
  ctx.save()
  if (scale !== 1) {
    ctx.translate(towerX, platformY)
    ctx.scale(scale, scale)
    towerX = 0
    platformY = 0
  }

  const alpha = Math.max(0, (1 - tLaunch / 3.5) * 0.65)
  const spread = Math.min(tLaunch * 36, 72)

  // Billowing exhaust smoke puffs spreading laterally from the flame trench
  const puffs = [
    { dx: -14 - spread * 0.8, dy: 6 + tLaunch * 4, r: 12 + tLaunch * 8, shade: 245 },
    { dx: 14 + spread * 0.8, dy: 6 + tLaunch * 4, r: 12 + tLaunch * 8, shade: 245 },
    { dx: -26 - spread * 0.5, dy: 14 + tLaunch * 5, r: 16 + tLaunch * 9, shade: 235 },
    { dx: 26 + spread * 0.5, dy: 14 + tLaunch * 5, r: 16 + tLaunch * 9, shade: 235 },
    { dx: -10, dy: 18 + tLaunch * 6, r: 18 + tLaunch * 10, shade: 225 },
    { dx: 10, dy: 18 + tLaunch * 6, r: 18 + tLaunch * 10, shade: 225 },
    { dx: -38 - spread * 0.3, dy: 10, r: 14 + tLaunch * 7, shade: 240 },
    { dx: 38 + spread * 0.3, dy: 10, r: 14 + tLaunch * 7, shade: 240 },
  ]

  puffs.forEach((puff) => {
    const x = towerX + puff.dx
    const y = platformY + puff.dy
    const grad = ctx.createRadialGradient(x, y, 0, x, y, puff.r)
    if (tLaunch < 1.0) {
      grad.addColorStop(0, `rgba(255, 200, 140, ${alpha * 0.85})`)
      grad.addColorStop(0.35, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade}, ${alpha * 0.6})`)
      grad.addColorStop(1, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade}, 0)`)
    } else {
      grad.addColorStop(0, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade}, ${alpha * 0.6})`)
      grad.addColorStop(
        0.5,
        `rgba(${puff.shade - 10}, ${puff.shade - 10}, ${puff.shade - 10}, ${alpha * 0.35})`,
      )
      grad.addColorStop(1, `rgba(${puff.shade}, ${puff.shade}, ${puff.shade}, 0)`)
    }
    ctx.beginPath()
    ctx.arc(x, y, puff.r, 0, Math.PI * 2)
    ctx.fillStyle = grad
    ctx.fill()
  })

  ctx.restore()
}

// Detailed Engineering Rocket (multitone metallic fuselage, red racing livery, stage rings, titanium bell nozzle)
function drawRocket(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  angle: number,
  opacity: number,
  isLaunching: boolean,
  scale = 1,
  time = 0,
) {
  if (opacity <= 0.01) return
  ctx.save()
  ctx.globalAlpha = Math.min(Math.max(opacity, 0), 1)
  ctx.translate(rx, ry)
  ctx.rotate(angle)
  if (scale !== 1) {
    ctx.scale(scale, scale)
  }

  const navy = 'rgba(15, 39, 86, 0.95)'
  const red = '#BE1E2D'

  // 1. Aerodynamic Rocket Fuselage (~92px tall, 18px wide) with metallic cylindrical gradient
  const bodyGrad = ctx.createLinearGradient(-9, 0, 9, 0)
  bodyGrad.addColorStop(0, '#f8fafc') // sunlit highlight edge
  bodyGrad.addColorStop(0.35, '#ffffff') // crisp white composite body
  bodyGrad.addColorStop(0.75, '#e2e8f0') // core shadow
  bodyGrad.addColorStop(1, '#cbd5e1') // titanium shadow flank

  ctx.beginPath()
  ctx.moveTo(0, -50) // Nose tip
  ctx.lineTo(9, -28) // Conical fairing shoulder
  ctx.lineTo(9, 24) // Cylindrical main stage
  ctx.lineTo(6, 35) // Engine boat-tail
  ctx.lineTo(-6, 35) // Boat-tail base
  ctx.lineTo(-9, 24) // Cylindrical main stage
  ctx.lineTo(-9, -28) // Fairing shoulder
  ctx.closePath()
  ctx.fillStyle = bodyGrad
  ctx.fill()
  ctx.lineWidth = 1.25
  ctx.strokeStyle = navy
  ctx.stroke()

  // 2. High-Tech Black Carbon Nose Cone Cap & Pitot Probe
  ctx.beginPath()
  ctx.moveTo(0, -50)
  ctx.lineTo(4.5, -39)
  ctx.lineTo(-4.5, -39)
  ctx.closePath()
  ctx.fillStyle = '#1e293b'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()

  // Red needle pitot tube
  ctx.beginPath()
  ctx.moveTo(0, -50)
  ctx.lineTo(0, -55)
  ctx.lineWidth = 1.2
  ctx.strokeStyle = red
  ctx.stroke()

  // 3. Stage Separation Rings (Precision machined joints)
  ;[-28, 0, 16].forEach((ringY) => {
    ctx.beginPath()
    ctx.moveTo(-9, ringY)
    ctx.lineTo(9, ringY)
    ctx.lineWidth = 1
    ctx.strokeStyle = 'rgba(15, 39, 86, 0.65)'
    ctx.stroke()
  })

  // Interstage grid line detail
  ctx.beginPath()
  ctx.moveTo(-9, -1)
  ctx.lineTo(9, -1)
  ctx.lineWidth = 0.75
  ctx.strokeStyle = '#94a3b8'
  ctx.stroke()

  // 4. TIET-ELC Aerospace Racing Livery (Bold vertical red accent stripe)
  ctx.beginPath()
  ctx.rect(3, -24, 2.5, 42)
  ctx.fillStyle = red
  ctx.fill()

  // Small telemetry sensor port
  ctx.beginPath()
  ctx.arc(-4, -12, 1.2, 0, Math.PI * 2)
  ctx.fillStyle = navy
  ctx.fill()

  // 5. Swept Aerodynamic Guidance Fins (with red leading bevel edge)
  // Left fin
  ctx.beginPath()
  ctx.moveTo(-9, 12)
  ctx.lineTo(-21, 34)
  ctx.lineTo(-9, 28)
  ctx.closePath()
  ctx.fillStyle = '#f1f5f9'
  ctx.fill()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = navy
  ctx.stroke()
  // Red leading edge stripe on left fin
  ctx.beginPath()
  ctx.moveTo(-9, 12)
  ctx.lineTo(-21, 34)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = red
  ctx.stroke()

  // Right fin
  ctx.beginPath()
  ctx.moveTo(9, 12)
  ctx.lineTo(21, 34)
  ctx.lineTo(9, 28)
  ctx.closePath()
  ctx.fillStyle = '#f1f5f9'
  ctx.fill()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = navy
  ctx.stroke()
  // Red leading edge stripe on right fin
  ctx.beginPath()
  ctx.moveTo(9, 12)
  ctx.lineTo(21, 34)
  ctx.lineWidth = 1.8
  ctx.strokeStyle = red
  ctx.stroke()

  // Center vertical stabilizer spine
  ctx.beginPath()
  ctx.moveTo(0, 18)
  ctx.lineTo(0, 32)
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()

  // 6. Machined Titanium Engine Bell Nozzle
  ctx.beginPath()
  ctx.moveTo(-5, 35)
  ctx.lineTo(-7, 41)
  ctx.lineTo(7, 41)
  ctx.lineTo(5, 35)
  ctx.closePath()
  ctx.fillStyle = '#334155'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()

  // 7. Supersonic Engine Plume (Shock diamond core + radiant exhaust cone)
  if (isLaunching) {
    // Outer radiant flame cone
    ctx.beginPath()
    ctx.moveTo(-6, 41)
    const flameLen = 42 + (0.5 + Math.sin(time * 47) * 0.5) * 12
    ctx.lineTo(0, 41 + flameLen)
    ctx.lineTo(6, 41)
    ctx.closePath()
    const flameGrad = ctx.createLinearGradient(0, 41, 0, 41 + flameLen)
    flameGrad.addColorStop(0, 'rgba(255, 120, 40, 0.95)')
    flameGrad.addColorStop(0.4, 'rgba(239, 68, 68, 0.75)')
    flameGrad.addColorStop(1, 'rgba(239, 68, 68, 0)')
    ctx.fillStyle = flameGrad
    ctx.fill()

    // Inner supersonic shock diamond plasma core
    ctx.beginPath()
    ctx.moveTo(-3, 41)
    ctx.lineTo(0, 58 + (0.5 + Math.sin(time * 61) * 0.5) * 5)
    ctx.lineTo(3, 41)
    ctx.closePath()
    ctx.fillStyle = '#fef08a'
    ctx.fill()

    // White-hot nozzle throat core
    ctx.beginPath()
    ctx.arc(0, 42, 2.5, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
  }

  ctx.restore()
}

// Colored 2-Door Thar EV Illustration (mudguard strictly below bonnet, genuine 2-door proportions)
function drawColoredCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  wheelAngle: number,
  sceneScale = 1,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)

  const scale = 1.12 * sceneScale
  ctx.scale(scale, scale)

  const navy = 'rgba(15, 39, 86, 0.95)'
  const wheelRadius = 14

  // 1. Soft Dynamic Ground Contact Shadow
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, 1.5, 68, 4.5, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(15, 39, 86, 0.22)'
  ctx.fill()
  ctx.restore()

  // 2. Rear Mounted Spare Tyre (Iconic Thar Tailgate Mount)
  ctx.save()
  ctx.beginPath()
  ctx.arc(-70, -32, 13, 0, Math.PI * 2)
  ctx.fillStyle = '#1c2125'
  ctx.fill()
  ctx.lineWidth = 1.25
  ctx.strokeStyle = navy
  ctx.stroke()

  // Tread sidewall ring
  ctx.beginPath()
  ctx.arc(-70, -32, 10.5, 0, Math.PI * 2)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = '#2d373e'
  ctx.stroke()

  // Spare wheel rim
  ctx.beginPath()
  ctx.arc(-70, -32, 7.5, 0, Math.PI * 2)
  ctx.fillStyle = '#84919a'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()

  // Center mount bracket
  ctx.beginPath()
  ctx.arc(-70, -32, 3, 0, Math.PI * 2)
  ctx.fillStyle = '#1a1f23'
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // 3. Main 2-Door Thar Silhouette
  // NOTE: Bonnet line is flat at y = -38. Mudguard arches are centered at y = -14 with radius 17 (top at -31).
  // Thus the mudguard is strictly 7px BELOW the bonnet and NEVER crosses above it!
  ctx.beginPath()
  ctx.moveTo(-66, -15)
  ctx.lineTo(-66, -53) // Upright Tailgate
  ctx.lineTo(-60, -56) // Roof rear bevel curve
  ctx.lineTo(8, -56) // Compact 2-door Hardtop Roofline
  ctx.lineTo(24, -38) // Slanted A-pillar windshield meet
  ctx.lineTo(64, -38) // Muscular Thar Bonnet (High & Flat!)
  ctx.lineTo(66, -37) // Front nose bevel curve
  ctx.lineTo(66, -20) // Upright grille face
  ctx.lineTo(70, -20) // Heavy duty front bumper top
  ctx.lineTo(70, -14) // Front bumper face
  ctx.lineTo(59, -14) // Front bumper lower skid
  // Front wheel arch cutout: center at (40, -14), radius 17 (top at -31, strictly below bonnet at -38!)
  ctx.lineTo(57, -15)
  ctx.arc(40, -14, 17, 0, Math.PI, true)
  ctx.lineTo(23, -15)
  // Rocker panel / side foot-step between wheels
  ctx.lineTo(-23, -15)
  // Rear wheel arch cutout: center at (-40, -14), radius 17 (top at -31)
  ctx.arc(-40, -14, 17, 0, Math.PI, true)
  ctx.lineTo(-57, -15)
  // Rear bumper step
  ctx.lineTo(-68, -15)
  ctx.lineTo(-68, -19)
  ctx.lineTo(-66, -19)
  ctx.closePath()

  // Automotive military slate-green metallic gradient
  const bodyGrad = ctx.createLinearGradient(0, -56, 0, -14)
  bodyGrad.addColorStop(0, '#586b60') // sunlit metallic highlight
  bodyGrad.addColorStop(0.22, '#44544a') // iconic military slate metallic
  bodyGrad.addColorStop(0.65, '#334139') // mid-panel offroad green
  bodyGrad.addColorStop(1, '#202924') // lower shadow depth
  ctx.fillStyle = bodyGrad
  ctx.fill()
  ctx.lineWidth = 1.25
  ctx.strokeStyle = navy
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()

  // 4. Iconic Thar Matte Carbon Black Hardtop Roof
  ctx.beginPath()
  ctx.moveTo(-66, -53)
  ctx.lineTo(-60, -56)
  ctx.lineTo(8, -56)
  ctx.lineTo(24, -38)
  ctx.lineTo(20, -40)
  ctx.lineTo(-66, -40)
  ctx.closePath()
  const roofGrad = ctx.createLinearGradient(0, -56, 0, -38)
  roofGrad.addColorStop(0, '#2c3136')
  roofGrad.addColorStop(1, '#191d20')
  ctx.fillStyle = roofGrad
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()

  // 5. Rugged Wheel Arch Overfenders & Bumpers (Textured Matte Black)
  // Front wheel arch flare: outer radius 19.5 (top at -33.5, strictly 4.5px BELOW bonnet at -38!)
  ctx.beginPath()
  ctx.arc(40, -14, 19.5, 0, Math.PI, true)
  ctx.lineTo(23, -15)
  ctx.arc(40, -14, 17, Math.PI, 0, false)
  ctx.lineTo(57.5, -15)
  ctx.closePath()
  ctx.fillStyle = '#1c2125'
  ctx.fill()
  ctx.stroke()

  // Rear wheel arch flare: outer radius 19.5 (top at -33.5)
  ctx.beginPath()
  ctx.arc(-40, -14, 19.5, 0, Math.PI, true)
  ctx.lineTo(-57.5, -15)
  ctx.arc(-40, -14, 17, Math.PI, 0, false)
  ctx.lineTo(-23, -15)
  ctx.closePath()
  ctx.fillStyle = '#1c2125'
  ctx.fill()
  ctx.stroke()

  // Front bumper block
  ctx.beginPath()
  ctx.rect(59, -20, 11, 6)
  ctx.fillStyle = '#22282d'
  ctx.fill()
  ctx.stroke()

  // Front silver skid plate highlight
  ctx.beginPath()
  ctx.moveTo(60, -14)
  ctx.lineTo(69, -14)
  ctx.lineWidth = 1.5
  ctx.strokeStyle = '#94a3b8'
  ctx.stroke()

  // Rear bumper block
  ctx.beginPath()
  ctx.rect(-68, -19, 4, 4)
  ctx.fillStyle = '#22282d'
  ctx.fill()
  ctx.stroke()

  // Side foot-step / rock slider rail
  ctx.beginPath()
  ctx.rect(-21, -15.5, 42, 2.5)
  ctx.fillStyle = '#15191c'
  ctx.fill()
  ctx.lineWidth = 0.8
  ctx.strokeStyle = navy
  ctx.stroke()

  // 6. Expedition Roof Rack (Powder-coated tubular steel)
  ctx.beginPath()
  ctx.moveTo(-54, -60)
  ctx.lineTo(4, -60)
  ctx.lineWidth = 1.3
  ctx.strokeStyle = '#181d21'
  ctx.stroke()
  ;[-46, -20, 2].forEach((rx) => {
    ctx.beginPath()
    ctx.moveTo(rx, -56)
    ctx.lineTo(rx, -60)
    ctx.stroke()
  })

  // 7. Authentic 2-Door Glasshouse (1 Driver Door Window + 1 Rear Quarter Glass)
  const glassGrad = ctx.createLinearGradient(0, -52, 0, -40)
  glassGrad.addColorStop(0, '#3a4e5d') // sky reflection
  glassGrad.addColorStop(0.45, '#1e2d37') // privacy tint
  glassGrad.addColorStop(1, '#10181f') // deep cabin shadow

  const drawWindow = (points: [number, number][]) => {
    ctx.beginPath()
    points.forEach(([wx, wy], idx) => (idx === 0 ? ctx.moveTo(wx, wy) : ctx.lineTo(wx, wy)))
    ctx.closePath()
    ctx.fillStyle = glassGrad
    ctx.fill()
    ctx.lineWidth = 1.1
    ctx.strokeStyle = navy
    ctx.stroke()

    // Diagonal specular glint
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(points[0][0] + 3, points[0][1] + 1)
    ctx.lineTo(points[1][0] - 6, points[1][1] + 1)
    ctx.lineTo(points[2][0] - 10, points[2][1] - 1)
    ctx.lineTo(points[3][0] + 1, points[3][1] - 1)
    ctx.closePath()
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.fill()
    ctx.restore()
  }

  // 2-Door Window 1: Rear Quarter Glass
  drawWindow([
    [-54, -52],
    [-13, -52],
    [-13, -40],
    [-54, -40],
  ])

  // 2-Door Window 2: Front Driver Door Window
  drawWindow([
    [-9, -52],
    [5, -52],
    [20, -40],
    [-9, -40],
  ])

  // Sturdy B-Pillar Divider (Defining feature of 2-door Thar)
  ctx.lineWidth = 2.5
  ctx.strokeStyle = '#181b1e'
  ctx.beginPath()
  ctx.moveTo(-11, -56)
  ctx.lineTo(-11, -40)
  ctx.stroke()

  // 8. Body Character Lines & Single Door Seams
  ctx.beginPath()
  ctx.moveTo(-62, -37.5)
  ctx.lineTo(62, -37.5)
  ctx.lineWidth = 0.75
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(-62, -36.5)
  ctx.lineTo(62, -36.5)
  ctx.lineWidth = 0.75
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.55)'
  ctx.stroke()

  // A-pillar door cutline
  ctx.beginPath()
  ctx.moveTo(21, -38)
  ctx.lineTo(17, -15)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.7)'
  ctx.stroke()

  // B-pillar door cutline (Single Front Door of 2-Door Thar)
  ctx.beginPath()
  ctx.moveTo(-11, -40)
  ctx.lineTo(-11, -15)
  ctx.lineWidth = 0.8
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.7)'
  ctx.stroke()

  // Single Front Door Handle
  ctx.lineWidth = 1.4
  ctx.strokeStyle = '#161a1d'
  ctx.beginPath()
  ctx.moveTo(2, -34)
  ctx.lineTo(8, -34)
  ctx.stroke()

  // Side Mirror (Matte black housing with blue tint mirror)
  ctx.beginPath()
  ctx.moveTo(21, -41)
  ctx.lineTo(25, -44)
  ctx.lineTo(25, -39)
  ctx.closePath()
  ctx.fillStyle = '#1a1e21'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navy
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(21.5, -41)
  ctx.lineTo(22.5, -43)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#93c5fd'
  ctx.stroke()

  // 9. THAR-EV Identity Badge (Electric Teal Accent)
  ctx.save()
  ctx.fillStyle = '#14181c'
  ctx.fillRect(-2, -30, 12, 3)
  ctx.fillStyle = '#06b6d4'
  ctx.fillRect(-1, -29.2, 10, 1.4)
  ctx.restore()

  // 10. Front Headlamp & Glowing Projector Light Beam
  ctx.save()
  const beamGrad = ctx.createLinearGradient(67, -27, 155, -27)
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.32)')
  beamGrad.addColorStop(0.6, 'rgba(254, 240, 138, 0.08)')
  beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)')
  ctx.beginPath()
  ctx.moveTo(67, -27)
  ctx.lineTo(155, -38)
  ctx.lineTo(155, -14)
  ctx.closePath()
  ctx.fillStyle = beamGrad
  ctx.fill()
  ctx.restore()

  // Circular Round Headlamp Bezel (Classic Thar round headlights)
  ctx.beginPath()
  ctx.arc(65, -27, 3.2, 0, Math.PI * 2)
  ctx.fillStyle = '#111827'
  ctx.fill()
  ctx.lineWidth = 0.9
  ctx.strokeStyle = navy
  ctx.stroke()

  // Bright LED Ring
  ctx.beginPath()
  ctx.arc(65, -27, 2.3, 0, Math.PI * 2)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()

  // Warm Projector Core
  ctx.beginPath()
  ctx.arc(65, -27, 1.3, 0, Math.PI * 2)
  ctx.fillStyle = '#fef08a'
  ctx.fill()

  // Amber side marker light
  ctx.beginPath()
  ctx.arc(66, -32, 1.3, 0, Math.PI * 2)
  ctx.fillStyle = '#f59e0b'
  ctx.fill()

  // 11. Rear Jewel Taillight
  ctx.beginPath()
  ctx.rect(-67, -46, 2.2, 7)
  ctx.fillStyle = '#ef4444'
  ctx.fill()
  ctx.lineWidth = 0.8
  ctx.strokeStyle = '#991b1b'
  ctx.stroke()

  // 12. Rotating Wheels & 5-Spoke Machined Alloy Rims with EV Cyan Calipers
  ;[-40, 40].forEach((wx) => {
    ctx.save()
    ctx.translate(wx, -14)

    // Disc Brake Rotor
    ctx.beginPath()
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2)
    ctx.fillStyle = '#94a3b8'
    ctx.fill()

    // Electric Teal Brake Caliper
    ctx.beginPath()
    ctx.arc(0, 0, 8.5, -Math.PI * 0.75, -Math.PI * 0.35)
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#0ea5e9'
    ctx.stroke()

    // Rotating Wheel Assembly
    ctx.rotate(wheelAngle)

    // Outer Tyre (Thick off-road rubber)
    ctx.beginPath()
    ctx.arc(0, 0, wheelRadius, 0, Math.PI * 2)
    ctx.fillStyle = '#1c2125'
    ctx.fill()
    ctx.lineWidth = 1.3
    ctx.strokeStyle = navy
    ctx.stroke()

    // Sidewall rim bead
    ctx.beginPath()
    ctx.arc(0, 0, 9, 0, Math.PI * 2)
    ctx.fillStyle = '#2b333a'
    ctx.fill()
    ctx.lineWidth = 0.85
    ctx.strokeStyle = '#15191c'
    ctx.stroke()

    // 5-Spoke Machined Alloy Rims
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#e2e8f0'
    for (let s = 0; s < 5; s++) {
      const a = (s * 2 * Math.PI) / 5
      ctx.beginPath()
      ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3)
      ctx.lineTo(Math.cos(a) * 8.8, Math.sin(a) * 8.8)
      ctx.stroke()
    }

    // Machined Rim Ring
    ctx.beginPath()
    ctx.arc(0, 0, 8.8, 0, Math.PI * 2)
    ctx.lineWidth = 0.9
    ctx.strokeStyle = '#e2e8f0'
    ctx.stroke()

    // Center Hub
    ctx.beginPath()
    ctx.arc(0, 0, 3, 0, Math.PI * 2)
    ctx.fillStyle = '#15181c'
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.strokeStyle = navy
    ctx.stroke()

    ctx.restore()
  })

  ctx.restore()
}

export default function EngineeringScene() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rocketLaunchBtnRef = useRef<HTMLButtonElement | null>(null)
  const towerInfoAreaRef = useRef<HTMLDivElement | null>(null)
  const heroCarInteractiveRef = useRef<HTMLDivElement | null>(null)
  const inspector = useRef<HTMLDivElement | null>(null)
  const carButton = useRef<HTMLButtonElement | null>(null)
  const projectCard = useRef<HTMLDivElement | null>(null)
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const suppressFocus = useRef(false)
  const pinned = useRef(false)

  const [inspecting, setInspecting] = useState(false)
  const [paused, setPaused] = useState(false)
  const [sceneVisible, setSceneVisible] = useState(true)
  const [tabVisible, setTabVisible] = useState(() => !document.hidden)
  useEffect(() => {
    const change = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', change)
    return () => document.removeEventListener('visibilitychange', change)
  }, [])
  const [rocketState, setRocketState] = useState<'ready' | 'counting' | 'flying' | 'exited'>(
    'ready',
  )
  const [announcement, setAnnouncement] = useState('')
  const [isCompactViewport, setIsCompactViewport] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 960,
  )
  const lastRocketActionTime = useRef(0)

  const reduced = useReducedMotion()

  // Persistent animation state - persists across ANY re-render so motion never glitches or resets!
  const animState = useRef({
    carX: 0,
    carInitialSet: false,
    wheelAngle: 0,
    carPitch: 0,
    phases: [Math.PI, 0, Math.PI],
    freqMod: { current: 1.0, target: 1.0 },
    elapsedSceneTime: 0.0,
    lastRocketMode: 'ready' as 'ready' | 'counting' | 'flying' | 'exited',
    manualControl: false,
    manualExitedTimer: 0.0,
  })

  const cancelClose = () => {
    if (leaveTimer.current !== null) clearTimeout(leaveTimer.current)
    leaveTimer.current = null
  }

  const scheduleClose = () => {
    cancelClose()
    if (!pinned.current) leaveTimer.current = setTimeout(() => setInspecting(false), 180)
  }
  useEffect(
    () => () => {
      if (leaveTimer.current) clearTimeout(leaveTimer.current)
    },
    [],
  )

  const dismiss = (restoreFocus = false) => {
    cancelClose()
    pinned.current = false
    setInspecting(false)
    if (restoreFocus) {
      suppressFocus.current = true
      carButton.current?.focus({ preventScroll: true })
      suppressFocus.current = false
    }
  }

  useEffect(() => {
    if (!inspecting) return
    const closeOutside = (event: globalThis.PointerEvent) => {
      const target = event.target as Node
      if (
        !projectCard.current?.contains(target) &&
        !heroCarInteractiveRef.current?.contains(target) &&
        !inspector.current?.contains(target)
      ) {
        dismiss()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [inspecting])

  useLayoutEffect(() => {
    if (!inspecting || !projectCard.current) return
    const position = () => {
      const card = projectCard.current
      const car = heroCarInteractiveRef.current
      if (!card || !car) return
      const rect = car.getBoundingClientRect()
      const headerBottom =
        document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 90
      const left = Math.max(16, Math.min(rect.x, window.innerWidth - card.offsetWidth - 16))
      const top = Math.max(
        headerBottom + 16,
        Math.min(rect.y - card.offsetHeight - 14, window.innerHeight - card.offsetHeight - 16),
      )
      card.style.left = `${left}px`
      card.style.top = `${top}px`
    }
    position()
    window.addEventListener('resize', position)
    return () => window.removeEventListener('resize', position)
  }, [inspecting, isCompactViewport])

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let animId: number | null = null
    let isHeroVisible = true

    // Harmonic wave parameters (fundamental ~1100px)
    const baseWavelength = 1100
    const amplitudes = [38, 19, 12] // n=1, n=2, n=3
    const speeds = [0.12, -0.17, 0.22] // rad/s

    // Car parameters (56px/s continuous motion)
    const carWidth = 200
    const carSpeed = 56.0
    const wheelRadius = 14

    // Rocket & Launch Tower geometry
    let towerX = 0
    let floorY = 0
    let towerTopY = 0
    let platformY = 0
    let scrollFade = 1.0

    const updateScrollFade = () => {
      const hero = document.getElementById('hero')
      if (!hero) return
      const rect = hero.getBoundingClientRect()
      const heroHeight = rect.height
      if (rect.bottom < 0) {
        scrollFade = 0
      } else if (rect.top > 0) {
        scrollFade = 1
      } else {
        const scrolled = -rect.top
        const progress = Math.min(Math.max(scrolled / (heroHeight * 0.75), 0), 1)
        scrollFade = 1 - progress
      }
    }

    const getWaveY = (x: number, midY: number, k0: number, amps = amplitudes) => {
      const phases = animState.current.phases
      const y1 = amps[0] * scrollFade * Math.sin(1 * k0 * x + phases[0])
      const y2 = amps[1] * scrollFade * Math.sin(2 * k0 * x + phases[1])
      const y3 = amps[2] * scrollFade * Math.sin(3 * k0 * x + phases[2])
      return midY + (y1 + y2 + y3)
    }

    const getSceneMetrics = () => {
      const mobile = width <= 960
      const s = mobile ? Math.max(0.58, Math.min(1, width / 1200)) : 1
      return {
        mobile,
        s,
        amps: mobile ? amplitudes.map((a) => a * s) : amplitudes,
        wavelength: mobile ? Math.max(520, width * 1.45) : baseWavelength,
        towerX: Math.round(width * (mobile ? 0.82 : 0.84)),
        towerH: Math.round(150 * s),
        platOffset: Math.round(26 * s),
        carSpeed: mobile ? carSpeed * Math.max(0.65, s) : carSpeed,
        minCarX: mobile ? Math.max(52, Math.round(width * 0.14)) : -carWidth,
        maxCarX: mobile ? Math.round(width * 0.58) : width + carWidth,
      }
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      const parent = canvas.parentElement
      if (!parent) return
      width = parent.offsetWidth
      height = parent.offsetHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = width + 'px'
      canvas.style.height = height + 'px'
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.scale(dpr, dpr)

      const m = getSceneMetrics()
      setIsCompactViewport(window.innerWidth <= 960)

      // Initialize car position on first layout only!
      if (!animState.current.carInitialSet && width > 0) {
        animState.current.carX = m.mobile ? m.minCarX : width * 0.14
        animState.current.carInitialSet = true
      }

      towerX = m.towerX
      floorY = Math.round(height * (m.mobile ? 0.81 : 0.76))
      towerTopY = Math.max(30, floorY - m.towerH)
      platformY = towerTopY + m.platOffset

      const btn = rocketLaunchBtnRef.current
      if (btn) {
        const bx = m.mobile
          ? Math.min(width - 112, Math.max(Math.round(width * 0.56), towerX - 52))
          : towerX + 28
        const by = m.mobile ? towerTopY - Math.round(52 * m.s) - 22 : platformY - 32
        btn.style.transform = `translate3d(${bx}px, ${by}px, 0) translateY(-50%)`
      }

      const towerArea = towerInfoAreaRef.current
      if (towerArea) {
        const areaHalf = Math.round(30 * m.s)
        towerArea.style.transform = `translate3d(${towerX - areaHalf}px, ${towerTopY}px, 0)`
        towerArea.style.width = m.mobile ? `${areaHalf * 2}px` : ''
        towerArea.style.height = m.mobile ? `${floorY - towerTopY}px` : ''
      }
    }

    const resizeObserver = new ResizeObserver(() => {
      resize()
      updateScrollFade()
      if (reduced || paused || inspecting || !tabVisible) render(performance.now())
    })
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement)
    }

    const handleMouseMove = (e: MouseEvent) => {
      const xNorm = Math.min(Math.max(e.clientX / window.innerWidth, 0), 1)
      animState.current.freqMod.target = 1.0 + (xNorm - 0.5) * 0.24
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('scroll', updateScrollFade, { passive: true })

    let lastTime = performance.now()

    const render = (currentTime: number) => {
      const rawDt = (currentTime - lastTime) / 1000
      const dt = Math.min(Math.max(rawDt, 0), 0.05)
      lastTime = currentTime

      const anim = animState.current
      const shouldAnimate = !reduced && tabVisible && isHeroVisible && !paused && !inspecting

      if (shouldAnimate) {
        anim.elapsedSceneTime += dt
        anim.phases[0] += speeds[0] * dt
        anim.phases[1] += speeds[1] * dt
        anim.phases[2] += speeds[2] * dt
      }

      if (shouldAnimate) anim.freqMod.current += (anim.freqMod.target - anim.freqMod.current) * 0.05
      ctx.clearRect(0, 0, width, height)

      // SPATIAL ANALYSIS: Measure true bottom of CTA buttons relative to canvas to guarantee ZERO overlap!
      const heroSection = document.getElementById('hero')
      const ctaBtn = document.querySelector('.hero-primary') as HTMLElement | null
      const introEl = document.querySelector('.hero-main-content') as HTMLElement | null

      let ctaBottom = 510
      if (heroSection) {
        const heroRect = heroSection.getBoundingClientRect()
        const target = ctaBtn || introEl
        if (target) {
          ctaBottom = target.getBoundingClientRect().bottom - heroRect.top
        }
      }

      const m = getSceneMetrics()
      towerX = m.towerX

      // Thar highest roof reach above midY directly under CTA buttons is max 83px.
      // Setting minSafeMidY = ctaBottom + 115 guarantees clean whitespace below the buttons.
      // height * 0.82 keeps the wave baseline grounded stably on desktop.
      const midY = m.mobile
        ? Math.round(
            Math.max(ctaBottom + Math.round(104 * m.s) + 42, Math.min(height - 76, height * 0.81)),
          )
        : Math.round(Math.max(Math.round(ctaBottom + 115), height * 0.82))
      const k0 = (2 * Math.PI) / (m.wavelength * anim.freqMod.current)

      // 1. Harmonics at 28% Opacity
      const step = 4
      const harmonicColors = [
        'rgba(15, 39, 86, 0.28)',
        'rgba(15, 39, 86, 0.28)',
        'rgba(15, 39, 86, 0.28)',
      ]

      for (let n = 0; n < 3; n++) {
        const amp = m.amps[n] * scrollFade
        if (amp > 0.5) {
          ctx.beginPath()
          ctx.lineWidth = 1
          ctx.strokeStyle = harmonicColors[n]
          for (let x = 0; x <= width; x += step) {
            const y = midY + amp * Math.sin((n + 1) * k0 * x + anim.phases[n])
            if (x === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
        }
      }

      // 2. Sum Waveform (1.5px navy line)
      ctx.beginPath()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = `rgba(15, 39, 86, ${Math.max(0.2, 0.92 * scrollFade)})`
      for (let x = 0; x <= width; x += step) {
        const y = getWaveY(x, midY, k0, m.amps)
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      // 3. Rocket Timeline Evaluation:
      const tCycle = reduced
        ? 0
        : anim.manualControl
          ? anim.elapsedSceneTime
          : anim.elapsedSceneTime % CYCLE_DURATION
      let towerBeaconOn = false
      let rocketOpacity = 0
      let rocketInFlight = false
      let flightProgress = 0
      let trailAlpha = 0
      let currentMode: 'ready' | 'counting' | 'flying' | 'exited' = 'ready'
      let tLaunch = 0

      if (reduced) {
        rocketOpacity = 1
        rocketInFlight = false
        currentMode = 'ready'
      } else if (anim.manualControl) {
        // MANUAL INTERACTION: user clicked LAUNCH or RESET ROCKET
        if (tCycle < 12.0) {
          rocketOpacity = 1
          towerBeaconOn = false
          currentMode = 'ready'
        } else if (tCycle < 13.2) {
          rocketOpacity = 1
          const blinkPhase = (tCycle - 12.0) / 1.2
          towerBeaconOn = Math.sin(blinkPhase * Math.PI * 6) > 0
          currentMode = 'counting'
        } else if (tCycle < 18.7) {
          rocketInFlight = true
          currentMode = 'flying'
          tLaunch = tCycle - 13.2
          const flightTau = tLaunch / 5.5
          flightProgress = solveCubicBezier(flightTau, 0.4, 0, 0.9, 0.5)
          rocketOpacity = flightProgress > 0.88 ? Math.max(0, (1 - flightProgress) / 0.12) : 1
          trailAlpha = 0.55
        } else {
          // EXITED: Rocket stays exited waiting for user to click RESET ROCKET!
          rocketOpacity = 0
          currentMode = 'exited'
          if (shouldAnimate) anim.manualExitedTimer += dt
          trailAlpha = Math.max(0.08, 0.55 * (1 - anim.manualExitedTimer / 8.0))
          // Safety timeout: if untouched for 60s, revert to ambient cycle
          if (anim.manualExitedTimer > 60.0) {
            anim.manualControl = false
            anim.manualExitedTimer = 0
            anim.elapsedSceneTime = 0.0
          }
        }
      } else {
        // PASSIVE DEMO CYCLE (Ambient auto-launch and auto-respawn)
        if (tCycle < 12.0) {
          rocketOpacity = 1
          towerBeaconOn = false
          currentMode = 'ready'
        } else if (tCycle < 13.2) {
          rocketOpacity = 1
          const blinkPhase = (tCycle - 12.0) / 1.2
          towerBeaconOn = Math.sin(blinkPhase * Math.PI * 6) > 0
          currentMode = 'counting'
        } else if (tCycle < 18.7) {
          rocketInFlight = true
          currentMode = 'flying'
          tLaunch = tCycle - 13.2
          const flightTau = tLaunch / 5.5
          flightProgress = solveCubicBezier(flightTau, 0.4, 0, 0.9, 0.5)
          rocketOpacity = flightProgress > 0.88 ? Math.max(0, (1 - flightProgress) / 0.12) : 1
          trailAlpha = 0.55
        } else if (tCycle < 28.5) {
          rocketOpacity = 0
          currentMode = 'exited'
          const fadeProgress = (tCycle - 18.7) / 9.8
          trailAlpha = Math.max(0.08, 0.55 * (1 - fadeProgress))
        } else {
          currentMode = 'ready'
          rocketOpacity = (tCycle - 28.5) / 3.5
          trailAlpha = 0.08
        }
      }

      // Synchronize rocket button state without disrupting animation loop
      if (anim.lastRocketMode !== currentMode) {
        anim.lastRocketMode = currentMode
        setRocketState(currentMode)
        if (anim.manualControl && currentMode === 'flying') setAnnouncement('Rocket launched.')
        if (anim.manualControl && currentMode === 'exited')
          setAnnouncement('Flight complete. Reset the rocket to launch again.')
      }

      // Tower stands directly ON the wave and moves up and down with it like original animation
      floorY = getWaveY(towerX, midY, k0, m.amps)
      towerTopY = Math.max(25, floorY - m.towerH)
      platformY = towerTopY + m.platOffset

      // Position launch/reset button safely clear of CTA buttons and rocket nose
      const btn = rocketLaunchBtnRef.current
      if (btn) {
        const bx = m.mobile
          ? Math.min(width - 112, Math.max(Math.round(width * 0.56), towerX - 52))
          : towerX + 34
        const by = m.mobile
          ? Math.max(ctaBottom + 24, towerTopY - Math.round(52 * m.s) - 22)
          : platformY - 30
        btn.style.transform = `translate3d(${bx}px, ${by}px, 0) translateY(-50%)`
      }

      // Update separate tower structural area
      const towerArea = towerInfoAreaRef.current
      if (towerArea) {
        const areaHalf = Math.round(30 * m.s)
        towerArea.style.transform = `translate3d(${towerX - areaHalf}px, ${towerTopY}px, 0)`
        towerArea.style.width = m.mobile ? `${areaHalf * 2}px` : ''
        towerArea.style.height = m.mobile ? `${floorY - towerTopY}px` : ''
      }

      drawTower(ctx, towerX, floorY, towerTopY, platformY, towerBeaconOn, m.s)

      // 4. Update and Draw Colored 2-Door Thar EV
      if (!anim.carInitialSet && width > 0) {
        anim.carX = m.mobile ? m.minCarX : width * 0.14
        anim.carInitialSet = true
      }

      if (shouldAnimate) {
        anim.carX += m.carSpeed * dt
        anim.wheelAngle += (m.carSpeed * dt) / wheelRadius
        if (anim.carX > m.maxCarX) {
          anim.carX = m.minCarX
        }
      }
      if (m.mobile && (anim.carX < m.minCarX || anim.carX > m.maxCarX)) {
        anim.carX = m.minCarX
      }

      // Lerp car pitch to wave tangent
      const curY = getWaveY(anim.carX, midY, k0, m.amps)
      const aheadY = getWaveY(anim.carX + 14, midY, k0, m.amps)
      const behindY = getWaveY(anim.carX - 14, midY, k0, m.amps)
      const targetSlope = Math.atan2(aheadY - behindY, 28)
      if (shouldAnimate) anim.carPitch += (targetSlope - anim.carPitch) * Math.min(1.0, 10.0 * dt)

      // Car passes in FRONT of tower legs
      drawColoredCar(ctx, anim.carX, curY, anim.carPitch, anim.wheelAngle, m.s)

      // Sync interactive car hit box
      if (heroCarInteractiveRef.current) {
        const el = heroCarInteractiveRef.current
        if (m.mobile) {
          const hotspotW = Math.min(96, Math.round(160 * m.s))
          const hotspotH = Math.max(40, Math.round(64 * m.s))
          el.style.width = `${hotspotW}px`
          el.style.height = `${hotspotH}px`
          el.style.marginLeft = `${-Math.round(hotspotW / 2)}px`
          el.style.marginTop = `${-Math.round(hotspotH * 0.72)}px`
        } else {
          el.style.width = ''
          el.style.height = ''
          el.style.marginLeft = ''
          el.style.marginTop = ''
        }
        el.style.transform = `translate(${anim.carX}px, ${curY}px) rotate(${anim.carPitch}rad)`
        el.style.display =
          anim.carX >= -carWidth && anim.carX <= width + carWidth ? 'block' : 'none'
      }

      // 5. Permanent 12% Dashed Gravity-Turn Arc
      ctx.save()
      ctx.beginPath()
      ctx.strokeStyle = 'rgba(15, 39, 86, 0.12)'
      ctx.lineWidth = 1.25
      ctx.setLineDash([4, 4])
      for (let u = 0; u <= 1.0; u += 0.02) {
        const p = getRocketPosition(u, towerX, platformY, m.s)
        if (u === 0) ctx.moveTo(p.x, p.y)
        else ctx.lineTo(p.x, p.y)
      }
      ctx.stroke()
      ctx.restore()

      // 6. Launch Pad Exhaust Smoke Blast (during liftoff)
      if (rocketInFlight && tLaunch < 3.5) {
        drawLaunchPadSmoke(ctx, towerX, platformY, tLaunch, m.s)
      }

      // 7. Active Rocket Exhaust Trail
      if (trailAlpha > 0.01 && (rocketInFlight || tCycle >= 18.7)) {
        ctx.save()
        ctx.beginPath()
        ctx.strokeStyle = `rgba(190, 30, 45, ${trailAlpha})`
        ctx.lineWidth = 1.5
        const maxP = rocketInFlight ? flightProgress : 1.0
        for (let u = 0; u <= maxP; u += 0.02) {
          const p = getRocketPosition(u, towerX, platformY, m.s)
          if (u === 0) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
        }
        ctx.stroke()
        ctx.restore()
      }

      // 8. Draw Detailed Rocket (multi-stage metallic fuselage, carbon cap, pitot needle, red livery, titanium bell nozzle)
      if (rocketInFlight) {
        const pos = getRocketPosition(flightProgress, towerX, platformY, m.s)
        const tangent = getRocketTangent(flightProgress, towerX, platformY, m.s)
        drawRocket(ctx, pos.x, pos.y, tangent, rocketOpacity, true, m.s, anim.elapsedSceneTime)
      } else if (rocketOpacity > 0.01) {
        drawRocket(ctx, towerX, platformY - 24 * m.s, 0, rocketOpacity, false, m.s)
      }

      if (shouldAnimate) {
        animId = requestAnimationFrame(render)
      }
    }

    const heroSection = document.getElementById('hero')
    const heroObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const wasVisible = isHeroVisible
          isHeroVisible = entry.intersectionRatio >= 0.5
          setSceneVisible(isHeroVisible)
          if (isHeroVisible) {
            if (!wasVisible) {
              lastTime = performance.now()
            }
            if (!animId) {
              animId = requestAnimationFrame(render)
            }
          } else {
            if (animId) {
              cancelAnimationFrame(animId)
              animId = null
            }
          }
        })
      },
      { threshold: [0, 0.5, 1.0] },
    )

    if (heroSection) heroObserver.observe(heroSection)

    resize()
    updateScrollFade()
    render(lastTime)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      resizeObserver.disconnect()
      heroObserver.disconnect()
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('scroll', updateScrollFade)
    }
  }, [reduced, paused, inspecting, tabVisible])

  const handleRocketButtonClick = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    const now = performance.now()
    if (now - lastRocketActionTime.current < 450) return
    lastRocketActionTime.current = now

    if (reduced || paused) return
    const anim = animState.current
    const isExited = anim.lastRocketMode === 'exited' || rocketState === 'exited'
    const isReady = anim.lastRocketMode === 'ready' || rocketState === 'ready'

    if (isExited) {
      // User clicked RESET ROCKET: Immediately respawn rocket docked on pad!
      anim.manualControl = true
      anim.manualExitedTimer = 0.0
      anim.elapsedSceneTime = 0.0
      anim.lastRocketMode = 'ready'
      setRocketState('ready')
      setAnnouncement('Rocket respawned onto launch pad.')
    } else if (isReady) {
      // User clicked LAUNCH: Start countdown immediately!
      anim.manualControl = true
      anim.manualExitedTimer = 0.0
      anim.elapsedSceneTime = 12.0
      anim.lastRocketMode = 'counting'
      setRocketState('counting')
      setAnnouncement('Rocket launch sequence initiated.')
    }
  }

  const isRunning = !reduced && tabVisible && sceneVisible && !paused && !inspecting

  const carPreviewCard =
    inspecting && thar ? (
      <div
        ref={projectCard}
        className="car-project-card"
        id="thar-ev-preview"
        role="region"
        aria-labelledby="thar-preview-title"
        onClick={(e) => e.stopPropagation()}
        onPointerEnter={cancelClose}
        onPointerLeave={scheduleClose}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            dismiss(true)
          }
        }}
      >
        <div className="car-card-heading">
          <p>BUILT AT ELC / ELECTRIC MOBILITY</p>
          <button
            className="car-card-close"
            type="button"
            aria-label="Close THAR-EV preview"
            onClick={() => dismiss(true)}
          >
            ×
          </button>
        </div>
        <img
          src={thar.photo.preview}
          alt={thar.photo.alt}
          width={thar.photo.width}
          height={thar.photo.height}
        />
        <h2 id="thar-preview-title">A Thar. Re-engineered.</h2>
        <p>
          A diesel Thar, converted into a working electric vehicle by an interdisciplinary student
          team.
        </p>
        <div className="car-card-footer">
          <span>2018—2023</span>
          <a href="#project-thar-ev" onClick={() => dismiss()}>
            Explore the project ↗
          </a>
        </div>
      </div>
    ) : null

  return (
    <div
      className="hero-signature-scene engineering-scene"
      data-running={isRunning}
      aria-label="Interactive harmonics waveform and engineering mechanism animation"
    >
      <canvas
        ref={canvasRef}
        id="heroWaveCanvas"
        role="img"
        aria-label="Interactive harmonics waveform and engineering mechanism animation: 2-door THAR-EV driving along harmonic waves beside a rocket launch platform."
      />

      {/* 1. Independent Interactive Launch & Reset Pill Button (Strictly sized to pill, responds directly to clicks) */}
      <button
        ref={rocketLaunchBtnRef}
        id="rocketLaunchBtn"
        className="rocket-action-btn"
        type="button"
        aria-label={
          rocketState === 'exited'
            ? 'Respawn rocket'
            : rocketState === 'flying'
              ? 'Rocket in flight'
              : 'Launch rocket'
        }
        title={rocketState === 'exited' ? 'Respawn rocket onto pad' : 'Launch rocket into orbit'}
        disabled={reduced || paused || rocketState === 'counting' || rocketState === 'flying'}
        onClick={handleRocketButtonClick}
      >
        <span className="tower-launch-hint font-mono" data-state={rocketState} aria-live="polite">
          {rocketState === 'counting' && '⚡ 3.. 2.. 1..'}
          {rocketState === 'flying' && '● IN FLIGHT'}
          {rocketState === 'exited' && '↺ RESET ROCKET'}
          {rocketState === 'ready' && '▲ LAUNCH'}
        </span>
      </button>

      {/* 2. Separate Tower Structure Tooltip Area (Hovering over tower legs shows project tooltip) */}
      <div ref={towerInfoAreaRef} className="tower-info-area" tabIndex={-1} aria-hidden="true">
        <span className="tower-tooltip font-sans">Flight systems. VFS 2025: 3rd worldwide.</span>
      </div>

      {/* Focusable Interactive Car Area */}
      <div
        ref={heroCarInteractiveRef}
        id="heroCarInteractive"
        className="hero-car-interactive car-inspector"
        role="group"
        aria-label="THAR-eV: diesel-to-electric conversion."
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') {
            cancelClose()
            setInspecting(true)
          }
        }}
        onPointerLeave={scheduleClose}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            dismiss(true)
          }
        }}
      >
        <button
          ref={carButton}
          className="car-hotspot"
          type="button"
          aria-label="Explore THAR-EV"
          aria-expanded={inspecting}
          aria-controls="thar-ev-preview"
          onFocus={() => {
            if (!suppressFocus.current) {
              cancelClose()
              setInspecting(true)
            }
          }}
          onClick={() => {
            pinned.current = true
            cancelClose()
            setInspecting(true)
          }}
        >
          <span className="visually-hidden">Explore THAR-EV</span>
        </button>

        <span className="car-tooltip font-sans">THAR-eV: diesel-to-electric conversion.</span>
      </div>

      {carPreviewCard}

      {/* Wave Scene Caption */}
      <div className="hero-scene-caption font-sans">
        Three simple waves, one signal: complex systems built from basics.
      </div>

      {/* Scene Pause / Play Control */}
      <div className="scene-bottomline">
        <button
          className="scene-pause"
          type="button"
          disabled={reduced}
          aria-pressed={paused || reduced}
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused || reduced ? '▷' : 'Ⅱ'}</span>{' '}
          {reduced ? 'Motion reduced' : paused ? 'Play animation' : 'Pause animation'}
        </button>
      </div>

      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </div>
  )
}
