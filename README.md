# Retro Pixel Portfolio

🔗 **Live Site:** [jomerbiason.github.io/curriculum-vitae](https://jomerbiason.github.io/curriculum-vitae/)

An interactive CV/portfolio site built with vanilla HTML, CSS, and JavaScript — no frameworks, no build step.

Instead of a static resume page, this project uses a retro pixel-art theme (day/night sky, parallax canvas scenery, animated clouds) to present the same information a traditional CV would: experience, education, skills, projects, certifications, and contact info.

---

# Update Log

### v1.8 — Two-Lane Traffic (2026-11-28)
- **Traffic now spawns in both lanes:** some vehicles start in the free (far) lane and some in the main car's lane.
- **Free-lane vehicles** never change lane; a faster one that catches a slower one brakes and follows it.
- **Main-lane vehicles** overtake the main car only when the free lane has a safe gap (blinking amber lights), then return to their lane. If the free lane is busy they slow down and wait behind the main car.
- Nothing collides or overlaps: spawn spacing was widened and the hard no-overlap clamp tightened.
- Tunables in `pixel-world.js`: `MAIN_LANE_CHANCE` (default `0.4`) and `ALLOW_OVERTAKE` (`false` = everyone stays in the free lane).

### v1.7 — Lane Overtaking (2026-11-28)
- **Same lane as the main car:** all traffic now spawns in the main car's lane instead of the far lane.
- **Overtaking AI:** when a vehicle catches up to something slower in its lane (the main car or another vehicle), it checks the far lane, signals (blinking amber lights), swings out smoothly, passes, then returns to its lane once the road is clear.
- If the far lane is busy, the vehicle slows down and waits for a gap — vehicles never overlap in the same lane.
- Draw order is now sorted by lane so far-lane vehicles appear behind near-lane ones.
- Tunables in `pixel-world.js`: `LANE_T` (lane-change time) and `RETURN_HOME` (`false` = stay in the far lane after overtaking).

### v1.6 — Vehicle Size Hierarchy & ñ (2026-11-27)
- **Vehicle scale is now consistent:** motorcycle < car < jeepney < bus. The jeepney is longer and taller than a car (with roof rack and luggage), and the bus is the largest vehicle on the road.
- The Dasmariñas road sign now shows the proper **ñ** (with a tilde) instead of "DASMARINAS".

### v1.5 — Local Route & Cleanup (2026-11-27)
- **New road-trip route:** the road signs and scenery now follow **General Trias → Dasmariñas → Imus → Bacoor → Manila**. Each town has its own look: houses and nipa huts (General Trias), suburban houses (Dasmariñas), shops and a single church (Imus), mid-rise buildings (Bacoor), and a tall skyline (Manila).
- Removed the Tagaytay highland region (volcano and cabins) to keep the route local.
- Removed the footer copyright line and its unused CSS.

### v1.4 — Scale & Tropical Fixes (2026-11-27)
- **Vehicle scale:** cars are now longer and taller; motorcycles are smaller (smaller wheels, compact rider) so the size difference reads correctly next to cars, jeepneys, and buses.
- **One church per town:** Imus now shows a single church per visit instead of occasionally placing two side by side.
- **Tropical mountains:** removed the icy/snow-capped look; mountains are now lush forested green (with a darker teal tint at night) to match the Philippines.

### v1.3 — The Journey (2026-11-27)
- **Travelling scenery:** the car now "drives" through different places — **General Trias → Imus → Manila → Tagaytay** — and the background changes with it.
  - General Trias: nipa huts and small houses, palm trees
  - Imus: shops with striped awnings, houses, and a church
  - Manila: a skyline of towers with lit windows at night
  - Tagaytay: tall green mountains, a smoking volcano, pine trees, and A-frame cabins
- **Road signs** (pixel-font, drawn on the canvas) appear at the roadside and pass the car right as the scenery changes.
- Three parallax depths for the backdrop (mountains → hills → buildings) so distant things move slower than nearby ones.
- Trees now change by region (palms in the countryside, pines in the highlands).

### v1.2 — Living Pixel World (2026-11-27)
- **Birds transform into bats:** the same flock flips form when the day/night toggle is pressed — one by one, with a flash and sparkle burst. Back to birds at day.
- New `pixel-world.js` replaces the old world-canvas block: renders at 1/3 resolution so every sprite is a true chunky pixel (blur removed).
- Redesigned vehicles: detailed hatchback (driver, exhaust puffs, spinning wheels, headlight beam), plus overtaking cars, buses, motorcycles with riders, and **jeepneys**. Traffic now keeps distance instead of overlapping.
- Three tree types (oak, pine, palm) with wind sway and two depth layers; bushes with flowers.
- New street lamps with glow cone, light pool on the road, and moths at night.
- New pixel road: sidewalk with brick lines, curb, speckled asphalt, dashed centre line — scrolls at the same speed as the scenery.
- All motion is now time-based, so it looks the same on 60Hz and 120Hz screens.

### v1.1 — Pixel UI Upgrade & Bug Fixes (2026-11-27)
- Added `pixel-upgrade.css` / `pixel-upgrade.js`: beveled pixel panels, segmented skill bars, button press effect, stepped panel entrance, faint scanlines, pixel scrollbar.
- **Fixed:** section titles hidden under the sticky header after clicking a nav link
- **Fixed:** nav squeezed to nothing on phones (now wraps to its own row)
- **Fixed:** nav highlight never triggering for tall sections
- **Fixed:** day/night flash on first load; day/night button blinking every minute
- **Fixed:** theme toggle crashing when browser storage is blocked
- **Fixed:** printing left panels invisible and skill bars empty
- **Fixed:** long address crushing its label on small screens; faux-italic text; project cards looking clickable; scroll gem overlapping content on tablets

### v1.0 — Initial release
- Retro pixel-art CV/portfolio with day/night themes, parallax scenery, PWA manifest, SEO metadata, and obfuscated reference emails.

*CV content (text, links, certificates) is unchanged by these updates — visual and animation changes only. The only text removed was the footer copyright line in v1.5, at the owner's request.*

---

# Architecture

```
Browser
│
├── HTML
│     ├── Semantic Layout
│     ├── Navigation
│     ├── Sections
│     ├── Accessibility
│     └── SEO / Social Metadata
│
├── CSS
│     ├── Theme Engine (day/night, CSS variables)
│     ├── Pixel UI
│     ├── Responsive Layout
│     ├── Animations
│     ├── Component Styling
│     └── Reduced-Motion Support
│
└── JavaScript
      ├── Theme Controller
      ├── Canvas Renderer (stars, wind/mist, sky scene)
      ├── Pixel World Engine (pixel-world.js: road, traffic, scenery, journey)
      ├── Navigation Highlighter (scroll-based, pixel-upgrade.js)
      └── Contact Obfuscation
```

---

# Project Goals

- Demonstrate front-end development without frameworks.
- Present a resume in a memorable, interactive way without sacrificing scannability.
- Keep the project dependency-free: plain HTML, CSS, and JavaScript files with no frameworks and no build step.

---

# Technology Stack

| Technology | Purpose |
|------------|---------|
| HTML5 | Semantic document structure |
| CSS3 | Component styling and animations |
| CSS Variables | Runtime theme switching |
| Canvas API | Rendering the animated sky/cloud/star scenery |
| JavaScript ES6 | Application logic |
| LocalStorage | Theme preference persistence |
| IntersectionObserver | Active navigation highlighting and panel fade-in |
| requestAnimationFrame | Smooth canvas rendering loops |
| matchMedia | Reduced-motion detection |
| Open Graph / JSON-LD | Link previews and structured data for search engines |
| Web App Manifest | Home-screen installability |

---

# HTML Structure

```
index.html
│
├── Hero
├── Career Objective
├── Education
├── Experience
├── Skills
├── Projects
├── Certifications
├── References
├── Contact
│
├── Sky Scene Canvas (clouds, sun/moon)
├── Wind/Mist Canvas
├── World Canvas (parallax scenery)
└── Navigation
```

Each resume section is isolated in a semantic `<section>` for accessibility and easier maintenance.

---

# Theme System

The portfolio supports automatic day and night themes.

- CSS Custom Properties drive every color
- A JavaScript controller sets `data-theme` on `<html>`
- The choice is persisted in LocalStorage once the visitor manually toggles it
- Falls back to automatic switching based on local time until a manual choice is made

```
:root → CSS Variables → JS sets data-theme → interface recolors instantly
```

---

# Canvas Rendering

Three independent canvas layers create the atmosphere.

## Stars Canvas
Renders animated twinkling stars during night mode.

## Wind / Mist Canvas
A lightweight particle system (position, velocity, opacity, lifetime) produces drifting fog without video or GIF assets.

## World / Sky Canvas
Pixel-art clouds, a sun/moon with day/night rendering, a hot-air balloon, and a small prop plane drift across the scene — purely canvas-drawn, no image assets.

## Pixel World Canvas (`pixel-world.js`)
Renders at one-third resolution and is scaled up with `image-rendering: pixelated`, so every sprite is a real chunky pixel. It draws the road traffic, trees, street lamps, the birds-to-bats flock, and the travelling backdrop (mountains, houses, nipa huts, shops, church, mid-rise buildings, skyline). The backdrop is organised into regions (General Trias, Dasmariñas, Imus, Bacoor, Manila) that rotate over time, announced by roadside signs. Everything is time-based (delta time), not frame-based.

All three respect `prefers-reduced-motion` and skip initialization entirely when it's enabled.

---

# Navigation System

Section highlighting in the nav bar uses a lightweight passive scroll handler (`pixel-upgrade.js`) that marks whichever section crosses the upper third of the screen, so tall sections on small phones highlight correctly. Panel fade-ins and skill-bar reveals still use the Intersection Observer API.

---

# Animation Engine

Built entirely on native browser APIs: `requestAnimationFrame`, CSS keyframes/transitions, and transform/opacity interpolation. No animation libraries.

Every canvas loop checks `prefers-reduced-motion` before starting and skips initialization for visitors who have that preference enabled; decorative CSS keyframe animations (fog drift, badge blink, panel fade-in, road scroll) are disabled via the same media query.

---

# Performance Considerations

- CSS Variables instead of duplicated per-theme stylesheets
- `requestAnimationFrame` for all canvas rendering
- Intersection Observer for panel reveals; a single passive scroll handler for the nav highlight
- World canvas drawn at 1/3 resolution (about 9× fewer pixels to fill)
- Debounced resize handling (150ms) across all canvas layers
- `prefers-reduced-motion` short-circuits animation loops before they start

---

# Responsive Design

Handled entirely through CSS media queries: navigation sizing, card/grid layout changes, typography scaling, and mobile spacing adjustments.

---

# Accessibility

- Semantic HTML and ARIA labels
- Keyboard-friendly navigation
- Lazy-loaded certificate images with descriptive alt attributes
- `prefers-reduced-motion` support that disables decorative animation
- Keyboard-operable contact reveal controls (`role="button"`, `tabindex`, Enter/Space activation)

---

# Privacy & Contact Protection

Reference contact emails are not present as plain text in the page source. Each reference's email is stored as separated `data-user` / `data-domain` attributes and is only assembled into a clickable `mailto:` link after an explicit click or keyboard activation, reducing exposure to automated email harvesters while keeping the information one tap away for real visitors.

---

# SEO & Social Sharing

- Open Graph tags (`og:title`, `og:description`, `og:image`, `og:url`)
- Twitter Card tags
- JSON-LD `Person` structured data (name, job title, alumni info, social links)
- `robots.txt` and `sitemap.xml` for crawler discovery
- `theme-color` meta tag matching the site's pixel-header palette

---

# Progressive Web App Support

A `manifest.json` is linked from the document head, allowing the portfolio to be added to a mobile home screen with a standalone display mode, themed splash color, and app icon.

---

# Error Handling

A themed `404.html` page is served automatically by GitHub Pages for any unmatched route, styled consistently with the site's pixel/retro aesthetic and linking back to the live portfolio.

---

# Folder Structure

```
/
│
├── index.html
├── pixel-upgrade.css
├── pixel-upgrade.js
├── pixel-world.js
├── 404.html
├── robots.txt
├── sitemap.xml
├── manifest.json
├── certs/
├── README.md
└── JomerAntoniegoBiason_CurriculumVitae.pdf
```

---

# Future Improvements

- More regions on the road trip (e.g., Laguna, Batangas)
- Rain / weather events
- Automated Lighthouse/accessibility CI checks
- TypeScript migration
- Full offline PWA support (service worker + asset caching)
