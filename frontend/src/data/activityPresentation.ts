import type { Activity } from './activities'

// Short verified tool labels taken from each activity's documented equipment and process.
const tools: Record<string, string[]> = {
  'design-tools': ['Python', 'Arduino', 'GitHub'],
  'air-thermodynamics': ['Pressure sensors', 'Syringes', 'Water bath'],
  'robotic-arm-arduino': ['Arduino', 'Actuators', 'Motors'],
  'mobile-app-development': ['Android Studio', 'Flutter', 'Device emulators'],
  'overhead-storage-tank': ['Spreadsheets', 'Design calculations', 'Pipe standards'],
  'shape-detection-python': ['Python', 'Image processing', 'Computers'],
  'iot-home-automation': ['Arduino / STM kit', 'LEDs'],
  'iot-cloud-edge': ['Arduino', 'IoT sensors', 'Cloud & edge devices'],
  'secure-network-configuration': ['Routers & switches', 'Firewalls', 'Encryption'],
  'handwriting-recognition-nlp': ['Python', 'CNN / RNN models', 'Text datasets'],
  'agri-residue-dye-adsorption': ['UV–Vis spectrophotometer', 'Agri-residue', 'Glassware'],
  'power-supply-design': ['Soldering station', 'Multimeter', 'PCB'],
  'dc-motor-rewinding': ['DC motor', 'Armature winding', 'Performance testing'],
  'wearable-healthcare': ['Wearable sensors', 'Machine learning', 'Computers'],
  'ethical-hacking': ['Nmap', 'Lab networks', 'Security testing'],
  'computer-vision-ar-vr': ['Python', 'Computer vision', 'Design software'],
  'wastewater-treatment': ['Water-quality data', 'Design calculations', 'Spreadsheets'],
  'iot-systems': ['Arduino / ESP32', 'Sensors', 'Wi-Fi / Bluetooth'],
  'robotic-arm-control': ['Arduino Uno', 'Robotic arm'],
  'vision-voice-robot': ['Robotic kits', 'Camera & voice modules', 'Obstacle course'],
  'iot-remote-monitoring': ['IoT sensors', 'Networking devices', 'Security tools'],
  'real-time-data-analysis': ['Streaming data', 'APIs / WebSockets', 'Analysis tools'],
  'oil-extraction': ['Soxhlet setup', 'Clevenger apparatus', 'Heating equipment'],
  'hdl-digital-clock': ['Xilinx Vivado', 'HDL', 'Simulation'],
  'fm-radio-transmitter': ['Soldering station', 'Multimeter', 'Spectral analyser'],
  'switch-mode-power-amplifier': ['H-bridge inverter', 'PCB', 'DC power supply'],
}

export type ActivityPhoto = {
  src: string
  alt: string
  caption: string
  source: string
  width: number
  height: number
}

// Every single one of the 26 activities has its own unique, non-repeated photograph.
const photos: Record<string, ActivityPhoto> = {
  'design-tools': {
    src: '/images/act-design-tools.jpg',
    alt: 'Engineering desk with CAD wireframe laptop, calipers, sketchbook, and Arduino board',
    caption: 'Design, CAD, and starter tools workbench',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'air-thermodynamics': {
    src: '/images/studio-process-chem.jpg',
    alt: 'Borosilicate columns with pressure gauge and water bath on a chemical engineering bench',
    caption: 'Thermodynamics & process engineering apparatus',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'robotic-arm-arduino': {
    src: '/images/elc-arm-team.webp',
    alt: 'ELC students collaborating around a red articulated robotic arm at a studio workbench',
    caption: 'Robotic-arm assembly with student team at ELC',
    source: 'Thapar ELC gallery',
    width: 400,
    height: 266,
  },
  'mobile-app-development': {
    src: '/images/act-mobile-app.jpg',
    alt: 'Smartphone wireframe mockup connected by USB to a laptop displaying application flow diagrams',
    caption: 'Mobile application prototyping & UI flow desk',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'overhead-storage-tank': {
    src: '/images/act-storage-tank.jpg',
    alt: 'Laboratory-scale cylindrical overhead water storage tank with PVC risers, valves, and pressure gauge',
    caption: 'Overhead storage tank hydraulic bench model',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'shape-detection-python': {
    src: '/images/act-shape-detection.jpg',
    alt: 'Computer vision bounding-box object detection running on everyday tabletop items',
    caption: 'Object and shape detection with computer vision',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 823,
  },
  'iot-home-automation': {
    src: '/images/act-iot-home.jpg',
    alt: 'Hand-soldered Arduino USB microcontroller board wired for home automation prototyping',
    caption: 'Arduino controller board for smart switching',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 853,
  },
  'iot-cloud-edge': {
    src: '/images/act-iot-cloud.jpg',
    alt: 'Edge gateway box wired to breadboard sensors beside an ethernet switch and telemetry dashboard',
    caption: 'Edge-to-cloud IoT telemetry setup',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'secure-network-configuration': {
    src: '/images/act-network-sec.jpg',
    alt: 'University network switch rack with patched blue cables and hardware firewall enclosure',
    caption: 'Managed switch & firewall lab rack',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'handwriting-recognition-nlp': {
    src: '/images/act-handwriting-nlp.jpg',
    alt: 'Open handwritten notebook beside a graphics tablet and laptop showing neural network diagrams',
    caption: 'Handwriting recognition & NLP modeling desk',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'agri-residue-dye-adsorption': {
    src: '/images/act-dye-adsorption.jpg',
    alt: 'Benchtop UV-Vis spectrophotometer used for dye adsorption absorbance measurements',
    caption: 'UV–Vis spectrophotometry apparatus',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 937,
  },
  'power-supply-design': {
    src: '/images/act-power-supply.jpg',
    alt: 'Close-up of PCB soldering and hot-air rework during power-supply assembly',
    caption: 'Soldering & PCB assembly bench',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 853,
  },
  'dc-motor-rewinding': {
    src: '/images/studio-power-motor.jpg',
    alt: 'Copper-wound DC motor stator beside a compact transformer core and test probes',
    caption: 'Electrical machines & stator winding bench',
    source: 'ELC studio visual reference',
    width: 1344,
    height: 756,
  },
  'wearable-healthcare': {
    src: '/images/act-wearable-health.jpg',
    alt: 'Wearable smartwatch sensor hardware used for biometric health monitoring',
    caption: 'Wearable healthcare sensing hardware',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 720,
  },
  'ethical-hacking': {
    src: '/images/act-ethical-hacking.jpg',
    alt: 'Modern server room corridor with aligned network equipment racks',
    caption: 'Network security & penetration-testing infrastructure',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 854,
  },
  'computer-vision-ar-vr': {
    src: '/images/act-cv-arvr.jpg',
    alt: 'User testing a standalone virtual reality headset during an interactive demo',
    caption: 'Spatial computing & VR/AR interface testing',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 854,
  },
  'wastewater-treatment': {
    src: '/images/act-wastewater.jpg',
    alt: 'Municipal water treatment plant basins and process facility',
    caption: 'Wastewater & water-quality treatment facility',
    source: 'Wikimedia Commons',
    width: 1088,
    height: 622,
  },
  'iot-systems': {
    src: '/images/act-iot-esp32.jpg',
    alt: 'ESP32 development board connected via jumper wires to a UART USB adapter over pinout sheet',
    caption: 'ESP32 embedded IoT wiring bench',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 960,
  },
  'robotic-arm-control': {
    src: '/images/act-robot-arm-kinematics.jpg',
    alt: 'Articulated humanoid and robotic-arm kinematics showcase illuminated in deep blue',
    caption: 'Robotic kinematics & multi-axis motion control',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 859,
  },
  'vision-voice-robot': {
    src: '/images/act-vision-voice-bot.jpg',
    alt: 'AMOR autonomous mobile robot operating outdoors with onboard sensing mast',
    caption: 'Autonomous mobile robotics field testbed',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 851,
  },
  'iot-remote-monitoring': {
    src: '/images/act-iot-remote.jpg',
    alt: 'Solar-powered automatic remote weather station transmitting field telemetry',
    caption: 'Remote solar-powered telemetry station',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 960,
  },
  'real-time-data-analysis': {
    src: '/images/act-realtime-data.jpg',
    alt: 'Digital oscilloscope screen displaying real-time sinusoidal waveforms',
    caption: 'Real-time waveform & signal stream capture',
    source: 'Wikimedia Commons',
    width: 1183,
    height: 676,
  },
  'oil-extraction': {
    src: '/images/act-oil-extraction.jpg',
    alt: 'Clear borosilicate round-bottom distillation flasks arranged in a chemistry lab',
    caption: 'Distillation & essential-oil extraction glassware',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 960,
  },
  'hdl-digital-clock': {
    src: '/images/act-fpga-clock.jpg',
    alt: 'Illuminated red seven-segment digital clock readout in dark studio lighting',
    caption: 'Seven-segment digital clock display output',
    source: 'Wikimedia Commons',
    width: 787,
    height: 450,
  },
  'fm-radio-transmitter': {
    src: '/images/act-fm-transmitter.jpg',
    alt: 'Benchtop RF radio transceiver with tuning dial and digital frequency display',
    caption: 'RF tuning & FM transmission test bench',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 960,
  },
  'switch-mode-power-amplifier': {
    src: '/images/act-hbridge-inverter.jpg',
    alt: 'Close-up of surface-mount power MOSFET switching devices beside a matchstick for scale',
    caption: 'Power MOSFET switching devices for H-bridge inverters',
    source: 'Wikimedia Commons',
    width: 1280,
    height: 934,
  },
}

export function getActivityFallbackSvg(department: string, semester: number): string {
  const safeDept = department.replace(/[<>&"']/g, '').slice(0, 26).toUpperCase()
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" width="640" height="400"><rect width="640" height="400" fill="#132B4C"/><g stroke="rgba(246,244,239,0.09)" stroke-width="1"><path d="M0 80h640M0 160h640M0 240h640M0 320h640M80 0v400M160 0v400M240 0v400M320 0v400M400 0v400M480 0v400M560 0v400"/></g><rect x="28" y="28" width="584" height="344" fill="none" stroke="rgba(246,244,239,0.22)" stroke-width="1.5"/><path d="M220 200h200M320 120v160" stroke="rgba(190,30,45,0.65)" stroke-width="1.5" stroke-dasharray="4 4"/><circle cx="320" cy="200" r="46" fill="none" stroke="#F6F4EF" stroke-width="1.8"/><circle cx="320" cy="200" r="7" fill="#BE1E2D"/><text x="48" y="346" fill="#F6F4EF" font-family="monospace" font-size="14" letter-spacing="2">SEM ${semester} · ${safeDept}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

export function getActivityPresentation(activity: Activity) {
  return {
    tools: tools[activity.slug] ?? [],
    photo: photos[activity.slug] ?? photos['design-tools'],
  }
}

export const activityTopics = [
  { label: 'Robotics', query: 'robot' },
  { label: 'IoT', query: 'iot' },
  { label: 'Python', query: 'python' },
  { label: 'Design', query: 'design' },
]
