# Wildwag — Shopify Online Store 2.0 theme

A playful, warm pet-store theme built from the Wildwag Canva designs (home, product, collection).
Vanilla CSS + JavaScript (ES modules, web components), no build step. Passes `shopify theme check` with 0 offences.

- **Breakpoints:** mobile < 750px · tablet 750–989px · desktop ≥ 990px
- **JavaScript:** ~19 KB gzipped in total, split per feature and loaded only where used
- **Fonts:** Fraunces (headings), DM Sans (body), Caveat (handwritten accents), self-hosted WOFF2 with `font-display: swap`; the heading font is preloaded

---

## 1. Setup

1. **Upload / push** the theme (`shopify theme push --unpublished`), or zip the folder and upload it in *Online Store › Themes*.
2. **Logo & favicon** — *Theme settings › Brand*. Without a logo the store name is shown as the wordmark (Canva: “WILDWAG”). Add an inverse (light) logo for the teal footer.
3. **Menus** (*Content › Menus*)
   - `main-menu` — header. Nested links become dropdowns; a third level becomes a mega menu. Add a *Mega menu promo* block in the header section to show an image card for a top-level item.
   - `footer` — footer “Shop” column.
   - `help` — footer “Help” column (create it; the column is hidden until it exists).
4. **Social links** — *Theme settings › Social media* (footer “Follow” column, Organization schema, community grid button).
5. **Collections** — pick collections in *Shop by pet* tiles and *Featured collection* on the homepage.
6. **Filters** — install **Shopify Search & Discovery** and add filters (Availability, Price, Product type, …). The collection page shows a *Product type* filter as one-tap chips (*Product grid › Quick-filter chips*).
7. **Reviews** — install a reviews app (Judge.me, Okendo, Loox, Yotpo, Shopify Product Reviews) and add its **app block** to *Product reviews* (product page) and optionally *Reviews carousel* (homepage). Stars on cards and the buy box read the standard `reviews.rating` / `reviews.rating_count` metafields those apps write. Nothing review-related is shown without real data.
8. **Subscriptions** — any app that creates **selling plans** (Shopify Subscriptions, Recharge, Seal…) makes the *Subscribe & Save* toggle appear automatically.
9. **Blog** — create a blog (e.g. “Care guides”) and select it in the homepage *Care guides* section.
10. **Contact page** — create a page and assign the template **page.contact**.
11. **Free shipping** — set the threshold in *Theme settings › Cart* (default **$49**). Used by the drawer, cart page and product page bars.
12. **Quiz** — point the hero’s secondary button and the *Quiz teaser* button at your quiz page or app (default anchor: `#pet-quiz`).

## 2. Theme settings

| Group | What it controls |
|---|---|
| Brand | Logo, logo width, inverse logo, favicon |
| Colours | Cream, oat, teal, apricot, coral (primary CTAs only), mint, ink; **text on coral buttons** (ink = WCAG AA, cream = Canva look); star colour; Save-% chip |
| Typography | Bundled fonts or Shopify font picker; heading/body scale |
| Layout | Page width, section spacing (desktop / mobile) |
| Shapes & shadows | Card/panel/button/input radii, shadow strength, button drop shadow |
| Animation | Global on/off, reveal on scroll, hover lift (all motion also respects the visitor’s *reduce motion* setting) |
| Product cards | Image ratio, hover image swap, vendor, rating, badges, low-stock threshold, quick add |
| Cart | Drawer or page, free-shipping threshold, upsell (pick products or use Shopify recommendations), order note, reassurance line |
| Search | Predictive search on/off |
| Social media | Instagram, TikTok, Pinterest, Facebook, YouTube |

Every colour, font, radius, spacing and motion token is a theme setting and is written to CSS custom properties in `snippets/css-variables.liquid`.

## 3. Templates & sections

| Template | Sections (in order) |
|---|---|
| Home (`index.json`) | Hero · Trust strip · Shop by pet · Featured collection · Brand story · Subscribe banner · Quiz teaser · Reviews carousel · Care guides · Community grid · Newsletter |
| Collection | Collection banner · Product grid (toolbar, filters, chips, load more) · Brand story (promo) · Trust strip (ribbon) · Recently viewed · Newsletter |
| Product | Product information · Trust strip (ribbon) · Feature panel · Comparison table · Product reviews · Community grid · FAQ · Product recommendations · Recently viewed · Newsletter |
| Cart | Cart · Featured collection |
| Search | Search results (shared filters, sort, load more) |
| Blog / Article | Blog posts / Blog post · Newsletter |
| Page / page.contact | Page / Page + Contact form |
| 404, list-collections, password, gift card, customers/* | Dedicated main sections |

### Extra sections (add from *Add section* on any JSON template)

| Section | Use it for |
|---|---|
| Video reviews | TikTok/Reels-style 9:16 customer clips; muted in-view previews, tap for full-size with sound, product linked |
| Multicolumn | 2–4 columns of icon/image + title + text + link (soft cards or plain; swipe row on mobile) |
| Multirow | Alternating image + text rows, each with its own panel colour |
| Rich text | Eyebrow, heading, text, handwritten note and buttons, optionally on a coloured panel |
| Video | Shopify-hosted, YouTube or Vimeo behind a cover — the player loads only on play; optional silent loop |
| Shoppable image | Lifestyle photo with numbered product hotspots + product list (no JavaScript) |
| Countdown banner | Live timer to a date; on expiry shows a message or hides itself |
| How it works | 2–4 numbered steps on a dotted paw trail |
| Stats band | Big numbers that count up once (use real figures) |
| Logo list | “As featured in”/stockists, grid or slow marquee (only list genuine features) |
| Scrolling text | Oversized Fraunces marquee band with paw/sparkle separators |
| Promo tiles | 2–3 coloured clickable offer cards |
| Expert quote | Vet/trainer/founder quote with portrait and handwritten sign-off (real people only) |
| Featured product | One product with gallery strip, rating, price, variant pills, quantity and Add to Cart |

All extra sections share `assets/section-extras.css`; only video reviews, video, countdown and stats load small scripts. Every one respects the *Animations* switch and reduced motion.

Header group: Announcement bar (marquee / rotate / static) + Header. Footer group: Footer (menus, social, text, newsletter blocks). The cart drawer is a static section.

## 4. Metafields

Create these under *Settings › Custom data*. All are optional — anything empty is simply hidden.

| Owner | Namespace.key | Type | Used for |
|---|---|---|---|
| Product | `custom.subtitle` | Single-line text | Line under the product title (Text block, *Subtitle* style, left empty) |
| Product | `custom.callout` | Single-line text | Handwritten callout in the buy box (Text block, *Callout* style) |
| Product | `custom.ingredients` | Multi-line or rich text | “Ingredients” accordion |
| Product | `custom.feeding_guide` | Multi-line or rich text | “Feeding guide” accordion |
| Product | `custom.nutrition` | Multi-line text, one `Label: value` per line | Facts card in the Feature panel |
| Product | `custom.low_stock` | True or false | Forces the *Low stock* badge on/off |
| Product | `reviews.rating`, `reviews.rating_count` | Written by review apps | Stars, review count, Product JSON-LD `aggregateRating` |
| Collection | `custom.headline` | Single-line text | Collection banner H1 (falls back to the title) |
| Collection | `custom.callout` | Single-line text | Handwritten line above the collection H1 |

**Badges:** *Sold out* and *Sale* are automatic; *Low stock* uses tracked inventory ≤ the threshold; *Bestseller* and *New* come from product tags `bestseller` and `new`.

Accordion blocks can also use *Content › Product metafield* with any `namespace.key`, or connect a metafield to the text field with the dynamic-source button.

## 5. Performance & SEO

- Hero / collection banner / main product image load eagerly with `fetchpriority="high"`; everything else lazy-loads with `srcset`/`sizes` and explicit dimensions (no layout shift). The first row of cards on collection/search pages loads eagerly.
- CSS: `base.css` in the head; each section loads its own small stylesheet. JS: module scripts per feature (`theme.js`, `cart.js`, `animations.js`, `facets.js`, `product.js`, …).
- Recommendations, recently viewed, cart upsell and quick add are fetched on demand through the Section Rendering API.
- JSON-LD: Organization + WebSite (all pages), BreadcrumbList, Product (offers, rating), Article, FAQPage. Canonical URL and Open Graph / Twitter tags on every page.

## 6. Accessibility

- Native `<dialog>` for drawers, search, quick add and zoom (focus trapping, Esc, focus return); `<details>` accordions; skip link; visible apricot focus rings; 44–48px tap targets.
- Colour pairs meet WCAG 2.1 AA (body 14:1, headings 9:1, muted text ≥ 5.4:1, ink on coral 5.3:1). Star icons 3.9:1 (≥ 3:1 for graphics).
- All motion is opacity/transform only, pauses on hover/focus where it loops, and is removed for *prefers-reduced-motion*; the global *Animations* switch turns it off for everyone.
- All storefront strings live in `locales/en.default.json`; all theme-editor labels in `locales/en.default.schema.json` (692 strings).

## 7. QA checklist

**Global**
- [ ] Announcement marquee scrolls, pauses on hover/focus; with *Animations* off it's a single centred line
- [ ] Header sticks with a glass blur; dropdown / mega menu open on hover (mouse) and click (keyboard), Esc closes
- [ ] Mobile menu opens from the left, traps focus, closes on backdrop click / Esc
- [ ] Predictive search: type 2+ letters → products, collections, pages; arrow keys move through results
- [ ] Footer columns are accordions on mobile, open on tablet/desktop; country selector switches currency

**Cart**
- [ ] Add to Cart: button pops → cart badge pops → drawer opens with “✓ Added!”
- [ ] Quantity +/−, Remove, order note save; free-shipping bar updates and glides
- [ ] Upsell shows when recommendations exist; checkout and accelerated buttons work
- [ ] Cart page mirrors drawer changes; empty states on drawer and page

**Collection / search**
- [ ] Filters drawer (side panel desktop, bottom sheet mobile); results, URL, chips and count update without reload; back button restores state
- [ ] Sort, Load more (“Showing x of y”), numbered pages without JS; empty + no-match states
- [ ] Quick add on a single-variant product adds directly; multi-variant opens the option popup

**Product**
- [ ] Gallery: thumbnails, swipe + dots on mobile, zoom, video, 3D model
- [ ] Variant pills/swatches update price, button, URL and image; sold-out options look disabled
- [ ] Subscribe & Save switches price to the plan price (needs a selling plan)
- [ ] Sticky buy box on desktop; sticky Add to Cart bar appears on mobile after scrolling past the button
- [ ] Rating link jumps to reviews; recommendations and recently viewed appear

**Content & accounts**
- [ ] Blog tags, article (share, comments, prev/next), contact form success message, 404, password page
- [ ] Classic customer accounts: login, recover, register, account, order, addresses (only if the store uses classic accounts)

**Quality**
- [ ] `shopify theme check` → 0 offences
- [ ] Lighthouse mobile on a published (password-free) preview: Performance ≥ 85, Accessibility ≥ 95, Best practices ≥ 95, SEO ≥ 95
- [ ] Keyboard-only pass of every page; screen reader spot check (VoiceOver / NVDA)
- [ ] Reduce motion on: no movement anywhere, nothing appears late

## 8. Assumptions & design decisions

Things the Canva files didn't define, or where pages disagreed — chosen as follows (all editable):

1. **Artwork** — every Canva CSS/emoji illustration (clay dog, cat, packs, pedestal art, mailbox) is a plain **image or video slot** with a soft placeholder. Optional frames: arch, rounded, cut-out, pedestal, tilt.
2. **Header** — the homepage header style is used everywhere (product/collection pages differed); a centred-logo layout is available.
3. **Free shipping** — **$49** (one Canva page said $50).
4. **Buttons** — pill shape everywhere (the product page used 18px corners).
5. **Coral button text** — **ink** by default for WCAG AA (Canva's cream is 2.7:1); switch in *Colours*.
6. **Rating stars** — deeper apricot `#B86A12` so they reach 3:1 on cream.
7. **Footer headings** — homepage style (uppercase apricot) on every page.
8. **Footer columns** — Shop / Help / Follow from the Canva homepage; Help needs a `help` menu, Follow shows only with social links.
9. **Announcement** — the Canva line split into three marquee messages.
10. **Reviews** — homepage carousel ships with obvious placeholder text (“Paste a real customer review here…”), not the Canva sample quotes; no fake ratings or counts anywhere.
11. **Hero trust points** — Canva copy (“4.9★ rating · 20k+ happy pets · vet-approved”) kept, with a note to replace with real figures.
12. **Product-page copy** — FAQ, feature panel and comparison table use the Canva *salmon treats* copy as a template; it applies to every product until edited (or move them into a product-specific template).
13. **Sample cards** — without a collection/blog selected, Featured collection and Care guides show the Canva product names and guide titles as unlinked samples.
14. **Badges** — Bestseller/New from product tags; Low stock from tracked inventory (threshold 12) or the `custom.low_stock` metafield.
15. **Collection toolbar** — Canva's third (unlabelled) control was not built; filters live in a drawer on all sizes, as in the Canva file.
16. **Copy written for pages Canva didn't design** — cart/search/account messages, 404 (“This trail went cold.”), password page (“Something good is on its way.”), cart page cross-sell (“Before you go / Little extras they'll love.”).
17. **Animations** — Canva's 3D spin on the brand pack became a gentle sway (a flat image spinning in 3D looks broken); floats and drifts are softened so photos don't tilt.

## 9. Known limitations

- Lighthouse couldn't be run against the password-protected dev store; scores in §7 must be confirmed on a published or password-free preview.
- 3D models, product videos and selling plans weren't exercised on the dev store (no such products yet).
- Stores on **new customer accounts** use Shopify's hosted account pages; the classic `customers/*` templates only apply to classic accounts.

## Keeping in step with the store builder

The store builder's copy (`store-builder/themes/wildwag/src`) is the live version. It has these, applied there:
- the hardening passes
- the theme editor in nine languages (`t:` keys, `locales/*.schema.json`)
- the add-ons kits in `scripts/theme-addons`, including the product-information blocks: Emoji benefits, Urgency text, Clickable discount, Shipping checkpoints and Quantity selector

This repo was synced from that copy on 2026-10-15.

After changing files here:
1. Commit, then import the theme: `node scripts/import-theme.mjs wildwag ../wildwag-pet-theme`
2. Key and translate any new editor labels:
   - `node scripts/theme-schema-i18n.mjs wildwag`
   - `railway run node scripts/i18n-translate.mjs schema`
3. Copy `themes/wildwag/src` back here, so the two stay identical.

Never import an older checkout of this repo: it would undo the fixes made in the app.
