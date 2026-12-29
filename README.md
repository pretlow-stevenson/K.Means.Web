# K MEANS AI Website

The public K MEANS AI site is a dependency-free static website published through GitHub Pages.

## Structure

- `index.html` is the home page.
- The remaining top-level HTML files are product, research, approach, and company pages.
- `assets/css/site.css` contains the shared header, footer, section grid, lists, accessibility, and motion rules.
- `assets/css/home.css` contains the home-page layout.
- `assets/css/pages.css` contains the shared layout system for interior pages.
- `assets/js/site-motion.js` contains shared navigation and progressive, reduced-motion-aware page animation behavior.
- `assets/js/evidence-pages.js` and `assets/css/evidence.css` paginate the research evidence brief without changing the shared page layout.
- `assets/js/home-midnight.js` and `assets/css/midnight.css` add the interactive New Year hero from a template in `index.html`. The normal logo and mobile layout work without JavaScript.

## New Year 2027

The one-time celebration uses each visitor's local clock. The countdown begins December 27, 2026. The crystal descends during the last ten seconds of December 31. At midnight, fireworks form 2027. Visitors can lift the ball to replay the drop through January 7.

At **12:00 a.m. on January 8, 2027**, the regular hero returns automatically. A separate timer handles open pages even when the animation is paused or out of view. Returning to a suspended page rechecks the local date. No deployment is required at midnight.

To verify the transition, use a browser test clock in the visitor's time zone. Cross midnight on both December 31 and January 7 with motion enabled, paused, and reduced. Repeat with the hero scrolled out of view. After the cutoff, confirm that the controls disappear, the original logo returns on desktop, and the visual stays hidden at 560 px and below.

## Choosing a layout

- Use `split-section` for a heading and optional introduction paired with text or a list. Add `list-heading` to a short heading beside a long list to keep it in view on taller screens. Let the heading scroll normally when it includes a paragraph or artwork.
- Use `wide-section` for diagrams, screenshots, recordings, and research briefs. Set `--content-width` when the material needs a narrower reading width.
- Keep Linguistic Bridge and About together in `nav-end`. This gives the About menu space to open toward the left when the navigation wraps. Check both menus at 320, 561, 640, 900, and 901 pixels after changing the header.

## Local Preview

From the repository root:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

## Validation

Run the dependency-free structural audit before publishing:

```sh
node scripts/audit-site.mjs
```

The audit verifies local links and fragments, responsive image references and intrinsic dimensions, heading and ARIA targets, canonical and social metadata, structured data, external-link safety, sitemap routes, and image file signatures.

## Updating the Evidence Brief

Keep research and incident summaries with primary-source links in `research.html`. Each `data-evidence-page` section holds two briefs; keep no more than eight active briefs, add new groups above older groups, and update the numbered navigation and its descriptive labels. Consolidate follow-ups instead of duplicating incidents. Move retired coverage to `research-archive.html`, grouped by report year and month, newest months first. Retain each brief's source-review and archive context. Keep just one visible “Browse the research archive” link on the Research page. Preserve retired group, heading, and article IDs as empty spans inside its `data-evidence-archive` container and as matching targets on the archive page. The script forwards old bookmarks directly to those archive targets; without JavaScript, they land at the shared archive link. Do not add per-report archive links to the Research page. Label report or assessment dates separately from incident dates, and update the sources-reviewed date only after reviewing the evidence alongside a substantive change.

The numbered links appear in browser history. Keep each group ID and heading ID with the reports they identify, even when the page number changes. Give new groups fresh IDs and use the article ID when sharing a specific report.

The script derives the current page and counts from those sections. All briefs remain readable without JavaScript and when printing. Before publishing pagination changes, check direct group and article links, Back/Forward, keyboard focus, mobile layout, and the existing navigation dropdowns.

## Asset Guidelines

- Keep public assets close to their maximum rendered size while allowing for high-density screens.
- Use an extension that matches the asset's real file format.
- Add intrinsic `width` and `height` to every rendered image.
- Use responsive WebP sources in a `picture` element for large production images while retaining the original PNG fallback.
- Lazy-load images that are below the first viewport.
- Keep exploratory or source artwork out of production unless it is referenced by the site.
