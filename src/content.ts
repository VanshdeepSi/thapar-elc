// Logo, domains, leadership expertise and gallery photographs: https://elc-portal.pages.dev/.
// History, academic integration, facilities, project details and faculty portraits: supplied ELCWebsite.docx.
export const portalUrl = 'https://elc-portal.pages.dev'

// Source: ELCWebsite.docx, Centre and Facilities. These are documented figures, not live counters.
export const centreFacts = [
  {
    value: '2018',
    label: 'Established in January',
    detail: 'Early exposure to engineering practice.',
  },
  {
    value: '1–5',
    label: 'Undergraduate semesters',
    detail: 'Experiential activities through the first five semesters.',
  },
  {
    value: '3',
    label: 'Activity spaces',
    detail: '60 workbenches with power and internet access.',
  },
  {
    value: '3',
    label: 'Makerspaces',
    detail: 'Mechanical, electrical & electronics, and robotics.',
  },
]

export type CentrePhoto = {
  src: string
  preview?: string
  alt: string
  title: string
  description: string
  width: number
  height: number
  source: string
  kind: 'photo' | 'poster'
  context?: string
  mentors?: string
}

export const gallery: CentrePhoto[] = [
  {
    src: '/images/elc-students.webp',
    alt: 'Students working together with a laptop and electronics at ELC',
    title: 'Working together',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p3',
    kind: 'photo',
    description:
      'A shared workspace brings students together around laptops, electronics and a practical engineering problem. The work combines discussion, assembly and hands-on experimentation.',
  },
  {
    src: '/images/elc-mentorship.webp',
    alt: 'Faculty discussing a robotic arm project with students at ELC',
    title: 'Learning with mentors',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p7',
    kind: 'photo',
    description:
      'Students and faculty discuss a robotic arm prototype at the centre. Faculty guidance connects the design decisions made at the workbench with the engineering principles behind them.',
  },
  {
    src: '/images/elc-robotics.webp',
    alt: 'A student-built robotic arm with its electronic control system',
    title: 'An idea, made real',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p9',
    kind: 'photo',
    description:
      'A robotic arm brings a mechanical assembly, actuators, wiring and an electronic control system together in one working prototype. Building and testing the system is part of the learning experience.',
  },
  {
    src: '/images/elc-tools-session.webp',
    alt: 'Students using laptops during a group learning session in a Thapar lecture hall',
    title: 'Learning the tools',
    description:
      'Students work with laptops during a group session. Learning to use development tools is an early step towards the design, programming and testing involved in practical activities.',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p2',
    kind: 'photo',
  },
  {
    src: '/images/elc-arm-team.webp',
    alt: 'Students and a mentor discussing a red robotic-arm assembly at a workbench',
    title: 'Designing a robotic arm',
    description:
      'A team examines a robotic-arm assembly with a mentor. Mechanical joints, wiring and control decisions come together at the workbench, where the design can be discussed and tested.',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p4',
    kind: 'photo',
  },
  {
    src: '/images/elc-workspace.webp',
    alt: 'Students and faculty working across several tables in an ELC activity workspace',
    title: 'At the workbench',
    description:
      'An activity workspace brings several teams together around shared tables. Students can work on their own assemblies while discussing ideas and seeking guidance from faculty.',
    width: 400,
    height: 266,
    source: 'Thapar ELC gallery, photograph p6',
    kind: 'photo',
  },
]

export const learningAreas = [
  {
    title: 'Robotics & autonomous systems',
    description:
      'Build an understanding of motion, control and navigation through robotic arms and autonomous systems.',
    detail:
      'The portal’s robotics domain covers autonomous quadcopters, 6-axis industrial arms and kinematic control. In the undergraduate robotic-arm activity, students design and assemble an arm, program its movement using Arduino, and test and refine its behaviour.',
    tools: 'Arduino, actuators and motors, robotic arms, navigation and simulation tools.',
  },
  {
    title: 'Industrial automation & PLCs',
    description:
      'Explore how mechanical systems, sensors and programmable controllers work together.',
    detail:
      'Students encounter assembly simulation, pneumatic valve terminals and communication through supervisory control and data acquisition (SCADA). These activities connect control logic with the physical processes used in industrial systems.',
    tools: 'Programmable logic controllers, pneumatic systems, sensors and SCADA communication.',
  },
  {
    title: 'Applied AI & machine vision',
    description:
      'Connect data and intelligent software with practical sensing and engineering applications.',
    detail:
      'The centre’s focus includes NVIDIA Jetson edge computing, object classification, defect detection and robotic visual servoing. The supplied learning activities also introduce image processing, handwriting recognition and the use of machine learning with sensor data.',
    tools: 'NVIDIA Jetson, Python, computer vision libraries and machine learning frameworks.',
  },
  {
    title: 'Industry mentorship',
    description:
      'Work with faculty coordinators and industry experts on open-ended engineering problems.',
    detail:
      'ELC supports self-explored learning and exposure to standard industrial practices. Faculty and industry mentorship helps students connect their design choices with real applications, while the portal provides access to activity evidence and verifiable credentials.',
    tools:
      'Faculty-led research, collaborative projects, activity proofs and the credential ledger.',
  },
]

export const learningJourney = [
  {
    title: 'Understand the problem',
    description:
      'Start with a real need, explore the constraints and decide what a useful solution should do.',
  },
  {
    title: 'Design and build',
    description:
      'Work in a small team to turn the idea into a design, an assembly or a software prototype.',
  },
  {
    title: 'Test and improve',
    description:
      'Program, measure and test the solution. Use what you discover to refine the next version.',
  },
  {
    title: 'Connect the learning',
    description:
      'Apply course fundamentals, share the work and carry that experience into larger projects.',
  },
]

export const projects = [
  {
    name: 'THAR-EV',
    id: 'thar-ev',
    facultyIds: ['r-k-duvedi'],
    challenge:
      'Convert an existing diesel Thar into an electric vehicle through interdisciplinary engineering.',
    built:
      'A working electric conversion, with the first fully functional version completed in March 2023.',
    evidence:
      'Development began in November 2018. The brief records the functional milestone and credits the interdisciplinary student team and its mentors.',
    field: 'Electric mobility',
    category: 'Interdisciplinary student team',
    period: '2018–2023',
    description:
      'An interdisciplinary student team converted a diesel Thar into an electric vehicle, bringing mechanical and electrical engineering together in a working conversion.',
    photo: {
      src: '/images/project-thar-ev.webp',
      preview: '/images/project-thar-ev-preview.webp',
      title: 'THAR-EV',
      alt: 'The THAR-EV team beside a converted Thar with its bonnet open',
      width: 493,
      height: 368,
      kind: 'photo',
      context: 'Student team · November 2018–March 2023',
      description:
        'The ELC brief documents an interdisciplinary student team converting a diesel Thar into an electric vehicle. Work began in November 2018, and the first fully functional version was completed in March 2023. The photograph shows the vehicle and team with the bonnet open.',
      mentors: 'Mr. A. S. Jawanda, Dr. R. K. Duvedi, Dr. Gagandeep Kaur and Dr. Nirbhowjap Singh.',
      source: 'ELC centre brief, THAR-eV Project',
    } satisfies CentrePhoto,
  },
  {
    name: 'Outdoor autonomous vehicle',
    id: 'outdoor-autonomous-vehicle',
    facultyIds: ['r-k-duvedi', 'bikramjit-sharma'],
    challenge:
      'Create a custom outdoor vehicle test system for electronic control of driving, steering and braking.',
    built:
      'An outdoor vehicle test platform designed around drive-by-wire, steer-by-wire and brake-by-wire capabilities.',
    evidence:
      'The project began in January 2019. Faculty and students showcased its functional prototype at the Military Literature Festival in Patiala on 28–29 January 2023.',
    field: 'Autonomous systems',
    category: 'Faculty-mentored project',
    period: 'Started 2019',
    description:
      'A custom outdoor vehicle test system designed to explore electronic control of driving, steering and braking, with an exposed chassis built for experimentation.',
    photo: {
      src: '/images/project-autonomous-vehicle.webp',
      preview: '/images/project-autonomous-vehicle-preview.webp',
      title: 'Outdoor autonomous vehicle',
      alt: 'The autonomous-vehicle project team beside an open-chassis vehicle on the campus lawn',
      width: 965,
      height: 554,
      kind: 'photo',
      context: 'Faculty-mentored project · Started January 2019',
      description:
        'ELC initiated the project in January 2019 to create a custom outdoor autonomous-vehicle test system capable of drive-by-wire, steer-by-wire and brake-by-wire operation. The photograph shows the project team beside the vehicle’s exposed chassis, with its seat, steering and mechanical assemblies visible.',
      mentors: 'Dr. Hem Dutt Joshi, Dr. R. K. Duvedi, Dr. Kulbir Singh and Dr. Bikramjit Sharma.',
      source: 'ELC centre brief, Design and Fabrication of outdoor Autonomous Vehicle System',
    } satisfies CentrePhoto,
  },
  {
    name: 'Materials-testing machines',
    id: 'materials-testing-machines',
    facultyIds: [],
    challenge:
      'Develop machines for experimental materials testing during a student summer internship.',
    built:
      'Assembled materials-testing equipment, shown with the student team in the original project photograph.',
    evidence:
      'Documented as Development of Materials Testing Machines, ELC Summer Internship 2024.',
    field: 'Mechanical engineering',
    category: 'Student summer internship',
    period: '2024',
    description:
      'Students developed materials-testing machines during ELC’s 2024 summer internship, turning mechanical assemblies into equipment for experimental testing.',
    photo: {
      src: '/images/project-materials-testing.webp',
      preview: '/images/project-materials-testing-preview.webp',
      title: 'Materials-testing machines',
      alt: 'Student internship team standing behind assembled materials-testing machines at ELC',
      width: 1366,
      height: 758,
      kind: 'photo',
      context: 'Student summer internship · 2024',
      description:
        'The ELC centre brief identifies this photograph as Development of Materials Testing Machines, ELC Summer Internship 2024. It shows the student team with the machines they assembled, connecting engineering design with the practical work of building test equipment.',
      source: 'ELC centre brief, Development of Materials Testing Machines, Summer Internship 2024',
    } satisfies CentrePhoto,
  },
  {
    name: 'Autonomous self-balancing robot',
    id: 'autonomous-self-balancing-robot',
    facultyIds: [],
    challenge:
      'Design a compact robotic system that can maintain its balance using sensing and control.',
    built:
      'A robot combining mechanical design, sensors, electronics and a control system. The poster shows both its CAD model and hardware.',
    evidence:
      'The original ELC Summer Internship 2025 poster presents the methodology, software, control approach and student-team credits.',
    field: 'Robotics & control',
    category: 'Student summer internship',
    period: '2025',
    description:
      'A self-balancing robot combines mechanical design, sensors and a control system. The student poster documents the CAD model, hardware and programming approach.',
    photo: {
      src: '/images/project-self-balancing-robot.webp',
      preview: '/images/project-self-balancing-robot-preview.webp',
      title: 'Autonomous self-balancing robot',
      alt: 'Original student poster showing a self-balancing robot, its CAD model, methodology and team',
      width: 1228,
      height: 711,
      kind: 'poster',
      context: 'Student summer internship · 2025',
      description:
        'This original ELC Summer Internship 2025 poster documents an autonomous self-balancing robot. It brings the CAD model, robot hardware, software and control system together with the student team’s methodology and conclusions.',
      source: 'ELC centre brief, Autonomous Self-balancing Robot, Summer Internship 2025',
    } satisfies CentrePhoto,
  },
  {
    name: 'Cyclone detection model',
    id: 'cyclone-detection-model',
    facultyIds: [],
    challenge:
      'Use satellite imagery to develop a cyclone-detection model and make it accessible through a graphical interface.',
    built:
      'A cyclone-detection model with a cross-platform graphical interface, documented in the student project poster.',
    evidence:
      'The original ELC Summer Internship 2023 poster records the problem statement, methodology, results and team credits.',
    field: 'Satellite imagery & computing',
    category: 'Student summer internship',
    period: '2023',
    description:
      'A student project applies satellite imagery to cyclone detection and presents the model through a graphical interface. Explore the original poster for the team’s methodology.',
    photo: {
      src: '/images/project-cyclone-detection.webp',
      preview: '/images/project-cyclone-detection-preview.webp',
      title: 'Cyclone detection model',
      alt: 'Original student poster titled Cyclone Detection Model, using Satellite Imagery, and deployment on cross-platform GUI',
      width: 2500,
      height: 1406,
      kind: 'poster',
      context: 'Student summer internship · 2023',
      description:
        'The ELC Summer Internship 2023 poster presents a cyclone-detection model using satellite imagery and a cross-platform graphical interface. Open the full-size poster to read the original problem statement, methodology, results and team credits.',
      source: 'ELC centre brief, Cyclone Detection Model, Summer Internship 2023',
    } satisfies CentrePhoto,
  },
  {
    name: 'Jee-1 mechanical ventilator',
    id: 'jee-1-mechanical-ventilator',
    facultyIds: ['r-k-duvedi', 'bikramjit-sharma'],
    challenge:
      'Develop an Ambu-bag-based mechanical ventilator under a project from CIBioD, PGIMER, Chandigarh.',
    built:
      'The Jee-1 mechanical ventilator, developed between June 2020 and January 2021 by the faculty team credited in the brief.',
    evidence:
      'The centre brief includes the device photograph, development dates and faculty credits.',
    field: 'Healthcare engineering',
    category: 'Faculty-led research',
    period: '2020–2021',
    description:
      'An Ambu-bag-based mechanical ventilator developed under a project from CIBioD, PGIMER, Chandigarh, between June 2020 and January 2021.',
    photo: {
      src: '/images/project-jee-1.webp',
      preview: '/images/project-jee-1-preview.webp',
      title: 'Jee-1 mechanical ventilator',
      alt: 'The JEE-1 mechanical ventilator showing its enclosure and Ambu-bag mechanism',
      width: 1142,
      height: 636,
      kind: 'photo',
      context: 'Faculty-led research · June 2020–January 2021',
      description:
        'Jee-1 is an Ambu-bag-based mechanical ventilator developed under a project from CIBioD, PGIMER, Chandigarh. The ELC brief records development between June 2020 and January 2021 and credits the faculty team below.',
      mentors: 'Dr. R. K. Duvedi, Dr. Bikramjit Sharma and Dr. Mandeep Singh.',
      source: 'ELC centre brief, Jee-1: Ambu-bag based Mechanical Ventilator',
    } satisfies CentrePhoto,
  },
]

export const leaders = [
  {
    id: 'r-k-duvedi',
    name: 'Dr. R. K. Duvedi',
    role: 'Head, ELC & Associate Dean',
    department: 'Mechanical Engineering',
    specialisation: 'CAD/CAM robotics, multi-axis CNC machining and mechatronics.',
    email: 'rkduvedi@thapar.edu',
    photo: '/images/faculty-r-k-duvedi.webp',
    photoPosition: '50% 35%',
  },
  {
    id: 'sharad-saxena',
    name: 'Dr. Sharad Saxena',
    role: 'Coordinator, ELC',
    department: 'Computer Science & Engineering',
    specialisation: 'Wireless sensor networks, IoT, cloud computing and ad-hoc systems.',
    email: 'sharad.saxena@thapar.edu',
    photo: '/images/faculty-sharad-saxena.webp',
    photoPosition: '50% 30%',
  },
]
