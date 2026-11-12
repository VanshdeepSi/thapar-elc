# ELC portal frontend

A public portal frontend for the Experiential Learning Centre at Thapar Institute of Engineering & Technology, Patiala. Built with React, TypeScript, React Router, Vite and Framer Motion.

```sh
npm install
npm run dev
npm run build
```

The homepage opens with a spacious, left-aligned editorial hero inspired by [the supplied reference](https://thapar-elc.vercel.app/): “Build it before you graduate”, Inter typography, a restrained navy/red palette and a subtly warm `#faf9f6` background. The primary action opens the local activity catalogue; the secondary action scrolls to the existing centre introduction.

A floating glass navigation dock uses the original ELC blocks, which flip in E → L → C order on hover, keyboard focus or activation. Its navigation includes Home, About, People, Infrastructure, Projects, Publications, News, Contact, Activities and Sign in. Below 1100px, an accessible page menu keeps Activities and Sign in directly available. The hero has no institutional eyebrow label, and the dock has no Thapar branding or Register button. It uses translucent gradients, backdrop blur, an edge highlight and a soft shadow, with an opaque fallback for browsers without backdrop-filter support. Each navigation item lifts and gains a brighter glass edge and deeper shadow on hover, with a gentle press response on activation. The dock stays anchored during page changes; the current section has a quiet glass highlight. Reduced-motion preferences suppress the lift while preserving the visual highlight. Inner-page content and anchor destinations clear the fixed dock. Large desktop viewports scale the dock, hero copy, controls and canvas artwork together, bounded by viewport height so short ultrawide screens remain usable. The hero keeps its left gutter rather than acquiring a centred inset at large widths.

The hero’s enlarged, full-width canvas illustration combines harmonic curves, a labelled THAR-EV and a launch platform. Hovering, focusing or tapping the car opens a preview with its real project photograph, documented development dates and a link to the full project story. The scene pauses while the preview is open; Escape, the close button or an outside press dismisses it. The former statistics strip and decorative scene captions are removed. The vehicle illustration follows the project photo’s short-wheelbase silhouette, grey-green panels, round lights, vertical grille and steel wheels. Its wheel rotation follows road travel and its pitch follows both contact points. The conceptual rocket uses shaded metal surfaces, a service mast, ignition vapour and accelerating liftoff, then fades back onto its pad for replay. It launches on button activation; a pause control stops the entire scene. Operating-system reduced-motion preferences render a static scene and disable motion controls. Animation pauses when offscreen or when the document is hidden, and observers and animation frames are cleaned up on route changes. The illustration is conceptual, not an exact technical drawing of an ELC project.

The information page presents “ELC at a glance” before “About the centre”, followed by ELC’s history, academic integration, learning areas, facilities, documented projects and leadership. Six genuine centre photographs and four featured project stories open an accessible viewer with previous/next controls, keyboard navigation, source captions, original-size artwork links and focus restoration. The activity photo strip supports swiping on small screens. Activities, Register and Sign in use local pages; student-team and credential-ledger links continue to use the existing portal.

Hero presentation is implemented in `src/components/EngineeringHero.tsx`, its interactive drawing in `src/components/EngineeringScene.tsx`, and the shared visual treatment in `src/hero.css`. The existing logo-animation component is reused in a compact form in the dock; the earlier photo-preview component remains available in the source.

## Facts, faculty and project stories

The homepage’s facts row shows the centre’s January 2018 founding, activities through semesters 1–5, three activity spaces and three makerspaces. The facilities copy includes 60 workbenches and an activity-space capacity of 240 students. These are documented figures from the supplied brief, not live usage counts. The autonomous-vehicle story also records its January 2023 showcase, as documented in the brief’s Evidence section.

Two leadership cards and an expandable directory of 12 department faculty coordinators open accessible profiles. Names, academic designations, departments and all 14 portraits are paired with the People entries in ELCWebsite.docx; leadership specialisations and contact emails also use the public portal. Coordinator portraits map sequentially to `word/media/image25.jpeg` through `image36.png` (using their original mixed extensions); the leadership portraits use `image23.jpeg` and `image24.png`. No missing biographies, emails or mentor assignments are invented.

The homepage features THAR-EV, the outdoor autonomous vehicle, materials-testing machines and Jee-1. The self-balancing robot and cyclone-detection model are retained in the source data and assets but hidden from the homepage showcase and its image viewer, and displayed on the dedicated Projects and Publications pages. Selection is controlled by `featuredProjectIds` in `src/data/homepageDesign.ts`. Project cards expand into the challenge, what was built, documented evidence and mentor credits. Dr. R. K. Duvedi’s profile connects to THAR-EV, the outdoor autonomous vehicle and Jee-1; Dr. Bikramjit Sharma’s profile connects to the latter two. Other credited mentors remain named in the project stories without fabricated profiles. Profile links back to a project close the dialog and preserve the intended scroll destination.

This presentation is reversible: set `showProjectStories` to `false` in `src/data/homepageDesign.ts` to restore the simpler project cards while retaining all facts, professor profiles, photos and the original full-size image viewer. Both settings were checked locally; the current preview uses `true`.

## Portal pages

- `/about`, `/people`, `/infrastructure`, `/projects`, `/publications`, `/news`, `/contact`: dedicated responsive layouts with documented ELC content, all six project stories, searchable department coordinators, original student posters, a dated milestone archive and verified-source leadership email links. No research citations or current announcements are invented. Page structures, sources, content gaps and design recommendations are recorded in [docs/site-wireframes.md](docs/site-wireframes.md).
- `/activities`: directory of 26 documented undergraduate activities, grouped by department and ordered by semester. Search by activity, faculty or semester; combine department pills and a semester filter using shareable URL parameters. Photo previews and quick-view dialogs open each full activity while retaining filters.
- `/activities/:slug`: the challenge, process, learning outcomes, equipment and faculty for each activity, with a captioned contextual photograph where appropriate.
- `/register`: name, email, password and confirmation fields with accessible validation.
- `/signin`: email/password form with validation. `/sign-in` and the older signup-tab URL redirect to the corresponding local page.

Account pages are **frontend-only**, as requested. Password visibility controls work, submissions validate the fields and clearly report that account access is coming soon. No credentials are sent or persisted and no accounts or sessions are simulated.

Activity presentation metadata lives in `src/data/activityPresentation.ts`. Eight catalogue activities use captioned photographs of related learning environments from the existing Thapar ELC gallery; these are not claimed as photographs of a particular activity cohort. The added robotic-arm close-up comes from `https://www.thapar.edu/upload/images/p10.jpg`. Other activities show factual tool and technique highlights taken from their equipment and process records. No stock or generated activity photography is used. The preview keeps its Close and Open full activity controls visible while its content scrolls on small screens, locks background scrolling and restores focus when dismissed.

All pages share the floating ELC dock, footer and warm-white, navy and red styling without SVGs. Vercel rewrites allow direct page visits and reloads on the SPA routes. The fallback targets `/index.html`; `cleanUrls` is left disabled so Vercel can resolve that target.

## People and Projects

The dedicated People page uses two prominent leadership cards and a searchable grid of all 14 faculty. Portrait cards respond to the pointer with a local light reflection and a subtle perspective tilt. Touch interactions use ordinary links; keyboard focus remains visible, and live reduced-motion preferences suppress tilt and transitions. Search covers names, departments, roles and documented expertise, with department filters retained in the URL.

The Projects page opens with a manually controlled, animated showcase of three documented prototypes. The complete six-project collection supports category and text filters. All cards are real links, so they work with keyboard activation, open-in-new-tab and direct sharing.

- `/people/:id`: an individual faculty page with role, department, documented expertise and email where available, credited project links, and next-profile navigation.
- `/projects/:id`: a case study with original artwork, challenge, build description, evidence and credited mentor profiles. Image viewers preserve their existing keyboard controls and focus restoration.

Both detail pages provide a copy-link action and a selectable URL fallback if the browser declines clipboard access. Directory return links retain the filters and target the original card. Unknown profile and project IDs use the existing not-found page. Legacy `/projects#project-…` anchors remain valid. News, publication and infrastructure project references now open the corresponding case study.

The professional refinement keeps pointer lighting and low-amplitude tilt, straightens image frames, removes decorative card numbering and photo overlays, and gives academic designations, full department names and project categories more prominence. Compact faculty cards and more direct section labels improve scanning.

The visual treatment uses the existing off-white and navy foundation with muted sage, dark teal feature panels, original portraits and documented project photography. No new biographies, social profiles, project claims or external profile URLs were invented. Components live in `src/pages/PortfolioPages.tsx`, `src/components/SpotlightCard.tsx`, `src/components/CopyPageLink.tsx` and `src/portfolio.css`.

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

`public/images/elc-logo.png` is the unmodified source logo. The dock uses the original antialiased ELC letter panels. Earlier antialiased logo assets and the `scripts/enhance-logo.py` regeneration script remain available independently of the web build. No SVG assets or icon libraries are used. Photographs and portraits are stored locally as WebP. Inter and Source Serif 4 are self-hosted, with their SIL Open Font License notices in `public/fonts/`.

## Verification

```sh
npm run build
npm run format:check
npm run test:e2e
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing Chromium executable when needed. Browser checks cover scene animation, pause/resume, keyboard launch, offscreen suspension, reduced-motion cancellation, fixed-dock navigation, anchor clearance, mobile/tablet/ultrawide overflow, image loading, accessible photo and faculty viewers, domain disclosures, activity search/filtering/detail pages, form validation and password visibility. Automated WCAG checks cover the homepage, activity pages, forms and dialogs. Hero layout checks also save desktop and mobile screenshots under `test-results/` for visual review.

## Deployment

[GitHub repository](https://github.com/ATHRVAGGARAWAL/elc) · [Vercel deployment](https://elc-jade.vercel.app)

The Vercel project is linked to GitHub `main`. Vercel runs `npm run build` and serves `dist`. No runtime environment variables are required.

The live custom domain is [elc.athrv.dev](https://elc.athrv.dev). Cloudflare DNS contains a DNS-only CNAME from `elc` to `9ae3ea6bf59b7e00.vercel-dns-017.com` for that domain to resolve to the Vercel project.
