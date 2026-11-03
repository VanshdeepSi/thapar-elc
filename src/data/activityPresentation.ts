import { gallery } from '../content'
import type { Activity } from './activities'

// Short tool labels taken from each activity's documented equipment and process.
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

function galleryPhoto(index: number, caption: string): ActivityPhoto {
  const photo = gallery[index]
  return {
    src: photo.src,
    alt: photo.alt,
    caption,
    source: photo.source,
    width: photo.width,
    height: photo.height,
  }
}

// Gallery photographs provide clearly captioned learning context, not proof of a particular cohort.
const photos: Record<string, ActivityPhoto> = {
  'design-tools': galleryPhoto(3, 'Learning sessions at Thapar'),
  'robotic-arm-arduino': galleryPhoto(4, 'Robotic-arm work at ELC'),
  'mobile-app-development': galleryPhoto(0, 'Computing and teamwork at ELC'),
  'iot-cloud-edge': galleryPhoto(0, 'Computing and electronics at ELC'),
  'secure-network-configuration': galleryPhoto(3, 'Learning sessions at Thapar'),
  'handwriting-recognition-nlp': galleryPhoto(0, 'Computing and teamwork at ELC'),
  'computer-vision-ar-vr': galleryPhoto(3, 'Learning sessions at Thapar'),
  'robotic-arm-control': {
    src: '/images/elc-arm-closeup.webp',
    alt: 'A red robotic-arm assembly with wiring at an ELC workbench',
    caption: 'Robotic-arm work at ELC',
    source: 'Thapar ELC gallery, photograph p10',
    width: 400,
    height: 266,
  },
}

export function getActivityPresentation(activity: Activity) {
  return { tools: tools[activity.slug] ?? [], photo: photos[activity.slug] }
}

export const activityTopics = [
  { label: 'Robotics', query: 'robot' },
  { label: 'IoT', query: 'iot' },
  { label: 'Python', query: 'python' },
  { label: 'Design', query: 'design' },
]
