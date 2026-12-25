# PyClan brand kit

## The marks

- **The full crest** is for the website header, footer, and home page hero.
  A blue and a yellow snake lean out on either side of a shield, above a green
  PyClan ribbon with leaves. The shield carries the Sett, and each of its threads runs out to
  a network node: a clan of contributors, connected like a neural network. The ring around
  the crest and the ribbon's small dots repeat those nodes.
- **The compact crest** is for other small spots, 40 to 95px high, beside the name. It keeps
  the snakes and the Sett shield, and drops the ribbon, ring and network.
- **The Sett** is for icons and anything smaller. A sett is the thread pattern that identifies a
  clan's tartan. Its strands pass over and under each other, with one coral thread.

The Sett weave and coral thread appear in the full crest, compact crest, and Sett marks.

## Which file to use

| Need | File |
|---|---|
| Crest | `svg/pyclan-crest-on-dark.svg`, `-on-light.svg` |
| Compact crest | `svg/pyclan-crest-compact-on-dark.svg`, `-on-light.svg` |
| Website header, footer and home page | `../public/brand/pyclan-crest-on-dark.svg`, `-on-light.svg` |
| Sett with the name | `svg/pyclan-logo-on-dark.svg`, `-on-light.svg` |
| Sett alone, 24px and up | `svg/pyclan-sett-on-dark.svg`, `-on-light.svg` |
| Sett alone, 16 to 23px | `svg/pyclan-sett-small-*.svg` |
| One-colour print, engraving | `svg/*-mono-black.svg`, `*-mono-white.svg` |
| Places that don't accept SVG | `png/` and `webp/`, all with transparent backgrounds |
| Browser tab | `svg/favicon.svg`, `icons/favicon.ico` |
| App icons | `icons/icon-*.png`, `apple-touch-icon.png`, `app-store-1024.png` |
| Link previews | `icons/og-image.png` |
| Background pattern | `svg/pyclan-pattern-dark.svg`, `-light.svg` (repeating tiles) |
| Animated logo | `motion/*.webm` |
| Sound logo | `audio/pyclan-sound-logo.mp3`, `.ogg`, `.wav` |

In file names, "on-dark" means "for use on a dark background".

## Colour

| Name | Hex | RGB | Use |
|---|---|---|---|
| Coral | `#C9412F` | 201 65 47 | The coral thread, buttons |
| Charcoal | `#0C0C0E` | 12 12 14 | Dark backgrounds, app icons |
| Paper | `#F2EFE9` | 242 239 233 | Weave |
| Ink | `#1C1B1F` | 28 27 31 | Weave on light |
| Green | `#8CC152` | 140 193 82 | Ribbon and leaves |
| Blue | `#3776AB` | 55 118 171 | Left snake |
| Yellow | `#FFD43B` | 255 212 59 | Right snake |
| Page | `#F6F4EF` | 246 244 239 | Light backgrounds |

Coral reaches at least 3:1 contrast on charcoal, page and white, which is enough for
graphics. For coral text, use `#FF8A78` on dark and `#B23524` on light.

The crest also uses these shades:

| Part | Highlight | Shading | Outline |
|---|---|---|---|
| Left snake | `#7AB3E0` | `#24517A` | `#16324D` |
| Right snake | `#FFEB99` | `#B88400` | `#6B4C00` |
| Leaves | `#C1DD7D` | `#396323` | `#223A18` |

The ribbon folds are `#396323`, its lettering is `#223A18` with a `#D9EDA6` edge, and
the network nodes in the shield are `#6B7280`. The ring is Paper on dark and Charcoal on light.

## Typography

- **Newsreader Light (300):** the Sett wordmark and large titles, tracked at -0.02em.
- **Newsreader Medium (500):** the name beside the compact crest, tracked at -0.015em.
- **Inter (400, 500, 600):** body text, interface text, and the website wordmark (500).
  ExtraBold (800) for the crest ribbon only.
- **IBM Plex Mono (400, 500):** code.

All three use the SIL Open Font License 1.1. The lettering is already converted to
outlines, so the logo files need no font. Don't retype it.

## Space and size

- **Clear space:** keep one strand width free around the Sett (about one seventh of its
  height), and one tenth of the crest's width around the crest.
- **Minimum size:** 96px for the full crest outside the website header and footer, 40px for
  the compact crest, 24px for the Sett and the logo, and 16px for the small Sett.
- **Name:** always write "PyClan", in text and on the ribbon.

## Don't

- Put a crest and the Sett side by side as one logo.
- Recolour the snakes, the ribbon or the coral thread.
- Use the crest in a way that suggests the Python Software Foundation runs or endorses
  PyClan. Blue and yellow are also the colours of the Python logo.
- Add the Python logo to the crest, or place it beside the marks as if they were linked.
- Rotate, stretch, outline, or add shadows or gradients.
- Put the full-colour marks on a busy photo or on coral. Use a one-colour version.

## Motion

- **Crest:** the snakes rise, the shield opens, the ribbon unrolls as the coral thread
  lands, then the network lights up.
- **Logo:** the threads weave together, coral last, then the name appears.

The crest videos still show the earliest crest, with green snakes and a paper ribbon.

Each lasts 2.8 seconds and plays once. The files ending in `-sound` include the sound
logo. The transparent versions use VP9 with alpha, which Safari doesn't support, so give
Safari an opaque file or the SVG. When a visitor prefers reduced motion, show the SVG.

## Sound

Three rising notes, 1.7 seconds long, timed to the three main steps of each animation.
Made with ElevenLabs Sound Effects v3. Play it only after a visitor's action or inside a
video, never automatically on a page.
