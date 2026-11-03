# ELC portal frontend

A public portal frontend for the Experiential Learning Centre at Thapar Institute of Engineering & Technology, Patiala. Built with React, TypeScript, React Router, Vite and Framer Motion.

```sh
npm install
npm run dev
npm run build
```

The white homepage uses the official navy/red ELC logo, Inter typography and a simple institutional header and footer. The hero balances the centered logo with a short introduction and one “Explore activities” action, using tighter spacing and a slightly larger desktop mark. Each original blue logo block, including its white letter, spins around its own horizontal axis in E → L → C order when hovered or activated by tap, Enter or Space. The overall mark and red caption remain stationary. Operating-system reduced-motion preferences disable the animation and cancel active spins.

The hero fills the viewport, and the page uses fluid margins across the full screen. The continuous information page introduces ELC’s history, academic integration, learning areas, design process, facilities, documented projects and leadership. Domain disclosures provide more detail on practical activities and tools. Six genuine centre photographs and four featured project stories open an accessible viewer with previous/next controls, keyboard navigation, source captions, original-size artwork links and focus restoration. On small screens the activity photo strip supports swiping. Project images use lightweight previews; full-size photos and posters load when the viewer opens.

A sticky institutional header, a thin reading-progress line and short, one-time scroll reveals make the longer page easier to explore. Reduced-motion preferences disable reveals, image zoom and logo spins. Activities, Register and Sign in now use local pages on this site. Student-team and credential-ledger links continue to use the existing portal.

## Facts, faculty and project stories

The homepage’s facts row shows the centre’s January 2018 founding, activities through semesters 1–5, three activity spaces and three makerspaces. The facilities copy includes 60 workbenches and an activity-space capacity of 240 students. These are documented figures from the supplied brief, not live usage counts. The autonomous-vehicle story also records its January 2023 showcase, as documented in the brief’s Evidence section.

Two leadership cards and an expandable directory of 12 department faculty coordinators open accessible profiles. Names, academic designations, departments and all 14 portraits are paired with the People entries in ELCWebsite.docx; leadership specialisations and contact emails also use the public portal. Coordinator portraits map sequentially to `word/media/image25.jpeg` through `image36.png` (using their original mixed extensions); the leadership portraits use `image23.jpeg` and `image24.png`. No missing biographies, emails or mentor assignments are invented.

The homepage features THAR-EV, the outdoor autonomous vehicle, materials-testing machines and Jee-1. The self-balancing robot and cyclone-detection model are retained in the source data and assets but hidden from this showcase and its image viewer. Selection is controlled by `featuredProjectIds` in `src/data/homepageDesign.ts`. Project cards expand into the challenge, what was built, documented evidence and mentor credits. Dr. R. K. Duvedi’s profile connects to THAR-EV, the outdoor autonomous vehicle and Jee-1; Dr. Bikramjit Sharma’s profile connects to the latter two. Other credited mentors remain named in the project stories without fabricated profiles. Profile links back to a project close the dialog and preserve the intended scroll destination.

This presentation is reversible: set `showProjectStories` to `false` in `src/data/homepageDesign.ts` to restore the simpler project cards while retaining all facts, professor profiles, photos and the original full-size image viewer. Both settings were checked locally; the current preview uses `true`.

## Portal pages

- `/activities`: visual catalogue of 26 documented undergraduate activities, a photo introduction, card/list display modes, quick topic searches, department and semester filters, shareable query parameters and progressive loading. Quick-view dialogs show the challenge, learning outcomes and tool highlights before opening the full activity. The chosen list/card mode and filters survive direct visits, reloads and detail-page round trips. Short card transitions, image zoom and dialog entrances respect reduced-motion preferences.
- `/activities/:slug`: the challenge, process, learning outcomes, equipment and faculty for each activity, with a captioned contextual photograph where appropriate.
- `/register`: name, email, password and confirmation fields with accessible validation.
- `/signin`: email/password form with validation. `/sign-in` and the older signup-tab URL redirect to the corresponding local page.

Account pages are **frontend-only**, as requested. Password visibility controls work, submissions validate the fields and clearly report that account access is coming soon. No credentials are sent or persisted and no accounts or sessions are simulated.

Activity presentation metadata lives in `src/data/activityPresentation.ts`. Eight catalogue activities use captioned photographs of related learning environments from the existing Thapar ELC gallery; these are not claimed as photographs of a particular activity cohort. The added robotic-arm close-up comes from `https://www.thapar.edu/upload/images/p10.jpg`. Other activities show factual tool and technique highlights taken from their equipment and process records. No stock or generated activity photography is used. The preview keeps its Close and Open full activity controls visible while its content scrolls on small screens, locks background scrolling and restores focus when dismissed.

All pages share the institutional header/footer and use the approved white, navy and red styling without SVGs. Vercel rewrites allow direct page visits and reloads on the SPA routes. The fallback targets `/index.html`; `cleanUrls` is left disabled so Vercel can resolve that target.

## Content and assets

Logo artwork, focus domains and leadership details come from the [public ELC portal](https://elc-portal.pages.dev/). History, academic integration, facilities, the design process and project descriptions come from the supplied ELCWebsite.docx. Project photographs and student posters are extracted directly from that document, not generated or replaced with stock imagery. Student-team, faculty-mentored and faculty-led work are labelled separately; inclusion means documented in the supplied brief, not independently certified. Mentor credits are shown only when provided by the source. The activity catalogue uses the same brief and includes Computer Science, Chemical Engineering, Electronics & Communication and Electronics & Instrumentation. Two records placed ambiguously between department headings are omitted rather than assigned an unverified department. Centre photographs are the Thapar images used on that page (`p3.jpg`, `p7.jpg`, `p9.jpg`, `p2.jpg`, `p4.jpg`, `p6.jpg`), downloaded from `https://www.thapar.edu/upload/images/`. The original photograph content was inspected before writing descriptive alternative text; the older portal’s image captions are not reused because some do not match the photographed subject. Unverified numerical claims are omitted.

Project artwork provenance, including retained projects hidden from the homepage, using paths within the supplied DOCX archive:

| Displayed project               | Original media            | Evidence in the brief                                                                             |
| ------------------------------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| THAR-EV                         | `word/media/image5.jpeg`  | THAR-eV Project, November 2018–March 2023, interdisciplinary student team and mentor credits      |
| Outdoor autonomous vehicle      | `word/media/image8.png`   | Design and Fabrication of outdoor Autonomous Vehicle System, started January 2019, mentor credits |
| Materials-testing machines      | `word/media/image16.jpeg` | Development of Materials Testing Machines, ELC Summer Internship 2024                             |
| Autonomous self-balancing robot | `word/media/image17.png`  | Original project poster, ELC Summer Internship 2025                                               |
| Cyclone detection model         | `word/media/image14.png`  | Original project poster, ELC Summer Internship 2023                                               |
| Jee-1 mechanical ventilator     | `word/media/image10.jpeg` | Faculty-led project from CIBioD, PGIMER, June 2020–January 2021                                   |

The images preserve their original compositions. Photos and posters use WebP quality 90; the separate previews use a maximum dimension of 640px at quality 85. Original-size artwork remains available in the viewer. The brief’s Google Drive activity folders require sign-in and were not used. The supplied document itself is not published.

`public/images/elc-logo.png` is the unmodified source logo. The displayed logo is a cleaned, antialiased 2176 × 1164 PNG derived from that source. The three matching PNG panel crops and stationary caption preserve its composition and spacing. Original lettering is retained; no fonts are substituted. `scripts/enhance-logo.py` regenerates the assets with Pillow, NumPy and OpenCV, independently of the web build. No SVG assets or icon libraries are used. Photographs and portraits are stored locally as WebP, and Inter is self-hosted under the SIL Open Font License in `public/fonts/Inter-OFL.txt`.

The earlier animated background from 21st.dev has been removed to follow the revised plain-white, minimal-motion design.

## Verification

```sh
npm run build
npm run format:check
npm run test:e2e
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing Chromium executable when needed. Browser checks cover sequential block rotation, stationary parent/caption, keyboard activation, reduced-motion cancellation, portal link destinations, absence of SVG, mobile/tablet/ultrawide overflow, full-viewport layout, image loading, photo viewer keyboard navigation and focus restoration, domain disclosures, automated WCAG checks for desktop, mobile and the photo viewer, local navigation, activity search/filtering/detail pages, form validation and password visibility, and the absence of fake authentication or credential submission.

## Deployment

[GitHub repository](https://github.com/ATHRVAGGARAWAL/elc) · [Vercel deployment](https://elc-jade.vercel.app)

The Vercel project is linked to GitHub `main`. Vercel runs `npm run build` and serves `dist`. No runtime environment variables are required.

The live custom domain is [elc.athrv.dev](https://elc.athrv.dev). Cloudflare DNS contains a DNS-only CNAME from `elc` to `9ae3ea6bf59b7e00.vercel-dns-017.com` for that domain to resolve to the Vercel project.
