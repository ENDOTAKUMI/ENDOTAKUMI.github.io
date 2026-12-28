# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a static portfolio website for ENDO Takumi (遠藤 拓巳), hosted on GitHub Pages. The site showcases the owner's profile, event participation/organization work (primarily FlutterKaigi, Kotlin Fest, and PHPerKaigi), and contact information.

## Technology Stack

- Pure HTML/CSS/JavaScript (no build process, no libraries)
- Google Fonts: Mochiy Pop One (display), Zen Kaku Gothic New (body)
- Japanese language content (lang="ja")

## Project Structure

```
├── index.html          # Main single-page application
├── css/
│   ├── reset.css      # CSS reset styles
│   ├── parts.css      # Design tokens and components (camera, prints, photos, viewer)
│   └── layout.css     # Layout and page structure
├── js/
│   └── script.js      # Camera, navigation highlight, photo viewer
└── img/
    ├── favicon.svg      # Simplified camera symbol for small sizes
    ├── logo.svg         # Header logo
    ├── logo-symbol.svg  # Camera-only logo for narrow screens
    └── web/           # Resized WebP files the page loads
```

## Design

The hero is an instant camera character, because the owner is the photographer at most of the events listed. Pressing it prints event photos.

- **Colors** are yellow, turquoise, purple and pink, named by role in `css/parts.css`. `--press` (pink) is reserved for the most important things to press: the shutter and the contact links.
- **Motion** needs a reason. The camera and buttons respond to presses; the only automatic motion is one print on page load. Do not add scroll-triggered entrances or a splash screen.
- `prefers-reduced-motion` disables all movement.

## Architecture

Sections: `#top` (hero), `#profile`, `#works`, `#contact`.

`js/script.js` has three parts:

1. **Camera** - spring physics for the squash, and the prints. Shots are read from `.work[data-shot]` elements, so the works list is the single source of data.
2. **Navigation** - sets `aria-current` on the header link of the section being read.
3. **Viewer** - a `<dialog>` that enlarges any `.photo`. It derives the large file name by replacing `-800.` with `-1600.`.

## Development Workflow

### Making Content Changes

**Adding new event entries** (most common task):
1. Keep the original photo outside the repository
2. Create both WebP sizes from it (event## format):
   ```bash
   for w in 800 1600; do cwebp -metadata icc -q 78 -resize $w 0 /path/to/original.png -o img/web/event10-$w.webp; done
   ```
3. Copy an existing `<article class="work">` in index.html into the matching `<section class="year">` (newest first; add a new year section if needed)
4. Update the `id`, image paths and `height`, title, date (`<time datetime>`), description, links, and the title repeated in `aria-label`, `alt` and the visually hidden link text
5. Keep `data-shot` only if the owner took photos at the event; it adds the photo to the hero camera

A year with one event is laid out as a single row automatically.

### Testing

1. Run `python3 -m http.server 8000` and open http://localhost:8000
2. Press the camera with mouse, touch, and keyboard (Space / Enter)
3. Check the header links, photo viewer, and external links
4. Check mobile widths (390px and 340px) for horizontal overflow
5. Check with "reduce motion" enabled

### Deployment

The site is deployed via GitHub Pages. Changes pushed to the main branch are automatically deployed.

## Important Notes

### SEO and Meta Tags

The site includes `<meta name="robots" content="noindex,nofollow" />` - this prevents search engine indexing. Remove this tag if the site should be publicly searchable.

### Image Optimization

Commit only the resized WebP files in `img/web/`, not original photos. The originals of event01-09 and the profile icon were removed from `img/` but remain in the git history (for example `git show d332f18:img/event01.png > event01.png`).
