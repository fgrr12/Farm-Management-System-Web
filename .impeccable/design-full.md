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

## Overview

**Creative North Star: "The Ear Tag"**

The animal's number is the interface. An animal appears as its yellow ear tag with a big black number, because that is how people on the farm name it. Yellow and black come from the tag; everything else is plain ground, thin lines and large words.

The app is used in strong sun, in a dark barn, and with wet or gloved hands. So surfaces are flat, contrast is high, targets are big, and each screen has one obvious thing to do.

Tokens live in `src/index.css`. The parts live in `src/components/`; build a screen from them before writing new markup.

**Key Characteristics:**

- Ear tags instead of photos or IDs.
- Flat rows split by thin lines, not cards.
- One filled button per screen, outlined buttons beside it.
- Black bar at the bottom, yellow header on top (near-black in dark).
- Bold Phosphor icons, almost always with a word.

## Colors

Tag yellow and black on white, with red kept for what is wrong. Use the Tailwind names (`bg-primary`, `text-muted`, `border-edge`); they change with the theme by themselves. In the frontmatter, `dark-*` is the dark value of the same token, not a class you can use.

### Primary

- **Tag Yellow** (`tag`, #ffcc14) with **Tag Black** (`tag-ink`, #15171a): the ear tag, the save button, the active item on the bar, the milk bars. Same in both themes.
- **Action** (`primary` / `on-primary`): the filled button and anything selected. Black with yellow text in light, yellow with black text in dark.
- **Header** (`header` / `on-header`): yellow in light, near-black with yellow text in dark.
- **Bar** (`bar`, `on-bar`, `on-bar-muted`): navigation and save bar. Dark in both themes.

### Neutral

- **Ground / Ink** (`ground`, `ink`): page and text.
- **Muted** (`muted`): second lines, units, hints. Never for something that must be acted on.
- **Line** (`line`): row dividers and the pressed state of quiet surfaces.
- **Panel** (`panel`): the grey summary block, row hover, loading shapes.
- **Edge** (`edge`): outlines of everything that can be tapped or typed in, chosen or not, and the focus ring.

### Status

- **Bad** (`bad`): sick, late, do not sell the milk, errors, removing something.
- **Ok** (`ok`): "all well" text.

### Named Rules

**The Yellow Needs Black Rule.** Yellow is a surface under black, or text on black. It is unreadable on white (1.5:1), so never use it for text, icons or thin lines there.

**The Red Means Wrong Rule.** `bad` marks something that needs care, always with words that say what. It is never decoration.

**The Torch Rule.** In dark, the header is never yellow: it would dazzle someone milking at 4 am. Use `header` and `on-header`, not `tag`.

**The Same In Both Themes Rule.** Toasts and the unread badge keep white text on #b3140f or #146c36 in both themes. Do not put white text on `bg-bad` or `bg-ok`: those turn pale in dark.

## Typography

**Body Font:** Sofia Sans Variable (`font-sans`).
**Number Font:** Sofia Sans Extra Condensed Variable, weight 900 (`.big-number`, and inside the ear tag).

The root size is 106.25%, so 1rem is 17px. Sizes and spacing in rem come out slightly larger than Tailwind's names suggest.

### Hierarchy

- **Number** (900, line-height 1): totals that must be read at a glance: 3rem on Today, 2.1rem in the save bar, 1.5rem in tables.
- **Headline** (800, 1.6rem): the screen title in the header. One `h1`, drawn by `Page`.
- **Title** (800, 1.25rem): section titles. Dialog titles use 1.5rem.
- **Body** (400, 1rem, 1.35): running text; 1.125rem for a sentence that explains a step.
- **Label** (700, 1rem): buttons, field labels, the first line of a row.
- **Detail** (400, 0.94rem, about 16px): second lines and hints. Only the navigation labels are smaller (0.82rem, 700).

### Named Rules

**The Weight Before Size Rule.** Tell the first line from the second with bold and `muted`, not with smaller text.

## Layout

Phone first: what a phone shows is the least that does the job. From `lg` (1024px) the same screens use the room to tell more, never to ask for more; `xl` (1280px) only adds columns. What a phone does not need it does not load: `useDesktop()`.

- **Width:** `Page` gives a 42rem column (`max-w-2xl`), or 64rem (`wide`, 80rem from `xl`) for screens with columns on a computer.
- **Gutter:** 18px on the phone, 2rem from `lg`.
- **Columns:** Today (milk board, buttons and herd; then attention, tasks and dates), Milk, Tasks, Dates and one animal. Animals is a table that sorts by any heading (`HerdTable`), rows on a phone.
- **Dates:** from `xl` each day says what it has; below, a yellow mark.
- **Navigation:** five items along the bottom on a phone; a 16rem column on the left from `lg`, with every destination in two groups: every day, and the farm. Animals and Tasks carry the number of what is waiting.
- **Save bar:** fixed at the bottom, over the navigation. `Page` leaves room for it when `footer` is passed.
- **Rhythm:** 2rem before a section, 1.25rem between fields, 0.75rem between stacked buttons.
- **Safe areas:** header, bars, dialogs and toasts respect `env(safe-area-inset-*)`.

**The Thumb Rule.** Buttons and fields are at least 54px high, the main one 58px or more, animal rows 74px. Small secondary controls (chips, icon buttons) never go under 44px.

## Elevation & Depth

Flat. Depth comes from solid colour (header, bar, panel) and from outlines. The only shadow is the toast's (`0 8px 24px rgb(0 0 0 / 0.3)`), because it floats over anything. Dialogs separate with a dark backdrop, `rgb(11 12 14 / 0.6)`.

**Motion.** Two animations, both off when the person asks for less movement: `.rise` (220ms) for what arrives (dialog, toast, update notice) and `.waiting` (a slow pulse) for loading and saving.

## Shapes

- **12px** (`rounded-control`): buttons, choices, chips, fields (`.control`), panels, photos, toasts.
- **8px** (`rounded-lg`): icon buttons, check boxes, calendar days.
- **16px** (`rounded-2xl`): dialogs; only the top corners on a phone.
- **Outlines:** 2.5px on buttons, choices, chips, fields and check boxes, 1px `line` between rows.
- **Ear tag:** its own cut shape with a white hole. No other element uses it.

## Components

### Ear tag (signature)

`<EarTag number size look />`. 58px in lists, 84px at the top of a form about one animal, 112px on the animal's own screen. The number shrinks by itself to fit. `look` comes from `useHowItIs`, with the words that go beside it: none is yellow (well), `care` blue (in treatment, or its milk cannot be sold), `bad` red (sick), `gone` grey (sold, dead or lost). Yellow now says something, so pass it for every known animal. The public page is always yellow.

### Page

Every signed-in screen is a `<Page>`. Screens on the navigation get the voice and notice buttons; the rest pass `back`. A form passes `onSubmit` and a `footer` with `<SaveButton>`. Use `<LoadedPage>` when the screen cannot be drawn before something is read, and `<Loaded>` for a part of it: they cover loading, no signal and retry.

### Buttons

`<Button>` and `<ButtonLink>`, with `look`:

- **primary:** the one main action. Filled.
- **outline:** the other actions.
- **danger:** red outline, never filled. Put it last, and confirm with `ask()` before deleting a record.
- **plain:** underlined, for a way out such as "Olvidé la contraseña".
- **tag:** yellow, only on the black bar. Normally through `<SaveButton>`.

`big` gives 58px. `busy` disables and pulses. Disabled is half opacity. Filled buttons dim on hover and press; outlined ones turn `panel`, then `line`.

### Rows

`<Row>` inside `.rows`: something on the left (ear tag or a `size-8` icon), a bold line, a muted line, and a caret if it opens something. `bad` turns the second line red and bold. Add `.rows-long` to lists of animals.

### Fields

`TextField`, `NumberField`, `SelectField` and `AreaField`. The label is always above; optional fields say so; the error replaces the hint, in red and bold, under the field. Focus is a 3px yellow ring outside the black border. Numbers use `NumberField` (number pad, takes a comma, shows the unit). Put rarely used fields inside `<MoreFields>`.

### Choices

`<Choice>` shows two to eleven answers as big buttons instead of a drop-down. `<CheckBox>` has a 2rem box. With words inside, the whole line is the target; when the line also opens something (tasks), the box stands alone and the words are the link. Chips (`chipClass()`: outlined, filled with `primary` when on) filter a list or fill in a value.

### Navigation

Dark bar, icon with its word. The active item is yellow with the filled icon on a phone, and a yellow block on a computer.

### Milk board (computers)
Milk day by day in yellow columns on a black board (`Board`, `MilkChart`), in both themes: yellow cannot be read on white. Grey is what could not be sold, the dashed line the average, and today does not count for it. One board per screen. Its numbers are also in the list beside it or one link away.

### Milking list

Ear tag, what the cow gave before, and a 8rem number box; Enter goes to the next cow. The running count and total stay in the black bar above the save button. Reuse this pattern for one number per animal.

### Messages

Nothing typed disappears in silence. A milking left halfway shows as `<MilkingDrafts>` on Today, and a note the backend refused later stays in the red `<Unsent>` bar until someone sends it again, corrects it or deletes it.

`showToast()` for what happened, at the top: green for 4 seconds, red for 9. Pass `undo` when a tap makes something leave the screen. `ask()` for a yes or no. `<Dialog>` for anything else on top; it rises from the bottom on a phone and is centred from 640px. `<Empty>` for an empty list: icon, one sentence and, if it helps, one button.

## Do's and Don'ts

### Do:

- **Do** show an animal with `<EarTag>` wherever it appears, beside its status in words.
- **Do** use the theme tokens and check each screen in light and dark.
- **Do** give every icon a word beside it. Where only the icon fits (back, close, caret), give it an `aria-label` or hide it if the row already says it.
- **Do** use Phosphor `bold` icons, with `fill` for the active navigation item and the main action.
- **Do** put every text in both files of `src/locales/`, in farm words.

### Don't:

- **Don't** use photo cards, stat cards, gradients, glows or decorative icon tiles.
- **Don't** put two filled buttons side by side.
- **Don't** say something with colour alone.
- **Don't** hide an action behind hover, a long press or a drag.
- **Don't** add shadows to separate things; use a line, a `panel` or an outline.
