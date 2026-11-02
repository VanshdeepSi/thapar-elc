# ELC portal homepage

A minimal public homepage for the Experiential Learning Centre at Thapar Institute of Engineering & Technology, Patiala. Built with React, TypeScript, Vite and Framer Motion.

```sh
npm install
npm run dev
npm run build
```

The white homepage uses the official navy/red ELC logo, Inter typography and a simple institutional header and footer. Each original blue logo block, including its white letter, spins around its own horizontal axis in E → L → C order when hovered or activated by tap, Enter or Space. The overall mark and red caption remain stationary. Operating-system reduced-motion preferences disable the animation and cancel active spins.

A continuous information page below the hero introduces ELC, its learning areas and leadership. Three original centre photographs appear below the introduction. Navigation links use the existing portal destinations; this project implements the public homepage only.

## Content and assets

Copy, logo artwork and leadership details come from the [public ELC portal](https://elc-portal.pages.dev/). Centre photographs are the Thapar images used on that page (`p3.jpg`, `p7.jpg`, `p9.jpg`). The original photograph content was inspected before writing descriptive alternative text. Unverified numerical claims are omitted.

`public/images/elc-logo.png` is the unmodified source logo. The three PNG panel crops and stationary caption image reconstruct the same artwork and spacing at rest. No SVG assets or icon libraries are used. Photographs and portraits are stored locally as WebP, and Inter is self-hosted under the SIL Open Font License in `public/fonts/Inter-OFL.txt`.

The earlier animated background from 21st.dev has been removed to follow the revised plain-white, minimal-motion design.

## Verification

```sh
npm run build
npm run format:check
npm run test:e2e
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an existing Chromium executable when needed. Browser checks cover sequential block rotation, stationary parent/caption, keyboard activation, reduced-motion cancellation, portal link destinations, absence of SVG, mobile/tablet overflow, image loading and automated WCAG checks at desktop and mobile sizes.

## Deployment

[GitHub repository](https://github.com/ATHRVAGGARAWAL/elc) · [Vercel deployment](https://elc-jade.vercel.app)

The Vercel project is linked to GitHub `main`. Vercel runs `npm run build` and serves `dist`. No runtime environment variables are required.

The requested custom domain is `elc.athrv.dev`. Cloudflare DNS must contain a DNS-only CNAME from `elc` to `9ae3ea6bf59b7e00.vercel-dns-017.com` for that domain to resolve to the Vercel project.
