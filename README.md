# MySupportInfo

A free tool that shows a visitor's browser, device and network details, and packages them into a report they can send to IT support. It also includes a bufferbloat test that measures latency under load.

**Live site:** https://www.mysupportinfo.com

## Features

### Device and browser details

- Browser, version, engine and operating system
- Screen resolution, viewport, pixel ratio, HDR support and pointer type
- CPU threads and architecture, GPU, WebGL and WebGPU support, and approximate RAM
- Public IPv4 and IPv6, ISP, approximate location and a WebRTC leak check

Browsers limit what a website can see. RAM, for example, is a rounded value and can be lower than the real amount. The [glossary](https://www.mysupportinfo.com/glossary) explains how each value is detected.

### Reports

- PNG report card, PDF with selectable text, CSV and copy as text
- Share link, with the report encoded in the URL
- Option to hide the IP address and location

### Bufferbloat test

- Measures idle latency, then latency while downloading and uploading
- Shows a live bandwidth and latency chart
- Grades the median latency increase in the worse direction, on the scale most bufferbloat tests share:

| Grade | Added latency |
| :---- | :------------ |
| A+ | 5 ms or less |
| A | 6–30 ms |
| B | 31–60 ms |
| C | 61–200 ms |
| D | 201–400 ms |
| F | Over 400 ms |

Probes are timed with the browser's Resource Timing data on a separate connection, so the test's own traffic inside the browser does not count as delay. Download data is random so the CDN cannot compress it.

## Privacy

Device and browser detection runs in the browser, and the project has no database or user accounts. Some features do make network requests:

| Feature | Service contacted |
| :------ | :---------------- |
| IP, ISP and location lookup | `ipapi.co`, with `ipwho.is` and `api.ipify.org` as fallbacks |
| IPv6 check | `api64.ipify.org` |
| WebRTC leak check | `stun.l.google.com` |
| Ad blocker check | `pagead2.googlesyndication.com` |
| Bufferbloat test | This site's `/api/speedtest` route |
| Page view statistics | Cloudflare Web Analytics |

IP lookup results are cached in `sessionStorage` for five minutes. Share links hold the report after `#`, which browsers do not send to the server. Page view statistics load only after the visitor accepts them.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) and React 19
- TypeScript
- Tailwind CSS 3
- `html2canvas` for PNG reports, `pdf-lib` for PDF reports
- `lucide-react` icons
- Plus Jakarta Sans and JetBrains Mono fonts
- Static export hosted on Cloudflare Pages, with one Pages Function for speed test uploads

## Getting started

Requires Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No environment variables are needed. `next dev` does not run Pages Functions, so use `npm run build` and `npm start` to try the full speed test.

On Cloudflare Pages, set `NODE_VERSION` to `22` and `NEXT_PUBLIC_CF_ANALYTICS_TOKEN` to the public Web Analytics token. Without the token, analytics stay off.

| Command | Purpose |
| :------ | :------ |
| `npm run dev` | Start the development server |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Check types |
| `npm run build` | Create the static site in `out/` |
| `npm start` | Serve `out/` with its headers and Pages Function |

## Project structure

```text
app/
  page.tsx                        Main diagnostics dashboard
  bufferbloat/                    Bufferbloat test
  send-system-info/               Guide to sending a report to IT support
  what-is-my-browser/             Browser tool
  what-is-my-ip/                  IP address tool
  what-is-my-screen-resolution/   Screen tool
  about/  glossary/  faq/         Reference pages
  privacy/  terms/                Legal pages
  sitemap.ts  robots.ts           Search engine files
functions/
  api/speedtest.ts                Speed test upload endpoint (Cloudflare Pages Function)
public/
  _headers                        Security and cache headers for Cloudflare Pages
  speedtest/                      Speed test download and ping files
components/
  bufferbloat/                    Results charts
  layout/                         Header and footer
  ui/                             Modals, theme toggle and shared UI
lib/
  device-detect.ts                Browser and hardware detection
  network-detect.ts               IP lookup and WebRTC check
  bufferbloat-engine.ts           Speed and latency test
  export-csv.ts  export-pdf.ts    Report exports
  report-share.ts                 Share link encoding
  consent.ts                      Analytics consent
  seo-metadata.ts  seo-schema.ts  Page metadata and structured data
  site-config.ts                  Site name and URL
public/
  llms.txt  llms-full.txt         Site summaries for AI tools
```

The site URL is set in `lib/site-config.ts`. When adding a page, use `buildPageMetadata` for its title and description, and add it to `app/sitemap.ts`.

## License

Released under the [MIT License](./LICENSE).
