export const projects = [
  {
    id: 'thar',
    number: '01',
    title: 'A new kind of drive.',
    name: 'THAR–EV',
    category: 'ELECTRIC MOBILITY',
    image: '/images/thar-ev.webp',
    description:
      'A diesel Thar, reimagined as an electric vehicle by an interdisciplinary team of more than 150 TIET students.',
    detail:
      'Beginning in November 2018, students worked across disciplines to convert a diesel Thar into an electric vehicle. The first fully functional version was ready in March 2023. The project brought mechanical design, electrical systems, and collaborative problem-solving into one real-world engineering challenge.',
    mentors: 'A. S. Jawanda, Dr. R. K. Duvedi, Dr. Gagandeep Kaur, and Dr. Nirbhowjap Singh',
    year: '2018–2023',
    outcome: 'A fully functional electric vehicle, built through interdisciplinary collaboration.',
  },
  {
    id: 'autonomous',
    number: '02',
    title: 'Built to find its own way.',
    name: 'AUTONOMOUS VEHICLE',
    category: 'ROBOTICS & AUTOMATION',
    image: '/images/autonomous-vehicle.webp',
    description:
      'An outdoor autonomous test vehicle, engineered for drive-by-wire, steer-by-wire, and brake-by-wire control.',
    detail:
      'Initiated in January 2019, the project explores a custom-designed outdoor autonomous vehicle test system. Students and faculty bring together mechanical systems, electronics, and intelligent control. Its functional prototype was showcased at the Military Literature Festival in Patiala in January 2023.',
    mentors: 'Dr. Hem Dutt Joshi, Dr. R. K. Duvedi, Dr. Kulbir Singh, and Dr. Bikramjit Sharma',
    year: 'SINCE 2019',
    outcome: 'An outdoor test platform for autonomous systems and vehicle control.',
  },
  {
    id: 'jee',
    number: '03',
    title: 'Engineering a helping breath.',
    name: 'JEE–1 VENTILATOR',
    category: 'HEALTHCARE ENGINEERING',
    image: '/images/ventilator.webp',
    description:
      'An Ambu-bag based mechanical ventilator, developed with CIBioD, PGIMER, Chandigarh.',
    detail:
      'Developed between June 2020 and January 2021 under a project from CIBioD at PGIMER, Chandigarh, Jee-1 demonstrates how engineering design can respond to practical healthcare needs. The team developed an Ambu-bag based mechanical ventilator through fabrication, integration, and testing.',
    mentors: 'Dr. R. K. Duvedi, Dr. Bikramjit Sharma, and Dr. Mandeep Singh',
    year: '2020–2021',
    outcome:
      'An Ambu-bag based mechanical ventilator prototype developed for a healthcare engineering project.',
  },
]

export const semesters = [
  {
    title: 'Start with curiosity.',
    description:
      'Get familiar with the tools. Make your first circuit. See a classroom concept come to life.',
    activities: [
      {
        name: 'Design & development tools',
        department: 'Computer Science',
        detail:
          'Explore mobile development, data analytics, computer vision, cybersecurity, and robotics tools through introductory online sessions.',
      },
      {
        name: 'PCB design & fabrication',
        department: 'Electronics',
        detail:
          'Create a CAD mask, transfer it to a circuit board, and etch a printed circuit while learning safe chemical handling.',
      },
      {
        name: 'The P–V–T behaviour of air',
        department: 'Chemical Engineering',
        detail:
          'Design and assemble experimental setups to investigate isobaric, isothermal, and adiabatic conditions, and compare the results with theory.',
      },
    ],
  },
  {
    title: 'Turn an idea into a prototype.',
    description:
      'Connect hardware and software. Design, build, and test something that solves a real problem.',
    activities: [
      {
        name: 'Robotic arm / Arduino programming',
        department: 'Computer Science',
        detail:
          'Design, build, program, and test a robotic arm to accomplish an open-ended challenge using Arduino, motors, and actuators.',
      },
      {
        name: 'Mobile app development',
        department: 'Computer Science',
        detail:
          'Identify a real-world problem and take a mobile application through concept, wireframes, development, and testing.',
      },
      {
        name: 'IoT-based home automation',
        department: 'Electrical & Instrumentation',
        detail:
          'Explore hardware and software interfacing for smart lighting using an Arduino or STM-based microcontroller and IoT tools.',
      },
    ],
  },
  {
    title: 'Connect. Analyse. Improve.',
    description:
      'Work with connected systems, real data, and engineering constraints. Find out what your design can do.',
    activities: [
      {
        name: 'IoT — cloud & edge',
        department: 'Computer Science',
        detail:
          'Collect sensor data, write Arduino code, and deploy and verify an IoT solution on an edge or cloud platform.',
      },
      {
        name: 'Textile dye adsorption',
        department: 'Chemical Engineering',
        detail:
          'Prepare a low-cost agricultural-residue adsorbent and evaluate its ability to remove textile dyes from wastewater.',
      },
      {
        name: 'Power supply design',
        department: 'Electronics & Communication',
        detail:
          'Design, assemble, and test a power supply while learning component identification, circuit troubleshooting, and safe equipment use.',
      },
    ],
  },
  {
    title: 'Build for the world around you.',
    description:
      'Take on challenges in healthcare, sustainability, and automation. Refine your work through testing.',
    activities: [
      {
        name: 'Healthcare wearable sensors',
        department: 'Computer Science',
        detail:
          'Collect wearable sensor data and train machine learning models for a health monitoring and management problem.',
      },
      {
        name: 'Wastewater treatment plant design',
        department: 'Chemical Engineering',
        detail:
          'Analyse wastewater quality, choose treatment technologies, and design an integrated scheme to meet applicable discharge standards.',
      },
      {
        name: 'Robotic arm control',
        department: 'Electrical & Instrumentation',
        detail:
          'Simulate trajectories, then control a four-degree-of-freedom robotic arm using four servo motors and an Arduino Uno.',
      },
    ],
  },
  {
    title: 'Bring it all together.',
    description:
      'Combine the skills you’ve built. Take on more ambitious systems and prepare for your next big project.',
    activities: [
      {
        name: 'Vision & voice-enabled bot',
        department: 'Computer Science',
        detail:
          'Build and test a robotic system with camera and voice modules, then guide it through an obstacle course using remote control and voice commands.',
      },
      {
        name: 'HDL digital clock implementation',
        department: 'Electronics & Computer Engineering',
        detail:
          'Write, simulate, and synthesise a hardware description language implementation of a digital clock using Xilinx Vivado.',
      },
      {
        name: 'Essential & edible oil extraction',
        department: 'Chemical Engineering',
        detail:
          'Use Soxhlet extraction and Clevenger apparatus to extract oils, exploring heating, condensation, and the influence of operating conditions.',
      },
    ],
  },
]

export const spaces = [
  {
    number: '01',
    title: 'Mechanical',
    text: 'From a sketch to something you can hold.',
    equipment: '3D printing · CNC laser cutting · Welding · Fabrication',
    icon: 'mechanical',
  },
  {
    number: '02',
    title: 'Electrical & electronics',
    text: 'Give your idea a circuit. And a spark.',
    equipment: 'PCB fabrication · Assembly stations · System testing',
    icon: 'electrical',
  },
  {
    number: '03',
    title: 'Robotics & autonomous systems',
    text: 'Build things that sense, move, and respond.',
    equipment: 'Robotics · PCB 3D printing · Drone testing',
    icon: 'robotics',
  },
]
