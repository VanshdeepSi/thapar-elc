import { type ReactElement } from 'react'

export type PictogramKey =
  | 'robotic-arm'
  | 'pcb'
  | 'microcontroller'
  | 'raspberry-pi'
  | 'iot-node'
  | 'motor'
  | 'fpga'
  | 'vision'
  | 'security'
  | 'power-supply'
  | 'thermodynamics'
  | 'mobile-app'
  | 'neural-nlp'
  | 'hydraulic-tank'
  | 'shape-detection'
  | 'chemical-distillation'
  | 'real-time-analytics'
  | 'rf-transmitter'
  | 'biometric-wearable'
  | 'cad-tools'

export function getPictogramKeyForActivity(activity: {
  title: string
  equipment: string
  summary: string
  slug: string
}): PictogramKey {
  const slug = activity.slug
  const text = `${activity.title} ${activity.equipment} ${activity.summary}`.toLowerCase()

  // Exact slug mappings for distinct domain schematics
  if (slug === 'mobile-app-development') return 'mobile-app'
  if (slug === 'handwriting-recognition-nlp') return 'neural-nlp'
  if (slug === 'overhead-storage-tank' || slug === 'wastewater-treatment') return 'hydraulic-tank'
  if (slug === 'shape-detection-python') return 'shape-detection'
  if (slug === 'agri-residue-dye-adsorption' || slug === 'oil-extraction')
    return 'chemical-distillation'
  if (slug === 'real-time-data-analysis') return 'real-time-analytics'
  if (slug === 'fm-radio-transmitter') return 'rf-transmitter'
  if (slug === 'wearable-healthcare') return 'biometric-wearable'

  if (
    slug === 'air-thermodynamics' ||
    text.includes('thermodynamic') ||
    text.includes('pvt') ||
    text.includes('pressure-volume')
  ) {
    return 'thermodynamics'
  }
  if (text.includes('mobile app') || text.includes('flutter') || text.includes('android studio')) {
    return 'mobile-app'
  }
  if (text.includes('nlp') || text.includes('handwriting') || text.includes('neural')) {
    return 'neural-nlp'
  }
  if (text.includes('storage tank') || text.includes('wastewater') || text.includes('bernoulli')) {
    return 'hydraulic-tank'
  }
  if (text.includes('shape detection') || text.includes('geometrical shape')) {
    return 'shape-detection'
  }
  if (
    text.includes('soxhlet') ||
    text.includes('adsorption') ||
    text.includes('distillation') ||
    text.includes('oil extraction')
  ) {
    return 'chemical-distillation'
  }
  if (
    text.includes('streaming data') ||
    text.includes('websocket') ||
    text.includes('real-time data')
  ) {
    return 'real-time-analytics'
  }
  if (
    text.includes('fm radio') ||
    text.includes('transmitter') ||
    text.includes('spectral analyser')
  ) {
    return 'rf-transmitter'
  }
  if (text.includes('wearable') || text.includes('fitness tracker')) {
    return 'biometric-wearable'
  }
  if (
    text.includes('robot') ||
    text.includes('kinematics') ||
    text.includes('6-dof') ||
    text.includes('manipulator')
  ) {
    return 'robotic-arm'
  }
  if (text.includes('pcb') || text.includes('etching') || text.includes('chemical etching')) {
    return 'pcb'
  }
  if (text.includes('fpga') || text.includes('verilog') || text.includes('hdl')) {
    return 'fpga'
  }
  if (text.includes('raspberry') || text.includes('rpi') || text.includes('linux')) {
    return 'raspberry-pi'
  }
  if (
    text.includes('opencv') ||
    text.includes('vision') ||
    text.includes('camera') ||
    text.includes('visual')
  ) {
    return 'vision'
  }
  if (
    text.includes('firewall') ||
    text.includes('security') ||
    text.includes('hacking') ||
    text.includes('packet')
  ) {
    return 'security'
  }
  if (
    text.includes('stator') ||
    text.includes('motor') ||
    text.includes('winding') ||
    text.includes('actuator')
  ) {
    return 'motor'
  }
  if (
    text.includes('inverter') ||
    text.includes('power supply') ||
    text.includes('linear power') ||
    text.includes('smps')
  ) {
    return 'power-supply'
  }
  if (
    text.includes('iot') ||
    text.includes('mqtt') ||
    text.includes('edge') ||
    text.includes('cloud')
  ) {
    return 'iot-node'
  }
  if (text.includes('arduino') || text.includes('microcontroller') || text.includes('atmega')) {
    return 'microcontroller'
  }
  return 'cad-tools'
}

interface HardwarePictogramProps {
  name: PictogramKey | string
  width?: number | string
  height?: number | string
  className?: string
  strokeWidth?: number
}

export default function HardwarePictogram({
  name,
  width = 120,
  height = 90,
  className = '',
  strokeWidth = 1.25,
}: HardwarePictogramProps): ReactElement {
  const stroke = '#163354'
  const strokeMuted = '#788a99'
  const strokeAccent = '#be1e2d'

  switch (name) {
    case 'robotic-arm':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Robotic Arm Kinematics"
        >
          {/* Base pedestal */}
          <path d="M 35 76 L 85 76" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <path d="M 46 76 L 50 64 L 70 64 L 74 76 Z" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Lower link */}
          <line x1="60" y1="64" x2="42" y2="38" stroke={stroke} strokeWidth={strokeWidth} />
          <circle
            cx="60"
            cy="64"
            r="3.5"
            fill="#faf9f6"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          {/* Upper link */}
          <line x1="42" y1="38" x2="74" y2="24" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="42" cy="38" r="3" fill="#faf9f6" stroke={stroke} strokeWidth={strokeWidth} />
          {/* End-effector wrist and gripper */}
          <circle
            cx="74"
            cy="24"
            r="2.5"
            fill="#faf9f6"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <line x1="74" y1="24" x2="86" y2="20" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 86 16 L 94 14" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 86 24 L 94 26" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Kinematic arc dashed */}
          <path
            d="M 32 46 C 40 28, 62 16, 76 18"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="2 2"
          />
        </svg>
      )

    case 'pcb':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="PCB Chemical Etching"
        >
          <rect
            x="22"
            y="15"
            width="76"
            height="60"
            rx="3"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* IC Socket */}
          <rect
            x="46"
            y="32"
            width="28"
            height="26"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <line x1="50" y1="32" x2="50" y2="24" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="60" y1="32" x2="60" y2="24" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="70" y1="32" x2="70" y2="24" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="50" y1="58" x2="50" y2="66" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="60" y1="58" x2="60" y2="66" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="70" y1="58" x2="70" y2="66" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Routed traces */}
          <path d="M 46 45 L 34 45 L 28 51 L 28 64" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 74 45 L 86 45 L 92 39 L 92 26" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="28" cy="64" r="2" fill={strokeAccent} />
          <circle cx="92" cy="26" r="2" fill={strokeAccent} />
          <circle cx="34" cy="24" r="2.5" stroke={strokeMuted} strokeWidth={0.8} />
          <circle cx="86" cy="66" r="2.5" stroke={strokeMuted} strokeWidth={0.8} />
        </svg>
      )

    case 'microcontroller':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Microcontroller IC"
        >
          {/* QFP Package */}
          <rect
            x="40"
            y="25"
            width="40"
            height="40"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <circle cx="47" cy="32" r="2" fill={strokeAccent} />
          {/* Internal core emblem */}
          <rect
            x="50"
            y="35"
            width="20"
            height="20"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="2 2"
          />
          <path d="M 56 45 L 64 45 M 60 41 L 60 49" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Pins top/bottom */}
          {[46, 53, 60, 67, 74].map((px) => (
            <g key={px}>
              <line x1={px} y1="25" x2={px} y2="17" stroke={stroke} strokeWidth={strokeWidth} />
              <line x1={px} y1="65" x2={px} y2="73" stroke={stroke} strokeWidth={strokeWidth} />
            </g>
          ))}
          {/* Pins left/right */}
          {[31, 38, 45, 52, 59].map((py) => (
            <g key={py}>
              <line x1="40" y1={py} x2="32" y2={py} stroke={stroke} strokeWidth={strokeWidth} />
              <line x1="80" y1={py} x2="88" y2={py} stroke={stroke} strokeWidth={strokeWidth} />
            </g>
          ))}
        </svg>
      )

    case 'raspberry-pi':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Single-Board Computer"
        >
          <rect
            x="24"
            y="16"
            width="72"
            height="58"
            rx="4"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* SoC processor */}
          <rect
            x="48"
            y="32"
            width="20"
            height="20"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          {/* GPIO Header 40 pins */}
          <rect x="28" y="20" width="34" height="6" stroke={stroke} strokeWidth={0.8} />
          <line x1="34" y1="20" x2="34" y2="26" stroke={strokeMuted} strokeWidth={0.8} />
          <line x1="42" y1="20" x2="42" y2="26" stroke={strokeMuted} strokeWidth={0.8} />
          <line x1="50" y1="20" x2="50" y2="26" stroke={strokeMuted} strokeWidth={0.8} />
          <line x1="58" y1="20" x2="58" y2="26" stroke={strokeMuted} strokeWidth={0.8} />
          {/* USB Ports on right edge */}
          <rect x="90" y="24" width="10" height="18" stroke={stroke} strokeWidth={strokeWidth} />
          <rect x="90" y="48" width="10" height="18" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Ethernet Port */}
          <rect x="74" y="58" width="16" height="18" stroke={stroke} strokeWidth={strokeWidth} />
        </svg>
      )

    case 'iot-node':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="IoT Sensor Node"
        >
          {/* Sensor node core */}
          <circle cx="60" cy="50" r="14" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="60" cy="50" r="4" fill={strokeAccent} />
          {/* RF Antenna */}
          <line x1="60" y1="36" x2="60" y2="20" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <circle cx="60" cy="18" r="2.5" fill={stroke} />
          {/* Broadcast wireless arcs */}
          <path d="M 48 18 C 52 10, 68 10, 72 18" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <path
            d="M 40 22 C 48 6, 72 6, 80 22"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="2 2"
          />
          {/* Data bus lines */}
          <path
            d="M 46 50 L 26 50 M 60 64 L 60 76 M 74 50 L 94 50"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <circle cx="26" cy="50" r="2" fill={stroke} />
          <circle cx="60" cy="76" r="2" fill={stroke} />
          <circle cx="94" cy="50" r="2" fill={stroke} />
        </svg>
      )

    case 'motor':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="DC Motor Stator and Rotor"
        >
          {/* Outer Stator Casing */}
          <circle cx="60" cy="45" r="26" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Stator coils */}
          <path d="M 52 20 C 52 26, 68 26, 68 20" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <path d="M 52 70 C 52 64, 68 64, 68 70" stroke={strokeAccent} strokeWidth={strokeWidth} />
          {/* Rotor with commutator */}
          <circle
            cx="60"
            cy="45"
            r="12"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray="4 2"
          />
          <circle cx="60" cy="45" r="3.5" fill={strokeAccent} />
          {/* Shaft output axis */}
          <line x1="60" y1="45" x2="98" y2="45" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <line x1="98" y1="40" x2="98" y2="50" stroke={stroke} strokeWidth={strokeWidth} />
        </svg>
      )

    case 'fpga':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="FPGA Silicon Logic Grid"
        >
          <rect
            x="32"
            y="17"
            width="56"
            height="56"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Matrix of programmable logic cells */}
          {[42, 54, 66, 78].map((gx) =>
            [27, 39, 51, 63].map((gy) => (
              <rect
                key={`${gx}-${gy}`}
                x={gx - 4}
                y={gy - 4}
                width="7"
                height="7"
                stroke={strokeMuted}
                strokeWidth={0.7}
              />
            )),
          )}
          {/* Active logic path highlight */}
          <path
            d="M 42 27 L 54 27 L 54 51 L 78 51"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <circle cx="42" cy="27" r="1.5" fill={strokeAccent} />
          <circle cx="78" cy="51" r="1.5" fill={strokeAccent} />
        </svg>
      )

    case 'vision':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Computer Vision Aperture"
        >
          {/* Bounding box detection */}
          <rect
            x="26"
            y="18"
            width="68"
            height="54"
            rx="2"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="3 3"
          />
          <circle cx="60" cy="45" r="18" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="60" cy="45" r="10" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <circle cx="60" cy="45" r="3" fill={stroke} />
          {/* Focus reticle corners */}
          <path d="M 26 26 L 26 18 L 34 18" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <path d="M 94 26 L 94 18 L 86 18" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <path d="M 26 64 L 26 72 L 34 72" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <path d="M 94 64 L 94 72 L 86 72" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
        </svg>
      )

    case 'security':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Hardware Firewall Security"
        >
          {/* Shield contour */}
          <path
            d="M 60 18 L 86 28 L 86 48 C 86 64, 60 74, 60 74 C 60 74, 34 64, 34 48 L 34 28 Z"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Lock keyhole */}
          <circle
            cx="60"
            cy="42"
            r="5"
            fill="#faf9f6"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <path d="M 58 45 L 56 55 L 64 55 L 62 45 Z" fill={strokeAccent} />
          {/* Data packet filter lines */}
          <line
            x1="20"
            y1="46"
            x2="34"
            y2="46"
            stroke={strokeMuted}
            strokeWidth={strokeWidth}
            strokeDasharray="2 2"
          />
          <line
            x1="86"
            y1="46"
            x2="100"
            y2="46"
            stroke={strokeMuted}
            strokeWidth={strokeWidth}
            strokeDasharray="2 2"
          />
        </svg>
      )

    case 'power-supply':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Power Supply Inverter"
        >
          {/* Enclosure */}
          <rect
            x="25"
            y="20"
            width="70"
            height="50"
            rx="3"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Sine wave input */}
          <path d="M 33 45 Q 38 33, 43 45 T 53 45" stroke={strokeMuted} strokeWidth={strokeWidth} />
          {/* Conversion arrow */}
          <path
            d="M 57 45 L 65 45 M 62 42 L 65 45 L 62 48"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          {/* DC regulated output rail */}
          <line x1="69" y1="41" x2="87" y2="41" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <line
            x1="69"
            y1="49"
            x2="87"
            y2="49"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray="3 2"
          />
        </svg>
      )

    case 'thermodynamics':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="P-V-T Thermodynamic Chamber"
        >
          {/* Cylinder barrel */}
          <rect
            x="36"
            y="22"
            width="38"
            height="48"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Piston head & rod */}
          <rect
            x="38"
            y="38"
            width="34"
            height="6"
            fill="#faf9f6"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <line x1="55" y1="38" x2="55" y2="12" stroke={stroke} strokeWidth={strokeWidth * 1.5} />
          <line x1="46" y1="12" x2="64" y2="12" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Digital pressure manometer / sensor */}
          <circle cx="88" cy="46" r="10" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="88" y1="46" x2="93" y2="41" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <line x1="74" y1="46" x2="78" y2="46" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Thermal heat flux lines */}
          <path d="M 42 74 Q 45 78, 48 74 T 54 74" stroke={strokeMuted} strokeWidth={0.8} />
          <path d="M 56 74 Q 59 78, 62 74 T 68 74" stroke={strokeMuted} strokeWidth={0.8} />
        </svg>
      )

    case 'mobile-app':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Mobile Application & REST/BLE Architecture"
        >
          {/* Smartphone chassis wireframe */}
          <rect
            x="26"
            y="14"
            width="32"
            height="62"
            rx="4"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <line x1="37" y1="19" x2="47" y2="19" stroke={strokeMuted} strokeWidth={1} />
          <rect
            x="30"
            y="23"
            width="24"
            height="44"
            rx="1.5"
            stroke={strokeMuted}
            strokeWidth={0.8}
          />
          <line x1="38" y1="71" x2="46" y2="71" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Screen UI components */}
          <rect x="33" y="27" width="18" height="7" rx="1" stroke={stroke} strokeWidth={0.9} />
          <rect x="33" y="38" width="18" height="12" rx="1" stroke={strokeAccent} strokeWidth={1} />
          <circle cx="42" cy="59" r="3" stroke={stroke} strokeWidth={0.9} />
          {/* Bidirectional REST/BLE signal packet arrows */}
          <path
            d="M 62 36 L 80 36 M 76 33 L 80 36 L 76 39"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <path
            d="M 80 54 L 62 54 M 66 51 L 62 54 L 66 57"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Remote BLE / Cloud endpoint node */}
          <rect
            x="84"
            y="30"
            width="18"
            height="30"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <circle cx="93" cy="39" r="2.5" fill={strokeAccent} />
          <line x1="88" y1="48" x2="98" y2="48" stroke={strokeMuted} strokeWidth={1} />
          <line x1="88" y1="53" x2="96" y2="53" stroke={strokeMuted} strokeWidth={1} />
        </svg>
      )

    case 'neural-nlp':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Optical Character Scan Grid and 3-Layer Neural Graph"
        >
          {/* Optical Character Scan Grid */}
          <rect
            x="18"
            y="27"
            width="26"
            height="36"
            rx="1.5"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <line
            x1="27"
            y1="27"
            x2="27"
            y2="63"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          <line
            x1="35"
            y1="27"
            x2="35"
            y2="63"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          <line
            x1="18"
            y1="39"
            x2="44"
            y2="39"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          <line
            x1="18"
            y1="51"
            x2="44"
            y2="51"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          {/* Scanned character glyph + active scan beam */}
          <path d="M 24 54 L 31 33 L 38 54 M 26.5 47 L 35.5 47" stroke={stroke} strokeWidth={1.3} />
          <line x1="16" y1="43" x2="46" y2="43" stroke={strokeAccent} strokeWidth={1.2} />
          {/* 3-Layer Neural Network Graph */}
          {[28, 45, 62].map((iy) =>
            [22, 37, 53, 68].map((hy) => (
              <line
                key={`ih-${iy}-${hy}`}
                x1="58"
                y1={iy}
                x2="78"
                y2={hy}
                stroke={strokeMuted}
                strokeWidth={0.7}
              />
            )),
          )}
          {[22, 37, 53, 68].map((hy) =>
            [35, 55].map((oy) => (
              <line
                key={`ho-${hy}-${oy}`}
                x1="78"
                y1={hy}
                x2="98"
                y2={oy}
                stroke={strokeMuted}
                strokeWidth={0.7}
              />
            )),
          )}
          {/* Active forward-pass trace */}
          <path d="M 46 43 L 58 45 L 78 37 L 98 35" stroke={strokeAccent} strokeWidth={1.25} />
          {[28, 45, 62].map((iy) => (
            <circle
              key={`in-${iy}`}
              cx="58"
              cy={iy}
              r="2.8"
              fill="#faf9f6"
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
          ))}
          {[22, 37, 53, 68].map((hy) => (
            <circle
              key={`hn-${hy}`}
              cx="78"
              cy={hy}
              r="2.8"
              fill="#faf9f6"
              stroke={hy === 37 ? strokeAccent : stroke}
              strokeWidth={strokeWidth}
            />
          ))}
          {[35, 55].map((oy) => (
            <circle
              key={`on-${oy}`}
              cx="98"
              cy={oy}
              r="3"
              fill={oy === 35 ? strokeAccent : '#faf9f6'}
              stroke={oy === 35 ? strokeAccent : stroke}
              strokeWidth={strokeWidth}
            />
          ))}
        </svg>
      )

    case 'hydraulic-tank':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Hydraulic Column Tank, Venturi Valve and Level Gauge"
        >
          {/* Main overhead column tank */}
          <rect
            x="30"
            y="16"
            width="38"
            height="44"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          {/* Elevated structural support legs */}
          <line x1="34" y1="60" x2="34" y2="76" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="64" y1="60" x2="64" y2="76" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="26" y1="76" x2="72" y2="76" stroke={strokeMuted} strokeWidth={1} />
          {/* Internal fluid wave & level meniscus */}
          <path
            d="M 30 32 Q 39 29, 49 32 T 68 32"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <line
            x1="35"
            y1="42"
            x2="63"
            y2="42"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="3 3"
          />
          <line
            x1="35"
            y1="50"
            x2="63"
            y2="50"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="3 3"
          />
          {/* Graduated fluid level sight gauge on left */}
          <line x1="21" y1="20" x2="21" y2="56" stroke={stroke} strokeWidth={1} />
          <line x1="21" y1="20" x2="30" y2="20" stroke={strokeMuted} strokeWidth={0.8} />
          <line x1="21" y1="56" x2="30" y2="56" stroke={strokeMuted} strokeWidth={0.8} />
          <line x1="18" y1="32" x2="24" y2="32" stroke={strokeAccent} strokeWidth={1.3} />
          <line x1="19" y1="40" x2="23" y2="40" stroke={stroke} strokeWidth={0.8} />
          <line x1="19" y1="48" x2="23" y2="48" stroke={stroke} strokeWidth={0.8} />
          {/* Outlet discharge pipe & venturi/control valve */}
          <path
            d="M 49 60 L 49 69 L 76 69 M 90 69 L 103 69"
            stroke={stroke}
            strokeWidth={strokeWidth * 1.2}
          />
          <path
            d="M 76 64 L 90 74 L 90 64 L 76 74 Z"
            fill="#faf9f6"
            stroke={strokeAccent}
            strokeWidth={strokeWidth}
          />
          <line x1="83" y1="69" x2="83" y2="59" stroke={strokeAccent} strokeWidth={1} />
          <line x1="79" y1="59" x2="87" y2="59" stroke={strokeAccent} strokeWidth={1.2} />
          {/* Discharge flow arrow */}
          <path d="M 98 66 L 103 69 L 98 72" stroke={stroke} strokeWidth={strokeWidth} />
        </svg>
      )

    case 'shape-detection':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Geometric Polygon Bounding Boxes and Reticle Crosshairs"
        >
          {/* Camera reticle corners */}
          <path d="M 22 25 L 22 17 L 30 17" stroke={stroke} strokeWidth={strokeWidth * 1.4} />
          <path d="M 98 25 L 98 17 L 90 17" stroke={stroke} strokeWidth={strokeWidth * 1.4} />
          <path d="M 22 65 L 22 73 L 30 73" stroke={stroke} strokeWidth={strokeWidth * 1.4} />
          <path d="M 98 65 L 98 73 L 90 73" stroke={stroke} strokeWidth={strokeWidth * 1.4} />
          {/* Center reticle crosshair */}
          <line x1="55" y1="45" x2="65" y2="45" stroke={strokeMuted} strokeWidth={0.9} />
          <line x1="60" y1="40" x2="60" y2="50" stroke={strokeMuted} strokeWidth={0.9} />
          {/* Detected Triangle Polygon + Crimson Bounding Box */}
          <rect
            x="29"
            y="25"
            width="28"
            height="32"
            stroke={strokeAccent}
            strokeWidth={0.9}
            strokeDasharray="3 2"
          />
          <polygon points="43,30 33,53 53,53" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="43" cy="30" r="1.5" fill={strokeAccent} />
          <circle cx="33" cy="53" r="1.5" fill={strokeAccent} />
          <circle cx="53" cy="53" r="1.5" fill={strokeAccent} />
          {/* Detected Hexagon Polygon + Bounding Box */}
          <rect
            x="64"
            y="30"
            width="26"
            height="32"
            stroke={strokeAccent}
            strokeWidth={0.9}
            strokeDasharray="3 2"
          />
          <polygon
            points="77,34 86,40 86,52 77,58 68,52 68,40"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <circle cx="77" cy="46" r="2" fill={strokeAccent} />
        </svg>
      )

    case 'chemical-distillation':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Soxhlet Distillation Condenser and Filtration Mesh"
        >
          {/* Round-bottom boiling flask */}
          <circle cx="36" cy="61" r="13" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 27 63 Q 36 59, 45 63" stroke={strokeMuted} strokeWidth={0.9} />
          {/* Vertical Soxhlet extraction column + filtration mesh */}
          <rect x="31" y="20" width="10" height="29" stroke={stroke} strokeWidth={strokeWidth} />
          <line
            x1="31"
            y1="28"
            x2="41"
            y2="28"
            stroke={strokeAccent}
            strokeWidth={1.1}
            strokeDasharray="2 1.5"
          />
          <line
            x1="31"
            y1="35"
            x2="41"
            y2="35"
            stroke={strokeAccent}
            strokeWidth={1.1}
            strokeDasharray="2 1.5"
          />
          <line
            x1="31"
            y1="42"
            x2="41"
            y2="42"
            stroke={strokeAccent}
            strokeWidth={1.1}
            strokeDasharray="2 1.5"
          />
          {/* Overhead siphon / condenser bridge */}
          <path d="M 36 20 L 36 14 L 54 14 L 84 42" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Liebig water-jacket sleeve */}
          <rect
            x="62"
            y="19"
            width="22"
            height="10"
            rx="2"
            transform="rotate(42 62 19)"
            stroke={strokeAccent}
            strokeWidth={1}
          />
          {/* Receiving conical flask */}
          <path d="M 79 44 L 89 44 L 97 72 L 71 72 Z" stroke={stroke} strokeWidth={strokeWidth} />
          <line x1="74" y1="65" x2="94" y2="65" stroke={strokeAccent} strokeWidth={1} />
        </svg>
      )

    case 'real-time-analytics':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Real-Time Oscilloscope Waveform and FFT Spectrum Bars"
        >
          {/* Oscilloscope telemetry panel */}
          <rect
            x="20"
            y="14"
            width="80"
            height="32"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <line
            x1="20"
            y1="30"
            x2="100"
            y2="30"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          <line
            x1="60"
            y1="14"
            x2="60"
            y2="46"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          {/* Live time-series waveform */}
          <path
            d="M 24 30 L 32 30 L 37 19 L 43 40 L 49 23 L 55 36 L 62 28 L 70 18 L 76 39 L 83 25 L 90 30 L 96 30"
            stroke={strokeAccent}
            strokeWidth={1.3}
          />
          {/* FFT frequency spectrum histogram */}
          <line x1="20" y1="74" x2="100" y2="74" stroke={stroke} strokeWidth={strokeWidth} />
          {[
            { x: 26, h: 10, accent: false },
            { x: 35, h: 18, accent: false },
            { x: 44, h: 13, accent: false },
            { x: 53, h: 22, accent: true },
            { x: 62, h: 16, accent: false },
            { x: 71, h: 20, accent: true },
            { x: 80, h: 9, accent: false },
            { x: 89, h: 14, accent: false },
          ].map((bar) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={74 - bar.h}
              width="5"
              height={bar.h}
              stroke={bar.accent ? strokeAccent : stroke}
              fill={bar.accent ? strokeAccent : 'none'}
              fillOpacity={bar.accent ? 0.18 : 0}
              strokeWidth={1}
            />
          ))}
        </svg>
      )

    case 'rf-transmitter':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="RF Dipole Antenna and Frequency Modulated Carrier Wave"
        >
          {/* Dipole antenna mast & ground */}
          <line x1="34" y1="22" x2="34" y2="74" stroke={stroke} strokeWidth={strokeWidth * 1.4} />
          <line x1="24" y1="74" x2="44" y2="74" stroke={stroke} strokeWidth={strokeWidth} />
          {/* Top symmetric dipole arms */}
          <path d="M 18 22 L 50 22" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="34" cy="22" r="3" fill={strokeAccent} />
          <path
            d="M 24 30 C 28 24, 40 24, 44 30"
            stroke={strokeMuted}
            strokeWidth={0.8}
            strokeDasharray="2 2"
          />
          {/* RF Modulation Carrier Box & FM Waveform Envelope */}
          <rect
            x="48"
            y="34"
            width="54"
            height="32"
            rx="2"
            stroke={strokeMuted}
            strokeWidth={0.8}
          />
          <line
            x1="51"
            y1="50"
            x2="99"
            y2="50"
            stroke={strokeMuted}
            strokeWidth={0.6}
            strokeDasharray="2 2"
          />
          {/* FM modulated variable-pitch wave */}
          <path
            d="M 52 50 C 54 39, 58 39, 60 50 C 62 61, 66 61, 68 50 C 69 39, 71 39, 72 50 C 73 61, 75 61, 76 50 C 77 39, 79 39, 80 50 C 82 61, 87 61, 90 50 C 93 39, 97 39, 98 50"
            stroke={strokeAccent}
            strokeWidth={1.3}
          />
        </svg>
      )

    case 'biometric-wearable':
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Wearable Sensor Node and Biometric Pulse Trace"
        >
          {/* Wrist strap & wearable sensor dial */}
          <rect x="29" y="14" width="16" height="14" rx="2" stroke={strokeMuted} strokeWidth={1} />
          <rect x="29" y="62" width="16" height="14" rx="2" stroke={strokeMuted} strokeWidth={1} />
          <circle cx="37" cy="45" r="16" fill="#faf9f6" stroke={stroke} strokeWidth={strokeWidth} />
          <circle cx="37" cy="45" r="11" stroke={strokeMuted} strokeWidth={0.8} />
          <circle cx="37" cy="45" r="3" fill={strokeAccent} />
          {/* Wireless telemetry stream to ECG card */}
          <line
            x1="53"
            y1="45"
            x2="62"
            y2="45"
            stroke={strokeMuted}
            strokeWidth={0.9}
            strokeDasharray="2 2"
          />
          <rect
            x="62"
            y="28"
            width="40"
            height="34"
            rx="2"
            stroke={stroke}
            strokeWidth={strokeWidth}
          />
          <path
            d="M 66 46 L 73 46 L 76 38 L 80 55 L 84 34 L 88 49 L 92 46 L 98 46"
            stroke={strokeAccent}
            strokeWidth={1.3}
          />
        </svg>
      )

    default: // CAD / Drafting Tools
      return (
        <svg
          viewBox="0 0 120 90"
          width={width}
          height={height}
          className={`hardware-pictogram ${className}`}
          fill="none"
          role="img"
          aria-label="Engineering Drafting Tools"
        >
          {/* Drafting triangle */}
          <path d="M 32 70 L 88 70 L 32 20 Z" stroke={stroke} strokeWidth={strokeWidth} />
          <path d="M 42 64 L 72 64 L 42 38 Z" stroke={strokeMuted} strokeWidth={0.8} />
          {/* Caliper or ruler markings */}
          <line x1="48" y1="70" x2="48" y2="67" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <line x1="56" y1="70" x2="56" y2="67" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <line x1="64" y1="70" x2="64" y2="67" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <line x1="72" y1="70" x2="72" y2="67" stroke={strokeAccent} strokeWidth={strokeWidth} />
          <line x1="80" y1="70" x2="80" y2="67" stroke={strokeAccent} strokeWidth={strokeWidth} />
        </svg>
      )
  }
}
