import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { projects } from '../../../data/content'
import useReducedMotion from '../../../hooks/useReducedMotion'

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

  // 1. Fixed Ground Launchpad Datum & Anchor Base Plate
  const groundGrad = ctx.createLinearGradient(towerX - 66, floorY, towerX + 66, floorY)
  groundGrad.addColorStop(0, 'rgba(15, 39, 86, 0)')
  groundGrad.addColorStop(0.2, 'rgba(15, 39, 86, 0.55)')
  groundGrad.addColorStop(0.8, 'rgba(15, 39, 86, 0.55)')
  groundGrad.addColorStop(1, 'rgba(15, 39, 86, 0)')
  ctx.beginPath()
  ctx.moveTo(towerX - 66, floorY + 0.5)
  ctx.lineTo(towerX + 66, floorY + 0.5)
  ctx.lineWidth = 1.25
  ctx.strokeStyle = groundGrad
  ctx.stroke()

  // Subtle architectural engineering hatch marks beneath ground datum
  ctx.lineWidth = 0.8
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.24)'
  for (let hx = -44; hx <= 44; hx += 8) {
    ctx.beginPath()
    ctx.moveTo(towerX + hx, floorY + 1)
    ctx.lineTo(towerX + hx - 3, floorY + 5)
    ctx.stroke()
  }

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

function smootherstep(t: number): number {
  const u = Math.max(0, Math.min(1, t))
  return u * u * u * (u * (u * 6 - 15) + 10)
}

interface DroneEnvelope {
  zoneLeft: number
  zoneRight: number
  skyTop: number
  skyBottomOpen: number
  skyBottomRocket: number
  towerGuardLeft: number
  towerGuardRight: number
  scale: number
}

// Smooth continuous aerial circuit filling available open sky without hovering stalls
function evalDronePath(t: number, env: DroneEnvelope) {
  const T = 10.5
  const u = (((t % T) + T) % T) / T
  const tau = u * Math.PI * 2

  const nx = Math.max(-1, Math.min(1, 0.86 * Math.cos(tau) + 0.14 * Math.sin(2 * tau)))
  const tx = (nx + 1) * 0.5
  const x = env.zoneLeft + (env.zoneRight - env.zoneLeft) * tx

  // Smoothly preserve clearance over the rocket tower/button on the east while diving deeper in open space
  const guardT =
    env.towerGuardRight > env.towerGuardLeft
      ? smootherstep((x - env.towerGuardLeft) / (env.towerGuardRight - env.towerGuardLeft))
      : 1
  const localBottom = env.skyBottomOpen + (env.skyBottomRocket - env.skyBottomOpen) * guardT

  const nyNorm = Math.max(
    0.05,
    Math.min(0.94, 0.49 + 0.33 * Math.sin(2 * tau) - 0.17 * Math.sin(tau)),
  )
  const y =
    env.skyTop +
    (localBottom - env.skyTop) * nyNorm +
    Math.sin(t * 2.4) * 2.2 * env.scale +
    Math.cos(t * 1.5) * 1.1 * env.scale

  const scanStrength = Math.max(0, Math.min(1, (nyNorm - 0.6) / 0.3))
  return { x, y, scanStrength }
}

function sampleDroneMission(t: number, env: DroneEnvelope) {
  const p0 = evalDronePath(t, env)
  const pm = evalDronePath(t - 0.025, env)
  const pp = evalDronePath(t + 0.025, env)
  const pmm = evalDronePath(t - 0.05, env)
  const ppp = evalDronePath(t + 0.05, env)
  const vx = (pp.x - pm.x) / 0.05
  const vxPrev = (p0.x - pmm.x) / 0.05
  const vxNext = (ppp.x - p0.x) / 0.05
  const ax = (vxNext - vxPrev) / 0.05
  return { ...p0, vx, ax }
}

// 2D ELC-Blue Autonomous Quadrotor + Pendulum-Suspended "Drone" Banner
function drawDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bankAngle: number,
  bannerAngle: number,
  rotorPhase: number,
  time: number,
  vx: number,
  scanStrength: number,
  scale = 1,
) {
  const bannerScale = Math.max(0.76, scale)
  const elcBlue = '#012060'
  const elcBlueLight = '#1e4b9e'
  const elcBlueDark = '#00143d'
  const navyInk = 'rgba(15, 39, 86, 0.95)'
  const red = '#BE1E2D'

  // World position of underside tow clevis beneath drone chassis
  const clevisLocalY = 13
  const clevisX = x - Math.sin(bankAngle) * (clevisLocalY * scale)
  const clevisY = y + Math.cos(bankAngle) * (clevisLocalY * scale)

  // Hanging spreader & banner kinematics sized cleanly for "Drone"
  const labelText = 'Drone'
  ctx.save()
  ctx.font = `600 ${(10.5 * bannerScale).toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`
  const measuredW = ctx.measureText(labelText).width
  ctx.restore()

  const cableDrop = 24 * Math.max(0.68, scale)
  const spreaderX = clevisX - Math.sin(bannerAngle) * cableDrop
  const spreaderY = clevisY + Math.cos(bannerAngle) * cableDrop
  const plateAngle = bannerAngle * 0.45

  const bw = Math.round(Math.max(66 * bannerScale, measuredW + 26 * bannerScale))
  const bh = 23 * bannerScale
  const eyeletOffsetX = Math.min(20 * bannerScale, bw * 0.31)

  // Compute world coordinates of both top banner eyelets so V-cables stay lockstep-attached
  const cosP = Math.cos(plateAngle)
  const sinP = Math.sin(plateAngle)
  const leftEyeletX = spreaderX - eyeletOffsetX * cosP
  const leftEyeletY = spreaderY - eyeletOffsetX * sinP
  const rightEyeletX = spreaderX + eyeletOffsetX * cosP
  const rightEyeletY = spreaderY + eyeletOffsetX * sinP

  // A. Draw Suspension V-Cables & Pendulum Banner
  ctx.save()
  ctx.lineWidth = 1.0
  ctx.strokeStyle = 'rgba(15, 39, 86, 0.65)'
  ctx.beginPath()
  ctx.moveTo(clevisX, clevisY)
  ctx.lineTo(leftEyeletX, leftEyeletY)
  ctx.moveTo(clevisX, clevisY)
  ctx.lineTo(rightEyeletX, rightEyeletY)
  ctx.stroke()

  // Banner body (centered horizontally at spreader, top edge at y = 0)
  ctx.translate(spreaderX, spreaderY)
  ctx.rotate(plateAngle)

  const bx = -bw / 2
  const flutter = Math.sin(time * 5.2) * 0.9 * bannerScale

  // Subtle shadow under hanging banner
  ctx.beginPath()
  ctx.roundRect(bx, 2.5 * bannerScale, bw, bh, 4 * bannerScale)
  ctx.fillStyle = 'rgba(15, 39, 86, 0.09)'
  ctx.fill()

  // Warm paper banner card with gentle aerodynamic bottom wave
  const cardGrad = ctx.createLinearGradient(0, 0, 0, bh)
  cardGrad.addColorStop(0, '#ffffff')
  cardGrad.addColorStop(1, '#f4f1ea')
  ctx.beginPath()
  ctx.moveTo(bx + 4 * bannerScale, 0)
  ctx.lineTo(bx + bw - 4 * bannerScale, 0)
  ctx.quadraticCurveTo(bx + bw, 0, bx + bw, 4 * bannerScale)
  ctx.lineTo(bx + bw, bh - 4 * bannerScale)
  ctx.quadraticCurveTo(bx + bw, bh, bx + bw - 4 * bannerScale, bh)
  ctx.quadraticCurveTo(0, bh + flutter, bx + 4 * bannerScale, bh)
  ctx.quadraticCurveTo(bx, bh, bx, bh - 4 * bannerScale)
  ctx.lineTo(bx, 4 * bannerScale)
  ctx.quadraticCurveTo(bx, 0, bx + 4 * bannerScale, 0)
  ctx.closePath()
  ctx.fillStyle = cardGrad
  ctx.fill()

  // Left vertical ELC Logo Blue institutional stripe
  ctx.save()
  ctx.clip()
  const barW = 5 * bannerScale
  ctx.fillStyle = elcBlue
  ctx.fillRect(bx, 0, barW, bh + Math.abs(flutter) + 2)
  ctx.fillStyle = red
  ctx.fillRect(bx + barW, 0, 1.5 * bannerScale, bh + Math.abs(flutter) + 2)
  ctx.restore()

  // Banner ink outline
  ctx.lineWidth = 1.15
  ctx.strokeStyle = navyInk
  ctx.stroke()

  // Red eyelet grommets at cable tie points
  ;[-eyeletOffsetX, eyeletOffsetX].forEach((ex) => {
    ctx.beginPath()
    ctx.arc(ex, 1.5 * bannerScale, 1.9 * bannerScale, 0, Math.PI * 2)
    ctx.fillStyle = red
    ctx.fill()
    ctx.lineWidth = 0.7
    ctx.strokeStyle = navyInk
    ctx.stroke()
  })

  // Crisp "Drone" Label inside tightly fitted banner
  ctx.fillStyle = elcBlue
  ctx.font = `600 ${(10.5 * bannerScale).toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(labelText, 3.2 * bannerScale, bh * 0.54)
  ctx.restore()

  // B. Draw 2D ELC-Blue Autonomous Quadrotor Chassis
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(bankAngle)
  if (scale !== 1) {
    ctx.scale(scale, scale)
  }

  // 1. Subtle 2D Slipstream Wake Lines trailing opposite velocity direction
  const dir = vx >= 0 ? -1 : 1
  const slipAlpha = Math.min(0.24, Math.abs(vx) * 0.008)
  if (slipAlpha > 0.04) {
    ctx.save()
    ctx.strokeStyle = `rgba(1, 32, 96, ${slipAlpha.toFixed(3)})`
    ctx.lineWidth = 1
    ctx.lineCap = 'round'
    const offsets = [
      { ox: dir * 32, oy: -4, len: 14 },
      { ox: dir * 36, oy: 2, len: 18 },
      { ox: dir * 29, oy: 7, len: 11 },
    ]
    offsets.forEach((sLine) => {
      ctx.beginPath()
      ctx.moveTo(sLine.ox, sLine.oy)
      ctx.lineTo(sLine.ox + dir * sLine.len, sLine.oy)
      ctx.stroke()
    })
    ctx.restore()
  }

  // 2. Rear/Inner Rotor Pylons & Rotors (subtle depth behind main cowling)
  ;[-19, 19].forEach((rx, idx) => {
    const motorY = -12
    ctx.beginPath()
    ctx.moveTo(rx * 0.65, -4)
    ctx.lineTo(rx, motorY + 2)
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#0f2756'
    ctx.stroke()

    ctx.fillStyle = '#0e327a'
    ctx.fillRect(rx - 3.2, motorY - 2, 6.4, 5)
    ctx.lineWidth = 0.85
    ctx.strokeStyle = navyInk
    ctx.strokeRect(rx - 3.2, motorY - 2, 6.4, 5)

    // Rotor shaft
    ctx.beginPath()
    ctx.moveTo(rx, motorY - 2)
    ctx.lineTo(rx, motorY - 5)
    ctx.stroke()

    // Rotor blur disc
    ctx.beginPath()
    ctx.ellipse(rx, motorY - 5, 14, 1.8, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(1, 32, 96, 0.10)'
    ctx.fill()
    ctx.lineWidth = 0.7
    ctx.strokeStyle = 'rgba(1, 32, 96, 0.24)'
    ctx.stroke()

    // Stroboscopic spinning propeller blade
    const span = 14 * Math.cos(rotorPhase + idx * 1.4 + 0.8)
    ctx.beginPath()
    ctx.moveTo(rx - span, motorY - 5)
    ctx.lineTo(rx + span, motorY - 5)
    ctx.lineWidth = 1.6
    ctx.strokeStyle = '#1e293b'
    ctx.stroke()
  })

  // 3. Carbon Landing Skids & Belly Tow Clevis
  ctx.lineWidth = 1.4
  ctx.strokeStyle = '#334155'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-11, 5)
  ctx.lineTo(-17, 14)
  ctx.moveTo(11, 5)
  ctx.lineTo(17, 14)
  ctx.moveTo(-22, 14)
  ctx.lineTo(22, 14)
  ctx.stroke()

  // Skid damper red tips
  ;[-22, 22].forEach((sx) => {
    ctx.beginPath()
    ctx.arc(sx, 14, 1.6, 0, Math.PI * 2)
    ctx.fillStyle = red
    ctx.fill()
  })

  // Center tow clevis mount ring
  ctx.beginPath()
  ctx.arc(0, clevisLocalY, 2.2, 0, Math.PI * 2)
  ctx.fillStyle = '#faf8f4'
  ctx.fill()
  ctx.lineWidth = 1.1
  ctx.strokeStyle = navyInk
  ctx.stroke()

  // 4. Main Horizontal Carbon/ELC-Blue Rotor Arm Boom
  ctx.fillStyle = elcBlue
  ctx.fillRect(-39, -4.5, 78, 3.6)
  ctx.lineWidth = 1
  ctx.strokeStyle = navyInk
  ctx.strokeRect(-39, -4.5, 78, 3.6)

  // Boom truss under-struts
  ctx.beginPath()
  ctx.moveTo(-28, -1)
  ctx.lineTo(-17, 4)
  ctx.moveTo(28, -1)
  ctx.lineTo(17, 4)
  ctx.lineWidth = 1.1
  ctx.strokeStyle = navyInk
  ctx.stroke()

  // 5. Primary Outer Brushless Motor Pods & High-RPM Propellers
  ;[-39, 39].forEach((rx, idx) => {
    const motorY = -9
    // Motor housing bell
    ctx.fillStyle = '#334155'
    ctx.beginPath()
    ctx.roundRect(rx - 4, motorY, 8, 6.5, 1.5)
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = navyInk
    ctx.stroke()

    // ELC blue motor collet ring
    ctx.fillStyle = elcBlue
    ctx.fillRect(rx - 4, motorY + 3.5, 8, 2)

    // Titanium hub & rotor mast
    ctx.beginPath()
    ctx.moveTo(rx, motorY)
    ctx.lineTo(rx, motorY - 4)
    ctx.lineWidth = 1.3
    ctx.strokeStyle = navyInk
    ctx.stroke()

    // Prop wash motion ellipse
    ctx.beginPath()
    ctx.ellipse(rx, motorY - 4, 19, 2.3, 0, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(1, 32, 96, 0.13)'
    ctx.fill()
    ctx.lineWidth = 0.85
    ctx.strokeStyle = 'rgba(1, 32, 96, 0.34)'
    ctx.stroke()

    // Animated spinning 2D blades
    const span = 19 * Math.cos(rotorPhase + idx * Math.PI * 0.5)
    ctx.beginPath()
    ctx.moveTo(rx - span, motorY - 4)
    ctx.lineTo(rx + span, motorY - 4)
    ctx.lineWidth = 2.0
    ctx.strokeStyle = elcBlueDark
    ctx.stroke()

    // Safety red propeller tips
    if (Math.abs(span) > 4) {
      ctx.fillStyle = red
      ctx.fillRect(rx - span - 1.5, motorY - 5, 3, 2)
      ctx.fillRect(rx + span - 1.5, motorY - 5, 3, 2)
    }

    // Center spinner nut
    ctx.beginPath()
    ctx.arc(rx, motorY - 4, 1.8, 0, Math.PI * 2)
    ctx.fillStyle = '#e2e8f0'
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.strokeStyle = navyInk
    ctx.stroke()

    // Subtle downward rotor airwash ripples
    const washOffset = ((rotorPhase * 0.15 + idx) % 1) * 4
    ctx.beginPath()
    ctx.strokeStyle = 'rgba(1, 32, 96, 0.15)'
    ctx.lineWidth = 0.8
    ctx.moveTo(rx - 9, motorY + 8 + washOffset)
    ctx.quadraticCurveTo(rx, motorY + 10.5 + washOffset, rx + 9, motorY + 8 + washOffset)
    ctx.stroke()
  })

  // 6. Central Aerodynamic Fuselage in Exact ELC Logo Blue (#012060)
  const hullGrad = ctx.createLinearGradient(0, -9, 0, 7)
  hullGrad.addColorStop(0, elcBlueLight)
  hullGrad.addColorStop(0.35, elcBlue)
  hullGrad.addColorStop(1, elcBlueDark)

  ctx.beginPath()
  ctx.moveTo(-23, 0)
  ctx.lineTo(-17, -7.5)
  ctx.lineTo(-7, -9)
  ctx.lineTo(13, -9)
  ctx.lineTo(24, -2)
  ctx.lineTo(22, 4.5)
  ctx.lineTo(13, 6.5)
  ctx.lineTo(-17, 6.5)
  ctx.lineTo(-23, 2)
  ctx.closePath()
  ctx.fillStyle = hullGrad
  ctx.fill()
  ctx.lineWidth = 1.25
  ctx.strokeStyle = navyInk
  ctx.lineJoin = 'round'
  ctx.stroke()

  // Subtle top fuselage specular edge highlight
  ctx.beginPath()
  ctx.moveTo(-15, -7)
  ctx.lineTo(12, -7.5)
  ctx.lineWidth = 0.85
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
  ctx.stroke()

  // Iconic ELC 3-Block Micro Motif on blue cowling (crisp warm paper white)
  ctx.fillStyle = '#faf8f4'
  ;[-9.5, -4, 1.5].forEach((bxPos) => {
    ctx.fillRect(bxPos, -3.5, 3.6, 4.2)
  })

  // Cyan telemetry status strip near nose
  ctx.fillStyle = '#06b6d4'
  ctx.fillRect(9.5, -2.2, 8.5, 1.8)

  // Top GPS / RTK Ceramic Puck Antenna
  ctx.beginPath()
  ctx.moveTo(-2, -9)
  ctx.lineTo(-2, -12.5)
  ctx.lineWidth = 1.2
  ctx.strokeStyle = '#64748b'
  ctx.stroke()
  ctx.beginPath()
  ctx.roundRect(-6.5, -15.5, 9, 3.2, 1.2)
  ctx.fillStyle = '#f8fafc'
  ctx.fill()
  ctx.lineWidth = 0.9
  ctx.strokeStyle = navyInk
  ctx.stroke()

  // Pulsing Red Tail Strobe LED
  const strobeOn = Math.sin(time * 7.5) > 0.35
  ctx.beginPath()
  ctx.arc(-22.5, 0.5, 1.8, 0, Math.PI * 2)
  ctx.fillStyle = strobeOn ? red : 'rgba(190, 30, 45, 0.45)'
  ctx.fill()
  if (strobeOn) {
    ctx.beginPath()
    ctx.arc(-22.5, 0.5, 5, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(190, 30, 45, 0.32)'
    ctx.fill()
  }

  // 7. Forward Underslung Optical Camera / LiDAR Gimbal
  ctx.fillStyle = '#1e293b'
  ctx.fillRect(9, 6, 4, 3.5)
  ctx.beginPath()
  ctx.arc(12.5, 9.5, 4.2, 0, Math.PI * 2)
  ctx.fillStyle = '#1e293b'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = navyInk
  ctx.stroke()

  // Optional 2D Optical LiDAR / Telemetry Scan Cone during station-keeping hover
  if (scanStrength > 0.02) {
    ctx.save()
    const scanGrad = ctx.createLinearGradient(15, 10, 68, 52)
    scanGrad.addColorStop(0, `rgba(14, 165, 233, ${(0.34 * scanStrength).toFixed(3)})`)
    scanGrad.addColorStop(0.65, `rgba(1, 32, 96, ${(0.1 * scanStrength).toFixed(3)})`)
    scanGrad.addColorStop(1, 'rgba(14, 165, 233, 0)')
    ctx.beginPath()
    ctx.moveTo(15, 10)
    ctx.lineTo(74, 24)
    ctx.lineTo(54, 58)
    ctx.closePath()
    ctx.fillStyle = scanGrad
    ctx.fill()

    // Fine sector boundary hairlines
    ctx.beginPath()
    ctx.moveTo(15, 10)
    ctx.lineTo(70, 23)
    ctx.moveTo(15, 10)
    ctx.lineTo(51, 54)
    ctx.lineWidth = 0.8
    ctx.setLineDash([2.5, 2.5])
    ctx.strokeStyle = `rgba(1, 32, 96, ${(0.28 * scanStrength).toFixed(3)})`
    ctx.stroke()
    ctx.setLineDash([])

    // Crisp pulsing radar range arcs
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const sweepR = 20 + ((time * 24 + rIdx * 18) % 36)
      const fade = (1 - (sweepR - 20) / 36) * scanStrength
      ctx.beginPath()
      ctx.arc(15, 10, sweepR, 0.22, 0.78)
      ctx.lineWidth = 1.15
      ctx.strokeStyle = `rgba(14, 165, 233, ${(0.48 * fade).toFixed(3)})`
      ctx.stroke()
    }
    ctx.restore()
  }

  // Optical glass lens element facing forward
  ctx.beginPath()
  ctx.arc(13.8, 9.5, 2.2, 0, Math.PI * 2)
  ctx.fillStyle = '#0ea5e9'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(14.3, 8.9, 0.85, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.restore()
}

export default function EngineeringScene() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const rocketLaunchBtnRef = useRef<HTMLButtonElement | null>(null)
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
    droneBank: 0,
    bannerAngle: 0,
    bannerVel: 0,
    droneInitialized: false,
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
        Math.min(rect.y - card.offsetHeight - 40, window.innerHeight - card.offsetHeight - 16),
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
        const bx = m.mobile ? Math.min(width - 110, towerX - 12) : towerX + 28
        const by = m.mobile ? towerTopY - Math.round(52 * m.s) - 22 : platformY - 32
        btn.style.transform = `translate3d(${bx}px, ${by}px, 0) translateY(-50%)`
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
    const measureRange = document.createRange()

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

      // SPATIAL ANALYSIS: Measure intro copy, header dock, and bottom chrome bounds for ZERO overlap!
      const heroSection = document.getElementById('hero')
      const headerEl = document.querySelector('.site-header') as HTMLElement | null
      const eyebrowEl = document.querySelector('.hero-eyebrow') as HTMLElement | null
      const titleEl = document.getElementById('hero-title') as HTMLElement | null
      const leadEl = document.querySelector('.hero-lead') as HTMLElement | null
      const ctaBtn = document.querySelector('.hero-primary') as HTMLElement | null
      const secondaryBtn = document.querySelector('.hero-secondary') as HTMLElement | null
      const introEl = document.querySelector('.hero-main-content') as HTMLElement | null
      const pauseWrapEl = document.querySelector('.scene-bottomline') as HTMLElement | null

      let ctaBottom = 510
      let headerBottom = 94
      let textRight = width * 0.52
      let bottomControlTop = height - 42

      if (heroSection) {
        const heroRect = heroSection.getBoundingClientRect()
        const target = ctaBtn || introEl
        if (target) {
          ctaBottom = target.getBoundingClientRect().bottom - heroRect.top
        }
        if (secondaryBtn) {
          ctaBottom = Math.max(
            ctaBottom,
            secondaryBtn.getBoundingClientRect().bottom - heroRect.top,
          )
        }
        if (headerEl) {
          headerBottom = Math.max(48, headerEl.getBoundingClientRect().bottom - heroRect.top)
        }
        const getRenderedRight = (el: HTMLElement | null) => {
          if (!el) return 0
          measureRange.selectNodeContents(el)
          const rangeRect = measureRange.getBoundingClientRect()
          const r = rangeRect.width > 0 ? rangeRect : el.getBoundingClientRect()
          return r.right - heroRect.left
        }
        textRight = Math.max(
          getRenderedRight(eyebrowEl),
          getRenderedRight(titleEl),
          getRenderedRight(leadEl),
          secondaryBtn ? secondaryBtn.getBoundingClientRect().right - heroRect.left : 0,
        )
        const pTop = pauseWrapEl ? pauseWrapEl.getBoundingClientRect().top - heroRect.top : height
        bottomControlTop = Math.min(pTop, height - 38)
      }

      const m = getSceneMetrics()
      towerX = m.towerX

      // 1. Original Wave Geometry & Grounded Stationary Rocket Pad Below Waves
      const midY = m.mobile
        ? Math.round(
            Math.max(ctaBottom + Math.round(104 * m.s) + 42, Math.min(height - 92, height * 0.79)),
          )
        : Math.round(Math.min(height - 74, Math.max(Math.round(ctaBottom + 142), height * 0.82)))

      const ampSum = m.amps[0] + m.amps[1] + m.amps[2]
      const groundY = m.mobile
        ? Math.min(
            bottomControlTop - 12,
            Math.max(midY + Math.round(48 * m.s), Math.round(height * 0.86)),
          )
        : Math.min(bottomControlTop - 4, Math.max(midY + ampSum + 4, Math.round(height * 0.9)))

      const effAmps = m.amps
      const effAmpSum = ampSum

      const k0 = (2 * Math.PI) / (m.wavelength * anim.freqMod.current)

      // 1b. Harmonics at 28% Opacity
      const step = 4
      const harmonicColors = [
        'rgba(15, 39, 86, 0.28)',
        'rgba(15, 39, 86, 0.28)',
        'rgba(15, 39, 86, 0.28)',
      ]

      for (let n = 0; n < 3; n++) {
        const amp = effAmps[n] * scrollFade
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
        const y = getWaveY(x, midY, k0, effAmps)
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

      // Grounded stationary launch stand: base fixed to ground below waves
      floorY = groundY
      towerTopY = Math.max(25, floorY - m.towerH)
      platformY = towerTopY + m.platOffset

      // Position launch/reset button safely clear of CTA buttons and rocket nose
      const btn = rocketLaunchBtnRef.current
      const mobileLaunchBy = Math.max(ctaBottom + 24, towerTopY - Math.round(52 * m.s) - 22)
      if (btn) {
        const bx = m.mobile ? Math.min(width - 110, towerX - 12) : towerX + 34
        const by = m.mobile ? mobileLaunchBy : platformY - 30
        btn.style.transform = `translate3d(${bx}px, ${by}px, 0) translateY(-50%)`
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
      const curY = getWaveY(anim.carX, midY, k0, effAmps)
      const aheadY = getWaveY(anim.carX + 14, midY, k0, effAmps)
      const behindY = getWaveY(anim.carX - 14, midY, k0, effAmps)
      const targetSlope = Math.atan2(aheadY - behindY, 28)
      if (shouldAnimate) anim.carPitch += (targetSlope - anim.carPitch) * Math.min(1.0, 10.0 * dt)

      // Car passes in FRONT of tower legs
      drawColoredCar(ctx, anim.carX, curY, anim.carPitch, anim.wheelAngle, m.s)

      // Sync interactive car hit box & constantly visible THAR EV badge
      if (heroCarInteractiveRef.current) {
        const el = heroCarInteractiveRef.current
        if (m.mobile) {
          const hotspotW = Math.min(104, Math.round(168 * m.s))
          const hotspotH = Math.max(40, Math.round(64 * m.s))
          const mLeft = Math.round(hotspotW / 2)
          const mTop = Math.round(hotspotH + 2 * m.s)
          el.style.width = `${hotspotW}px`
          el.style.height = `${hotspotH}px`
          el.style.marginLeft = `${-mLeft}px`
          el.style.marginTop = `${-mTop}px`
          el.style.transformOrigin = `${mLeft}px ${mTop}px`
        } else {
          el.style.width = ''
          el.style.height = ''
          el.style.marginLeft = ''
          el.style.marginTop = ''
          el.style.transformOrigin = ''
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

      // 9. Autonomous ELC-Blue Drone + Pendulum Hanging "Drone" Banner (utilizing full open sky without text overlap)
      const rocketTopIdleY = platformY - 79 * m.s
      const launchTopY = m.mobile ? mobileLaunchBy - 18 : platformY - 50 * m.s

      let showDrone = false
      let droneScale = 1
      let env: DroneEnvelope | null = null

      if (!m.mobile) {
        const roughZoneW = width - (textRight + 32)
        droneScale = Math.max(0.82, Math.min(1.12, roughZoneW / 245))
        const halfSpan = Math.round(48 * droneScale)
        const bottomClearance = Math.round(66 * droneScale)
        const zoneLeft = Math.round(Math.max(textRight + 28 + halfSpan, width * 0.54))
        const zoneRight = Math.round(width - 36 - halfSpan)
        const skyTop = Math.round(headerBottom + 22 + 18 * droneScale)
        const skyBottomRocket = Math.round(
          Math.min(rocketTopIdleY, launchTopY) - bottomClearance - 14,
        )
        const skyBottomOpen = Math.round(
          Math.max(
            skyBottomRocket,
            Math.min(midY - effAmpSum - bottomClearance - 18, skyBottomRocket + 96),
          ),
        )
        if (zoneRight - zoneLeft >= 96 && skyBottomRocket - skyTop >= 72) {
          showDrone = true
          env = {
            zoneLeft,
            zoneRight,
            skyTop,
            skyBottomOpen,
            skyBottomRocket,
            towerGuardLeft: towerX - Math.round(165 * m.s),
            towerGuardRight: towerX - Math.round(85 * m.s),
            scale: droneScale,
          }
        }
      } else {
        droneScale = Math.max(0.56, m.s * 0.92)
        const halfSpan = Math.round(44 * droneScale)
        const bottomClearance = Math.round(62 * droneScale)
        const zoneLeft = halfSpan + 14
        const zoneRight = width - halfSpan - 14
        const skyTop = Math.round(ctaBottom + 20 + 14 * droneScale)
        const skyBottomRocket = Math.round(
          Math.min(launchTopY - bottomClearance - 12, midY - effAmpSum - bottomClearance - 14),
        )
        const skyBottomOpen = Math.round(Math.max(skyBottomRocket, skyBottomRocket + 16))
        if (zoneRight - zoneLeft >= 80 && skyBottomRocket - skyTop >= 36 && width >= 350) {
          showDrone = true
          env = {
            zoneLeft,
            zoneRight,
            skyTop,
            skyBottomOpen,
            skyBottomRocket,
            towerGuardLeft: towerX - Math.round(115 * m.s),
            towerGuardRight: towerX - Math.round(55 * m.s),
            scale: droneScale,
          }
        }
      }

      if (showDrone && env) {
        const t = reduced ? 0 : anim.elapsedSceneTime
        const missionT = reduced ? 2.4 : t + 2.4
        const mission = sampleDroneMission(missionT, env)
        const droneX = mission.x
        const droneY = mission.y
        const droneVx = reduced ? 0 : mission.vx
        const droneAx = reduced ? 0 : mission.ax
        const scanStrength = reduced ? 0 : mission.scanStrength

        const targetBank = Math.max(-0.24, Math.min(0.24, droneVx * 0.0017 + droneAx * 0.0007))
        const restBannerAngle = Math.max(
          -0.28,
          Math.min(
            0.28,
            -droneVx * 0.0019 - droneAx * 0.0008 + (reduced ? 0 : Math.sin(t * 2.1) * 0.02),
          ),
        )

        if (!anim.droneInitialized) {
          anim.droneBank = targetBank
          anim.bannerAngle = restBannerAngle
          anim.bannerVel = 0
          anim.droneInitialized = true
        } else if (shouldAnimate) {
          anim.droneBank += (targetBank - anim.droneBank) * Math.min(1, 8.5 * dt)
          const kSpring = 44.0
          const damping = 5.2
          const angularAcc =
            kSpring * (restBannerAngle - anim.bannerAngle) - damping * anim.bannerVel
          anim.bannerVel += angularAcc * dt
          anim.bannerAngle = Math.max(-0.32, Math.min(0.32, anim.bannerAngle + anim.bannerVel * dt))
        }

        // Subtle fading aerial contrail wake tracing actual flight curve
        if (!reduced && Math.abs(droneVx) > 2.5) {
          ctx.save()
          ctx.lineWidth = 1.35
          ctx.lineCap = 'round'
          for (let i = 0; i < 24; i++) {
            const p0 = evalDronePath(missionT - i * 0.065, env)
            const p1 = evalDronePath(missionT - (i + 1) * 0.065, env)
            const segAlpha = Math.max(0, (1 - i / 24) * 0.24 * Math.min(1, Math.abs(droneVx) / 22))
            ctx.strokeStyle = `rgba(1, 32, 96, ${segAlpha.toFixed(3)})`
            ctx.beginPath()
            ctx.moveTo(p0.x, p0.y)
            ctx.lineTo(p1.x, p1.y)
            ctx.stroke()
          }
          ctx.restore()
        }

        const rotorPhase = t * 28.0
        drawDrone(
          ctx,
          droneX,
          droneY,
          anim.droneBank,
          anim.bannerAngle,
          rotorPhase,
          t,
          droneVx,
          scanStrength,
          droneScale,
        )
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
        aria-label="Interactive harmonics waveform and engineering mechanism animation: 2-door THAR-EV driving along harmonic waves beside a grounded rocket launch platform and flying ELC blue Drone."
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

        <span className="car-ev-badge font-mono" aria-hidden="true">
          THAR EV
        </span>
      </div>

      {carPreviewCard}

      {/* Scene Pause / Play Control */}
      <div className="scene-bottomline">
        <button
          className="scene-pause"
          type="button"
          disabled={reduced}
          aria-label={reduced ? 'Motion reduced' : paused ? 'Play animation' : 'Pause animation'}
          aria-pressed={paused || reduced}
          onClick={() => setPaused(!paused)}
        >
          <span aria-hidden="true">{paused || reduced ? '▷' : 'Ⅱ'}</span>
        </button>
      </div>

      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </div>
  )
}
