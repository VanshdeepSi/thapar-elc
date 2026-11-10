type Point = [number, number]
const ink = '#253947'

function painter(ctx: CanvasRenderingContext2D) {
  const path = (points: Point[], fill?: string | CanvasGradient, stroke = ink, width = 0.8) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    if (fill) {
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
    }
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  const ellipse = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: string | CanvasGradient,
    stroke = '',
    width = 0.8,
  ) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
    if (stroke) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.stroke()
    }
  }
  const gradient = (x1: number, y1: number, x2: number, y2: number, stops: [number, string][]) => {
    const result = ctx.createLinearGradient(x1, y1, x2, y2)
    stops.forEach(([at, color]) => result.addColorStop(at, color))
    return result
  }
  return { path, ellipse, gradient }
}

// A three-quarter illustration informed by the project photograph: short wheelbase,
// grey-green panels, upright cabin, seven-slot grille, round lamps and steel wheels.
export function drawTharEV(
  ctx: CanvasRenderingContext2D,
  {
    x,
    y,
    pitch,
    scale,
    distance,
  }: {
    x: number
    y: number
    pitch: number
    scale: number
    distance: number
  },
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(pitch)
  ctx.scale(scale, scale)
  const { path, ellipse, gradient } = painter(ctx)
  const body = gradient(0, -66, 0, -12, [
    [0, '#a2aaa1'],
    [0.22, '#929b91'],
    [0.7, '#66736b'],
    [1, '#46554f'],
  ])
  const hood = gradient(18, -54, 66, -33, [
    [0, '#b9c0b5'],
    [0.45, '#99a497'],
    [1, '#728176'],
  ])
  const glass = gradient(-26, -74, 20, -43, [
    [0, '#b3c6cc'],
    [0.48, '#dce5e4'],
    [1, '#6c858d'],
  ])
  const rubber = gradient(0, -35, 0, 0, [
    [0, '#26312f'],
    [0.5, '#172422'],
    [1, '#34413b'],
  ])
  const steel = gradient(-12, -12, 12, 12, [
    [0, '#e9e9dd'],
    [0.3, '#b9c1b9'],
    [0.65, '#828e86'],
    [1, '#d1d6cb'],
  ])

  ellipse(2, 3, 87, 6, '#1633540d')
  ellipse(1, 1.2, 70, 3, '#16335413')
  // Far-side front tyre and underbody remain behind the near-side bodywork.
  ellipse(77, -19, 10, 17, rubber, '#23332e')
  path(
    [
      [-75, -23],
      [74, -28],
      [88, -17],
      [71, -10],
      [-64, -10],
    ],
    '#33443e',
  )
  path(
    [
      [-67, -10],
      [-53, -9],
      [-25, -12],
      [21, -12],
      [48, -10],
      [65, -14],
    ],
    undefined,
    '#5c695f',
    2,
  )

  // Spare wheel at the rear and the short, upright fabric canopy.
  ellipse(-81, -44, 8, 16, rubber, '#35433b')
  ellipse(-85, -44, 3.5, 11, '#526159', '#23332e')
  path(
    [
      [-78, -28],
      [-78, -72],
      [-67, -81],
      [-17, -81],
      [0, -72],
      [3, -42],
    ],
    '#414d46',
    '#263c32',
    1,
  )
  path(
    [
      [-73, -70],
      [-64, -76],
      [-23, -76],
      [-16, -69],
      [-16, -51],
      [-71, -51],
    ],
    '#5a675e',
    '#748078',
    0.65,
  )
  path(
    [
      [-65, -72],
      [-25, -72],
      [-21, -68],
      [-21, -54],
      [-66, -54],
    ],
    '#586b68',
    '#9ba79c',
    0.7,
  )
  path(
    [
      [-62, -70],
      [-30, -70],
      [-26, -67],
      [-63, -56],
    ],
    '#83999144',
    '',
  )
  path(
    [
      [-75, -72],
      [-65, -79],
      [-19, -79],
    ],
    undefined,
    '#9aa196',
    0.65,
  )
  path(
    [
      [-73, -52],
      [-73, -34],
    ],
    undefined,
    '#8f978b',
    0.7,
  )

  // Main olive-grey side panel, a single door and the raised front fenders.
  path(
    [
      [-78, -47],
      [-20, -49],
      [20, -43],
      [57, -44],
      [72, -34],
      [76, -20],
      [58, -14],
      [-76, -18],
    ],
    body,
    '#35493f',
    1,
  )
  path(
    [
      [-78, -45],
      [-28, -45],
      [-17, -42],
      [19, -42],
    ],
    undefined,
    '#c1c6b9',
    0.9,
  )
  path(
    [
      [-21, -42],
      [-21, -19],
      [11, -18],
      [17, -39],
    ],
    undefined,
    '#405749',
    0.7,
  )
  path(
    [
      [-15, -39],
      [-7, -39],
    ],
    undefined,
    '#ced2c5',
    1.4,
  )
  path(
    [
      [-16, -38],
      [-7, -38],
    ],
    undefined,
    '#2c4539',
    0.6,
  )
  path(
    [
      [-68, -17],
      [21, -17],
      [21, -13],
      [-64, -13],
    ],
    '#34483f',
    '#61746a',
    0.6,
  )
  path(
    [
      [-20, -16],
      [16, -16],
    ],
    undefined,
    '#a5ada1',
    1,
  )
  // Windshield and two side planes give the cabin the older Thar's upright stance.
  path(
    [
      [-19, -80],
      [4, -77],
      [24, -47],
      [1, -43],
      [-19, -48],
    ],
    '#87968b',
    '#30493d',
    1,
  )
  path(
    [
      [-15, -76],
      [0, -73],
      [16, -49],
      [1, -47],
      [-15, -51],
    ],
    glass,
    '#344a43',
    0.75,
  )
  path(
    [
      [-13, -73],
      [-7, -72],
      [9, -50],
      [3, -49],
    ],
    '#f1f4ed88',
    '',
  )
  path(
    [
      [4, -77],
      [19, -72],
      [36, -46],
      [24, -47],
    ],
    '#a6b6ad',
    '#3f574c',
    0.7,
  )
  path(
    [
      [8, -73],
      [16, -70],
      [29, -49],
      [24, -49],
    ],
    '#c0d0cf',
    '#6d847c',
    0.6,
  )
  path(
    [
      [1, -47],
      [11, -61],
    ],
    undefined,
    '#3e514b',
    0.8,
  )
  path(
    [
      [25, -47],
      [26, -60],
    ],
    undefined,
    '#40554c',
    0.7,
  )
  // Exterior mirror and its thin mounting arm.
  path(
    [
      [16, -46],
      [21, -58],
      [28, -58],
    ],
    undefined,
    '#344a40',
    1,
  )
  path(
    [
      [25, -61],
      [32, -60],
      [33, -54],
      [25, -55],
    ],
    '#4c6357',
    '#283f33',
    0.8,
  )

  // Closed bonnet, with the front grille visible in three-quarter view.
  path(
    [
      [23, -46],
      [39, -53],
      [75, -43],
      [61, -36],
    ],
    hood,
    '#526c5c',
    0.9,
  )
  path(
    [
      [26, -45],
      [60, -37],
      [73, -43],
    ],
    undefined,
    '#d6d9c9',
    0.8,
  )
  path(
    [
      [35, -49],
      [69, -42],
    ],
    undefined,
    '#aeb9a7',
    0.5,
  )
  path(
    [
      [62, -36],
      [76, -43],
      [87, -32],
      [86, -15],
      [65, -13],
    ],
    gradient(64, -36, 85, -15, [
      [0, '#9aa895'],
      [1, '#647e67'],
    ]),
    '#415d49',
    1,
  )
  path(
    [
      [67, -34],
      [77, -37],
      [82, -31],
      [81, -20],
      [69, -18],
    ],
    '#53654e',
    '#a7b29c',
    0.6,
  )
  for (let slot = 0; slot < 7; slot++) {
    const sx = 68 + slot * 1.7
    path(
      [
        [sx, -31.5 - slot * 0.45],
        [sx + 0.5, -21.5 - slot * 0.45],
      ],
      undefined,
      '#26382c',
      0.95,
    )
    path(
      [
        [sx + 0.55, -31.2 - slot * 0.45],
        [sx + 1, -21.5 - slot * 0.45],
      ],
      undefined,
      '#c6cbb3',
      0.35,
    )
  }
  // Round headlamps, amber indicators and broad dark bumpers.
  ellipse(64, -31, 5.1, 6.2, '#dfe7d8', '#354d3d', 1)
  ellipse(64, -31, 3.6, 4.6, '#f5f3da', '#b8c6af', 0.7)
  ellipse(82, -34, 3, 4, '#e5eadb', '#4d674e', 0.7)
  path(
    [
      [56, -27],
      [63, -28],
      [65, -24],
      [57, -23],
    ],
    '#cc884e',
    '#697650',
    0.6,
  )
  path(
    [
      [83, -27],
      [87, -28],
      [87, -24],
      [84, -24],
    ],
    '#cc884e',
    '#667e58',
    0.5,
  )
  path(
    [
      [58, -14],
      [85, -17],
      [94, -14],
      [91, -8],
      [61, -7],
      [56, -10],
    ],
    '#56665c',
    '#324b3e',
    1,
  )
  path(
    [
      [60, -13],
      [91, -14],
    ],
    undefined,
    '#adb6a4',
    0.8,
  )
  path(
    [
      [-83, -21],
      [-70, -21],
      [-70, -15],
      [-83, -15],
    ],
    '#445c4c',
    '#2a4234',
    0.7,
  )
  path(
    [
      [-78, -41],
      [-75, -41],
      [-75, -34],
      [-78, -34],
    ],
    '#9c4943',
    '#52684f',
    0.5,
  )

  // Rounded wheel arches are characteristic of the first-generation bodywork.
  for (const wx of [-51, 47]) {
    ctx.beginPath()
    ctx.ellipse(wx, -17, 20, 22, 0, Math.PI, Math.PI * 2)
    ctx.strokeStyle = '#354a3e'
    ctx.lineWidth = 5
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(wx, -18, 21, 22, 0, Math.PI, Math.PI * 2)
    ctx.strokeStyle = '#92a28c'
    ctx.lineWidth = 1
    ctx.stroke()
    ellipse(wx, -17, 16, 18, rubber, '#172b20', 0.9)
    // Sidewall and shallow tread blocks move with actual road travel.
    ellipse(wx, -17, 12.5, 14.5, '#273b30', '#50614f', 0.6)
    ctx.save()
    ctx.translate(wx, -17)
    ctx.scale(0.89, 1)
    ctx.rotate(distance / (18 * scale))
    ellipse(0, 0, 10.5, 10.5, steel, '#d6dbcb', 0.8)
    for (let spoke = 0; spoke < 5; spoke++) {
      const a = (spoke * Math.PI * 2) / 5
      ctx.save()
      ctx.rotate(a)
      ellipse(0, -6.4, 2.3, 3.1, '#42584a', '#b4bfab', 0.5)
      ctx.restore()
    }
    for (let tread = 0; tread < 20; tread++) {
      const a = (tread * Math.PI) / 10
      path(
        [
          [Math.cos(a) * 16.5, Math.sin(a) * 16.5],
          [Math.cos(a + 0.04) * 17.5, Math.sin(a + 0.04) * 17.5],
        ],
        undefined,
        '#64715b',
        0.6,
      )
    }
    ellipse(0, 0, 3.7, 3.7, '#98a995', '#d5dccb', 0.7)
    for (let bolt = 0; bolt < 5; bolt++) {
      const a = (bolt * Math.PI * 2) / 5
      ellipse(Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0.45, 0.45, '#3d5343')
    }
    ctx.restore()
  }
  // The project badge is editorial; no undocumented mechanical details are shown.
  path(
    [
      [-12, -30],
      [8, -30],
      [8, -25],
      [-12, -25],
    ],
    '#e5e6d966',
    '',
  )
  ctx.font = '600 3.4px Inter, sans-serif'
  ctx.fillStyle = '#30473a'
  ctx.fillText('THAR–EV', -10.5, -26.3)
  ctx.restore()
}

export const ROCKET_CYCLE_SECONDS = 4.4

// The rocket is a conceptual flight-systems illustration, not a model of the VFS aircraft.
export function drawRocketStage(
  ctx: CanvasRenderingContext2D,
  {
    x,
    floor,
    scale,
    flight,
    height,
    width,
  }: {
    x: number
    floor: number
    scale: number
    flight: number | null
    height: number
    width: number
  },
) {
  const { path, ellipse, gradient } = painter(ctx)
  const pad = floor - 24 * scale
  const homeY = pad - 44 * scale
  const powered = flight !== null && flight < 3.35
  const progress = flight === null ? 0 : Math.min(1, Math.max(0, (flight - 0.4) / 2.9))
  const rise = progress ** 2.2
  const horizontal = width * 0.12 * progress ** 3
  const vertical = (height + 100) * rise
  const angle = Math.atan2(
    width * 0.36 * progress ** 2,
    (height + 100) * 2.2 * Math.max(0.001, progress) ** 1.2,
  )
  const resetOpacity = flight !== null && flight >= 3.65 ? Math.min(1, (flight - 3.65) / 0.65) : 0
  const atHome = flight === null || resetOpacity > 0

  ctx.save()
  ctx.translate(x, floor)
  ctx.scale(scale, scale)
  // Foundation and service mast: a grounded launch structure with metal cross-bracing.
  ellipse(8, 3, 54, 7, '#1633540c')
  path(
    [
      [-35, -5],
      [40, -5],
      [47, 1],
      [-40, 1],
    ],
    '#b8c1c0',
    '#6d8386',
    0.7,
  )
  path(
    [
      [26, -5],
      [27, -151],
      [41, -151],
      [44, -5],
    ],
    gradient(25, 0, 45, 0, [
      [0, '#d0d9d7'],
      [0.5, '#edf0eb'],
      [1, '#9cacaa'],
    ]),
    '#819594',
    0.65,
  )
  for (let level = 0; level < 7; level++) {
    const y = -8 - level * 20
    path(
      [
        [28, y],
        [41, y - 20],
        [28, y - 20],
        [41, y],
      ],
      undefined,
      '#7e9394',
      0.65,
    )
  }
  path(
    [
      [31, -154],
      [38, -154],
      [38, -151],
      [31, -151],
    ],
    '#839697',
    '#607777',
    0.7,
  )
  path(
    [
      [35, -154],
      [35, -163],
    ],
    undefined,
    '#758c8c',
    0.8,
  )
  ellipse(35, -164, 1.5, 1.5, powered ? '#c46a43' : '#a95750')
  for (const y of [-128, -86, -46]) {
    path(
      [
        [24, y],
        [45, y],
        [45, y + 3],
        [24, y + 3],
      ],
      '#a7b7b3',
      '#718885',
      0.55,
    )
    path(
      [
        [25, y],
        [25, y - 7],
        [44, y - 7],
        [44, y],
      ],
      undefined,
      '#849b97',
      0.55,
    )
  }
  // The feed arm folds away as thrust builds.
  const retract = flight === null ? 0 : Math.min(1, flight / 0.45)
  ctx.save()
  ctx.translate(27, -124)
  ctx.rotate(retract * 1.35)
  path(
    [
      [0, 0],
      [-18, 0],
      [-18, 3],
      [0, 3],
    ],
    '#aebdb5',
    '#6e8980',
    0.6,
  )
  ctx.restore()
  path(
    [
      [-22, -5],
      [-18, -24],
      [18, -24],
      [24, -5],
    ],
    '#a9b6ae',
    '#6d8577',
    0.8,
  )
  path(
    [
      [-25, -25],
      [25, -25],
      [25, -21],
      [-25, -21],
    ],
    '#ced5c9',
    '#879987',
    0.75,
  )
  path(
    [
      [-10, -21],
      [-6, -6],
      [9, -6],
      [12, -21],
    ],
    '#5f7768',
    '#718d78',
    0.6,
  )
  ctx.restore()

  // Low, dispersing ignition vapour; deterministic particles avoid frame-to-frame flicker.
  if (flight !== null && flight < 3.6) {
    for (let i = 0; i < 15; i++) {
      const age = flight - i * 0.055
      if (age < 0 || age > 2.5) continue
      const side = i % 2 ? 1 : -1
      const radius = (3 + age * 14 + (i % 3) * 2) * scale
      const opacity = Math.max(0, 0.18 * (1 - age / 2.5))
      const px = x + side * (8 + age * 30 + (i % 4) * 4) * scale
      const py = pad + (9 - age * 7 - (i % 3) * 3) * scale
      const fog = ctx.createRadialGradient(px, py, 0, px, py, radius)
      fog.addColorStop(0, `rgba(126,145,144,${opacity})`)
      fog.addColorStop(1, 'rgba(155,169,164,0)')
      ellipse(px, py, radius, radius * 0.65, fog)
    }
  }
  if (flight !== null && flight >= 3.35 && !resetOpacity) return { rocketTop: floor - 166 * scale }

  const rocketX = atHome ? x : x + horizontal
  const rocketY = atHome ? homeY : homeY - vertical
  ctx.save()
  ctx.translate(rocketX, rocketY)
  ctx.rotate(atHome ? 0 : angle)
  ctx.scale(scale, scale)
  if (resetOpacity > 0) ctx.globalAlpha = resetOpacity
  if (powered && !atHome) {
    const ignition = Math.min(1, flight! / 0.4)
    const plume = gradient(0, 43, 0, 43 + 63 * ignition, [
      [0, '#fff7ddeb'],
      [0.18, '#f5d79ccf'],
      [0.5, '#d79a6580'],
      [1, '#bf755200'],
    ])
    const length = 26 + ignition * 38 + Math.sin(flight! * 45) * 2
    ctx.beginPath()
    ctx.moveTo(-4, 43)
    ctx.quadraticCurveTo(-8, 58, 0, 43 + length)
    ctx.quadraticCurveTo(8, 58, 4, 43)
    ctx.closePath()
    ctx.fillStyle = plume
    ctx.fill()
    path(
      [
        [-2.8, 44],
        [0, 69 + ignition * 13],
        [2.8, 44],
      ],
      gradient(0, 44, 0, 78, [
        [0, '#f5fcff'],
        [0.4, '#d9eff8db'],
        [1, '#fff5ce00'],
      ]),
      '',
    )
  }
  // Slender ogive nose and shaded aluminium/composite cylinder, without a cockpit window.
  const metal = gradient(-10, 0, 11, 0, [
    [0, '#809aa4'],
    [0.16, '#d4dfe1'],
    [0.4, '#ffffff'],
    [0.66, '#edf0e9'],
    [1, '#91a5a8'],
  ])
  ctx.beginPath()
  ctx.moveTo(0, -73)
  ctx.bezierCurveTo(5, -65, 10, -57, 10, -45)
  ctx.lineTo(10, 27)
  ctx.lineTo(6, 36)
  ctx.lineTo(-6, 36)
  ctx.lineTo(-10, 27)
  ctx.lineTo(-10, -45)
  ctx.bezierCurveTo(-10, -57, -5, -65, 0, -73)
  ctx.closePath()
  ctx.fillStyle = metal
  ctx.fill()
  ctx.strokeStyle = '#657e89'
  ctx.lineWidth = 0.75
  ctx.stroke()
  path(
    [
      [-9, -45],
      [9, -45],
    ],
    undefined,
    '#aebbbe',
    0.7,
  )
  path(
    [
      [-9, -40],
      [9, -40],
    ],
    undefined,
    '#a04a4c',
    2.3,
  )
  path(
    [
      [-9, -37],
      [9, -37],
    ],
    undefined,
    '#d6b4af',
    0.5,
  )
  path(
    [
      [-9, -7],
      [9, -7],
    ],
    undefined,
    '#879ca2',
    0.7,
  )
  path(
    [
      [-9, -3],
      [9, -3],
    ],
    undefined,
    '#d5deda',
    0.5,
  )
  path(
    [
      [-9, 22],
      [9, 22],
    ],
    undefined,
    '#6d858b',
    0.7,
  )
  path(
    [
      [-5, -34],
      [-5, 18],
    ],
    undefined,
    '#ffffffa0',
    0.8,
  )
  path(
    [
      [5, -33],
      [5, 18],
    ],
    undefined,
    '#94a9ad66',
    0.5,
  )
  // Small service panels and restrained markings, not invented performance data.
  path(
    [
      [-3, 3],
      [3, 3],
      [3, 10],
      [-3, 10],
      [-3, 3],
    ],
    undefined,
    '#8ea1a1',
    0.55,
  )
  ctx.save()
  ctx.translate(2, -17)
  ctx.rotate(Math.PI / 2)
  ctx.font = '500 3.2px Inter, sans-serif'
  ctx.fillStyle = '#475f6d'
  ctx.fillText('ELC', 0, 0)
  ctx.restore()
  // Thin swept fins, a centre fin and a recessed engine bell.
  path(
    [
      [-9, 10],
      [-20, 32],
      [-20, 38],
      [-7, 30],
    ],
    gradient(-20, 0, -7, 0, [
      [0, '#9bafb1'],
      [1, '#e4eae5'],
    ]),
    '#708b93',
    0.75,
  )
  path(
    [
      [9, 10],
      [20, 32],
      [20, 38],
      [7, 30],
    ],
    gradient(7, 0, 20, 0, [
      [0, '#e8ede6'],
      [1, '#819ca5'],
    ]),
    '#708b93',
    0.75,
  )
  path(
    [
      [0, 13],
      [2, 35],
      [0, 40],
      [-2, 35],
    ],
    '#bbc9c7',
    '#799299',
    0.6,
  )
  path(
    [
      [-4, 36],
      [-6, 43],
      [6, 43],
      [4, 36],
    ],
    gradient(-6, 0, 6, 0, [
      [0, '#415b65'],
      [0.5, '#90a4a5'],
      [1, '#405b65'],
    ]),
    '#4c6772',
    0.65,
  )
  ellipse(0, 43, 6, 1.4, powered ? '#fff1c7' : '#344f59')
  ctx.restore()
  return { rocketTop: floor - 166 * scale }
}
