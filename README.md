# ELC portal frontend

A public portal frontend for the Experiential Learning Centre at Thapar Institute of Engineering & Technology, Patiala. Built with React, TypeScript, React Router, Vite and Framer Motion.

```sh
npm install
npm run dev
npm run build
```

The white homepage uses the official navy/red ELC logo, Inter typography and a simple institutional header and footer. Each original blue logo block, including its white letter, spins around its own horizontal axis in E → L → C order when hovered or activated by tap, Enter or Space. The overall mark and red caption remain stationary. Operating-system reduced-motion preferences disable the animation and cancel active spins.

The hero fills the viewport, and the page uses fluid margins across the full screen. The continuous information page introduces ELC’s history, academic integration, learning areas, design process, facilities, documented projects and leadership. Domain disclosures provide more detail on practical activities and tools. Three original centre photographs open an accessible viewer with previous/next controls, keyboard navigation and focus restoration. On small screens the photo strip supports swiping.

A sticky institutional header, a thin reading-progress line and short, one-time scroll reveals make the longer page easier to explore. Reduced-motion preferences disable reveals, image zoom and logo spins. Activities, Register and Sign in now use local pages on this site. Student-team and credential-ledger links continue to use the existing portal.

## Portal pages

- `/activities`: searchable catalogue of 26 documented undergraduate activities, department and semester filters, shareable query parameters and progressive loading.
- `/activities/:slug`: the challenge, process, learning outcomes, equipment and faculty for each activity.
- `/register`: name, email, password and confirmation fields with accessible validation.
- `/signin`: email/password form with validation. `/sign-in` and the older signup-tab URL redirect to the corresponding local page.

Account pages are **frontend-only**, as requested. Password visibility controls work, submissions validate the fields and clearly report that account access is coming soon. No credentials are sent or persisted and no accounts or sessions are simulated.

All pages share the institutional header/footer and use the approved white, navy and red styling without SVGs. Vercel rewrites allow direct page visits and reloads on the SPA routes. The fallback targets `/index.html`; `cleanUrls` is left disabled so Vercel can resolve that target.

## Content and assets

Logo artwork, focus domains and leadership details come from the [public ELC portal](https://elc-portal.pages.dev/). History, academic integration, facilities, the design process and project descriptions come from the supplied ELCWebsite.docx. The documented projects shown are THAR-EV, the outdoor autonomous vehicle and the Jee-1 mechanical ventilator. The activity catalogue uses the same brief and includes Computer Science, Chemical Engineering, Electronics & Communication and Electronics & Instrumentation. Two records placed ambiguously between department headings are omitted rather than assigned an unverified department. Centre photographs are the Thapar images used on that page (`p3.jpg`, `p7.jpg`, `p9.jpg`). The original photograph content was inspected before writing descriptive alternative text. Unverified numerical claims are omitted.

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
