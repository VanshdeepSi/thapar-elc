# ELC homepage

A responsive, animated homepage for the Experiential Learning Centre at TIET, Patiala. Built with React, TypeScript, Vite, Tailwind CSS, and Framer Motion.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. `npm run build` creates the production site in `dist`.

The light ivory, green, and lime homepage features three unboxed ELC letters. Hovering or tapping the mark spins E, then L, then C around each letter’s horizontal axis. Each completes a full spin before the next starts. Enter or Space also plays the sequence. Project cards open accessible native dialogs. The learning section provides keyboard-accessible semester tabs and expandable activity descriptions. Navigation stays within the homepage.

The Motion button disables decorative animation. The site also respects the operating system's reduced-motion preference. Background animation pauses when it is offscreen or the tab is hidden.

## 21st.dev component

Background Paths by Dorian Baffier / Kokonut UI was discovered on [21st.dev](https://21st.dev/@kokonutd/components/background-paths). The component is included in `src/components/ui/background-paths.tsx` using the author's public [registry source](https://kokonutui.com/r/background-paths.json), under the MIT license. Adaptations: local utility import, static rendering when speed is zero, and pointer tracking through the containing hero so the background does not intercept controls. The 21st.dev registry itself requires an authenticated API key, so its public upstream source is used here. License text is in `THIRD_PARTY_NOTICES.md`.

## Content and assets

Content and project/building photography come from the supplied ELCWebsite.docx. `src/content.ts` contains the selected project and activity records. The large hero mark is a stylized three-dimensional typographic treatment of the ELC letters. The extracted source logo is retained in `public/images/elc-logo.png`.

Manrope and IBM Plex Mono are self-hosted Google Fonts, licensed under the SIL Open Font License. No external runtime image or font requests are required.

This project implements the homepage only. It includes no backend, login, or content management service.

## Deployment

The project is hosted on [Vercel](https://elc-jade.vercel.app) and connected to the private GitHub repository `ATHRVAGGARAWAL/elc`. Pushes to `main` trigger production deployments.

The custom domain is `elc.athrv.dev`. Its DNS is managed by Cloudflare and requires the following record:

| Type  | Name | Target                              | Proxy status |
| ----- | ---- | ----------------------------------- | ------------ |
| CNAME | elc  | 9ae3ea6bf59b7e00.vercel-dns-017.com | DNS only     |

Vercel builds the Vite application with `npm run build` and serves the `dist` directory. No runtime environment variables are required.

## Verification

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

To use an existing Chromium installation, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path when running tests. Six browser tests cover sequential letter spins and keyboard activation, the motion switch, project dialogs and focus restoration, keyboard navigation between semesters, mobile navigation and overflow, reduced-motion preferences, image loading, and automated WCAG checks.
