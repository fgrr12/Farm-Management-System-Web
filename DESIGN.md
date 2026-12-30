---
name: Cattle
description: A farm notebook for the phone, where every animal is its yellow ear tag.
colors:
  tag: "#ffcc14"
  tag-ink: "#15171a"
  ground: "#ffffff"
  ink: "#15171a"
  muted: "#4d545b"
  line: "#dfe2e4"
  panel: "#f1f2f3"
  edge: "#15171a"
  bad: "#b3140f"
  ok: "#146c36"
  primary: "#15171a"
  on-primary: "#ffcc14"
  header: "#ffcc14"
  on-header: "#15171a"
  bar: "#15171a"
  on-bar: "#ffffff"
  on-bar-muted: "#b9bfc4"
  dark-ground: "#15171a"
  dark-ink: "#f6f7f8"
  dark-muted: "#b4bac0"
  dark-line: "#353a40"
  dark-panel: "#23272b"
  dark-edge: "#d5d9dc"
  dark-bad: "#ff9d93"
  dark-ok: "#83d69f"
  dark-primary: "#ffcc14"
  dark-on-primary: "#15171a"
  dark-header: "#0b0c0e"
  dark-on-header: "#ffcc14"
  dark-bar: "#0b0c0e"
typography:
  number:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
    fontWeight: 900
    lineHeight: 1
    fontFeature: "lnum, tnum"
  headline:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 800
    lineHeight: 1.25
  title:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
  body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
  detail:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
    fontSize: "0.94rem"
    fontWeight: 400
rounded:
  lg: "8px"
  control: "12px"
  2xl: "16px"
spacing:
  gutter: "18px"
  gutter-desktop: "2rem"
  row-gap: "0.875rem"
  field-gap: "1.25rem"
  section: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 1.25rem"
    height: "54px"
  button-outline:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "54px"
  button-danger:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.bad}"
    rounded: "{rounded.control}"
    height: "54px"
  button-save:
    backgroundColor: "{colors.tag}"
    textColor: "{colors.tag-ink}"
    rounded: "{rounded.control}"
    height: "58px"
  field:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "54px"
  chip:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
  chip-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
    height: "48px"
  ear-tag:
    backgroundColor: "{colors.tag}"
    textColor: "{colors.tag-ink}"
    typography: "{typography.number}"
    size: "58px"
---

# Design System: Cattle

<!-- impeccable:design-map -->
Name: Cattle
Colors: primary: tag #ffcc14; neutral: ground #ffffff; status: bad #b3140f; primary: tag-ink #15171a; primary: primary #15171a; primary: on-primary #ffcc14; primary: header #ffcc14 (+23 more in the sidecar)
Fonts: Sofia Sans Extra Condensed Variable (number); Sofia Sans Variable (headline, title, body, label, detail)
Type sizes: headline 1.6rem, title 1.25rem, body 1rem, label 1rem, detail 0.94rem
Spacing: gutter 18px, gutter-desktop 2rem, row-gap 0.875rem, field-gap 1.25rem, section 2rem
Radius: lg 8px, control 12px, 2xl 16px
North Star: "The Ear Tag"
Rules:
- The Yellow Needs Black Rule. Yellow is a surface under black, or text on black.
- The Tag Says How It Is Rule. A tag is yellow when the animal is well, blue (#2a6bb8, white number) in treatment or while its milk cannot be sold, red (#c8201a, white number) when sick, grey when gone. The same in every screen and in both themes; `useHowItIs` gives the colour and its words.
- The Page Does Not Grow Rule. A page about one thing is as long after ten years as on the first day: the latest three of each list and a link to a screen of its own, by year or by month. Lists never open in place, and never load more on scroll.
- The App Is A Tag Rule. The app's icon is the yellow tag with the cow's head, on black where the phone cuts it. All sizes come from `public/icon.svg` with `bun run pwa:generate`; `badge.png` is the same drawing in white.
- The Red Means Wrong Rule. `bad` marks something that needs care, always with words that say what.
- The Torch Rule. In dark, the header is never yellow: it would dazzle someone milking at 4 am.
- The Same In Both Themes Rule. Toasts and the unread badge keep white text on #b3140f or #146c36 in both themes.
- The Weight Before Size Rule. Tell the first line from the second with bold and `muted`, not with smaller text.
- The Thumb Rule. Buttons and fields are at least 54px high, the main one 58px or more, animal rows 74px.
Don't:
- Don't use photo cards, stat cards, gradients, glows or decorative icon tiles.
- Don't put two filled buttons side by side.
- Don't say something with colour alone.
- Don't hide an action behind hover, a long press or a drag.
- Don't add shadows to separate things; use a line, a `panel` or an outline.
Do:
- Do show an animal with `<EarTag>` wherever it appears, beside its status in words.
- Do use the theme tokens and check each screen in light and dark.
- Do give every icon a word beside it.
- Do use Phosphor `bold` icons, with `fill` for the active navigation item and the main action.
- Do put every text in both files of `src/locales/`, in farm words.
Components (18): Ear tag (signature), Page, Buttons, Rows, Fields, Choices, Navigation, Milking list, Messages, Ear Tag, Primary Button, Outline Button, Danger Button, Save Bar, Field, Chip, Animal Row, Navigation Item
Map: src/index.css
Map: src/components/
Map: src/locales/
Full: .impeccable/design-full.md (read a section when you need its detail)
