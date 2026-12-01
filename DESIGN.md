---
name: Tito Expense Tracker
description: A calm phone app for seeing your month as a pace, in Tito indigo on warm cream, with one gold pop. The same palette as the Tito web app.
colors:
  indigo-deep: "#1A1D4F"
  indigo: "#272C77"
  indigo-light: "#353CA0"
  indigo-pale: "#E6E9FF"
  gold: "#C89B3C"
  clay: "#C75D3F"
  clay-pressed: "#B55238"
  clay-tint: "#F5E2D9"
  white: "#FFFFFF"
  brand: "#272C77"
  brand-pressed: "#353CA0"
  accent: "#353CA0"
  accent-tint: "#E6E9FF"
  on-brand: "#FFFFFF"
  on-brand-soft: "#E6E9FF"
  pop: "#A57F2E"
  pop-on-ground: "#876826"
  pop-on-brand: "#876826"
  badge: "#F7EFDD"
  on-badge: "#7A5D22"
  burgundy: "#A74B31"
  burgundy-tint: "#F5E2D9"
  positive: "#58754A"
  ground: "#FAF6F0"
  surface: "#FFFFFF"
  raised: "#F4EFE5"
  ink: "#1A1815"
  ink-soft: "#4A453E"
  ink-mute: "#736C64"
  line: "#E5DFD2"
  line-soft: "#EFE9DB"
  field-border: "#8A8278"
  switch-off: "#8A8278"
  bar-muted: "#8489CD"
  ground-dark: "#12143A"
  surface-dark: "#1C1F4F"
  raised-dark: "#252963"
  button-dark: "#5E65CA"
  accent-dark: "#9599DC"
  accent-tint-dark: "#2A2F6E"
  pop-dark: "#C89B3C"
  pop-on-brand-dark: "#DEC48C"
  badge-dark: "#3A3326"
  on-badge-dark: "#D9B15A"
  burgundy-dark: "#E88A6E"
  burgundy-tint-dark: "#3D2433"
  positive-dark: "#7CA16B"
  ink-dark: "#FAF6F0"
  ink-soft-dark: "#C9C3B8"
  ink-mute-dark: "#9D968E"
  line-dark: "#34386E"
  field-border-dark: "#6569A2"
  switch-off-dark: "#6569A2"
  bar-muted-dark: "#6167B5"
typography:
  hero:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: "46px"
    letterSpacing: "-0.8px"
  total:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: "50px"
    letterSpacing: "-1px"
    fontFeature: "tnum"
  large-title:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: "38px"
    letterSpacing: "-0.5px"
  title:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "26px"
  headline:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "22px"
  body:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "22px"
  body-strong:
    fontFamily: "Outfit Medium, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: "22px"
  sub:
    fontFamily: "Outfit, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "19px"
  caption:
    fontFamily: "Outfit Medium, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  button:
    fontFamily: "Outfit SemiBold, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "22px"
rounded:
  s: "8px"
  m: "12px"
  l: "16px"
  xl: "20px"
  xxl: "28px"
  pill: "999px"
spacing:
  xs: "4px"
  s: "8px"
  m: "12px"
  l: "16px"
  xl: "20px"
  xxl: "24px"
  xxxl: "32px"
  huge: "44px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: "52px"
  button-primary-dark:
    backgroundColor: "{colors.button-dark}"
    textColor: "{colors.white}"
  button-secondary:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
  button-danger:
    backgroundColor: "{colors.burgundy-tint}"
    textColor: "{colors.burgundy}"
    rounded: "{rounded.pill}"
  onboarding-button:
    backgroundColor: "{colors.white}"
    textColor: "{colors.indigo}"
    rounded: "{rounded.pill}"
    height: "56px"
  dock-add-button:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    size: "56px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xxl}"
    padding: "0 16px"
  panel-dark:
    backgroundColor: "{colors.surface-dark}"
    rounded: "{rounded.xxl}"
  glass-card:
    backgroundColor: "deep indigo at 25% (30% dark), then white frost at 10%"
    border: "1px white at 32% (28% dark)"
    rounded: "{rounded.xl}"
    padding: "16px"
  stat-card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    padding: "16px"
  badge:
    backgroundColor: "{colors.badge}"
    textColor: "{colors.on-badge}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
  dock:
    backgroundColor: "white at 94% (frosted glass), both modes"
    border: "1px ink at 10%"
    rounded: "{rounded.pill}"
    height: "64px"
    width: "88% of the screen, centred, 16px above the safe area"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.m}"
    height: "50px"
  toast:
    backgroundColor: "{colors.indigo-deep}"
    textColor: "{colors.white}"
    rounded: "{rounded.m}"
    height: "52px"
---

# Design System: Tito Expense Tracker

## Overview

**Creative North Star: "Your month as a pace, in Tito indigo"**

The app reads a month as a pace, not a ledger. A deep indigo gradient header holds the one number that matters (what you have spent so far), a soft indigo pale pace line against last month, and glass cards for each currency. Below it the app is calm and orderly: rounded panels, a dark Quick add panel for logging in one tap, budget cards in two columns, and a floating white-glass finance dock with the Add expense button at its centre. The look borrows the general language of premium finance apps (gradients, glass, dark panels) and builds it from our own components and SVG shapes; it copies no specific design or artwork.

Colour is rationed. Indigo is the brand and the primary action; indigo light marks links, the active tab and progress; indigo pale tints; gold is the one pop, used sparingly and only on dark or indigo surfaces; clay marks a passed budget or an error, always with words. Type is Outfit throughout, with tabular figures on every amount. One look ships on iOS, Android and the web build.

**Key Characteristics:**
- A static deep indigo → indigo → indigo light gradient in the hero at the top of every tab (with a white flare in its top-right corner) and on the onboarding slides, and nowhere else.
- Every tab opens with the same hero: the title in the same place and style, then the month switcher and headline figure. Below it, rounded panels on the warm cream ground (light) or deep indigo (dark), following the Appearance setting; Quick add stays a dark panel in both modes.
- Frosted glass cards on the gradient: a deep indigo tint with a white frost, a light edge and a top highlight, no blur.
- One full-width primary button per task screen; on the tabs, the one primary action is the raised + in the middle of the dock.
- Light and dark are designed pairs; every text pair meets WCAG AA and every indicator 3:1.

## Colors

The app uses the Tito web app's palette (expenses.titofinance.com, `css/style.css`): Tito indigo on a warm cream base, gold as the one pop, clay for over budget. **Light mode follows the web app, with more depth:** the hero card and onboarding are a soft diagonal gradient from white through #F3F4FF to indigo pale #E6E9FF, with a warm gold glow (#F1DDAF at 55%) in the text-free top-right corner and no flare or sheen, and ink text; glass cards are frosted white (white at 62% with a white edge at 90%); white cards and panels carry the web's soft shadow (0 1px 2px and 0 8px 24px of ink at 5–7%) and a 1px #E5DFD2 edge; budget and progress fills are an indigo gradient (#272C77 → #6E75CF; #7A80D6 → #B3B6EE in dark), and the dock's + is an indigo gradient too; Quick add and Latest are white panels; buttons are indigo with #F4EFE5 labels (the onboarding button too); the toast is ink #1A1815 with cream text; the pace line is indigo light. The web app has no dark mode; the app's dark mode keeps the indigo gradient hero, glass cards and white button labels, built from the brand on deep indigo. Where a web colour is too light to read as text on its background, a deeper (or, in dark mode, lighter) shade of the same hue is used for text only; see **Text-only shades** below. `scripts/check-contrast.mjs` checks every pair.

### Primary
- **Brand gradient** (tab heroes and onboarding, dark mode; light mode uses the white-to-cream hero above): a static diagonal from **Deep Indigo** (#1A1D4F, top left) through **Indigo** (#272C77) to **Indigo Light** (#353CA0, bottom right), the same in both modes, with an **Indigo Pale** (#E6E9FF) glow at 22% (14% dark) in the text-free top-right corner and a faint white sheen bottom-left. Heroes add a white **flare** (55% at the corner, fading to 0 within 32% of the box) in the same corner; no text sits there. On the Home header a 28px band at the bottom fades to indigo pale in light mode (to the deep indigo ground in dark mode); no content ever sits in that band. Drawn by `BrandGradient` with react-native-svg; the gradient itself never animates (on onboarding a separate soft glow drifts behind the illustration; see Motion).
- **Indigo** (#272C77, brand / button): the primary button and the dock's + in light mode; pressed lifts to **Indigo Light**.
- **Indigo Light** (#353CA0, accent): links, the active tab, progress fills, the focused field border and selection outlines, on the light ground. In dark mode text needs more light, so the accent lifts to **#9599DC**; the dark primary button is **#5E65CA**, an indigo that keeps its white label at 5.0:1 and still stands 3:1 off the dark surface.
- **Indigo Pale** (#E6E9FF): tints behind selected items and the secondary button, the gradient's glow, the pace line, the toast's Undo, the avatar disc and secondary text on the gradient (`onBrandSoft`).

### The pop
- **Gold** (`pop`): the ONE pop colour. The today dot on the pace line, the active onboarding indicator and the check on success toasts. Only on dark or indigo surfaces (gradient, glass, dark panels, toasts). Dark mode uses the web gold #C89B3C; light mode uses #A57F2E, a touch deeper, so the dot stands 3:1 on the hero, even under its warm glow.
- **Deep Gold** (#876826, `popOnGround`): the pop on cream and white: the mark above the selected Reports bar and the wordmark dot on light grounds. In dark mode it is the web gold itself.
- **`popOnBrand`** (#876826 light, pale gold #DEC48C dark): the pop as text on glass cards (the % chip on the onboarding pace card).
- **% badges:** deep gold #7A5D22 on a gold tint #F7EFDD (light); #D9B15A on #3A3326 (dark).

### Warning
- **Clay**: a budget passed (bar fill, badge, "₦8,350 over" words) and form errors; destructive text on the clay tint (#F5E2D9 light, #3D2433 dark). Light mode uses #A74B31, a deeper clay, because the token is also used as text and the web clay #C75D3F reads at only 3.3–4.2:1 on the light grounds and its tint (the web's pressed clay #B55238 also falls short on the warm surface and the tint). Dark mode uses the lighter clay #E88A6E. Always with words, never colour alone, never alarm red. (The token is still named `burgundy` in code.)
- **Moss** (positive, #58754A / #7CA16B): reserved for positive status text.

### Neutral
- **Ground** (light #FAF6F0, warm cream; dark #12143A, deep indigo) under every screen.
- **Surface** (white / #1C1F4F) for panels, cards, sheets and fields; **Raised** (#F4EFE5, the web's warm surface / #252963) for the dark toast and raised tones.
- **Ink** (#1A1815 / cream #FAF6F0), **Ink Soft** (#4A453E / #C9C3B8), **Ink Mute** (#736C64 / #9D968E) for text; **Hairline** (#E5DFD2 / #34386E) for dividers and tracks; **Field Border** and **Switch Off** (#8A8278, the web's ink mute / #6569A2) at 3:1 against surface and ground. The web's soft line #EFE9DB has no use in the app yet.
- **Muted Bar** (#8489CD / #6167B5): unselected Reports bars, 3:1 against ground and surface.
- **On-brand Soft** (#E6E9FF): secondary text on the gradient, 4.5:1 against its brightest point, and above that on glass.

### Text-only shades
Web colours that fail WCAG AA as text where the app uses them, and the shade used instead (same hue):

| Web colour | Fails on | Ratio | App text shade | Ratio |
|---|---|---|---|---|
| Ink mute #8A8278 | cream, white, warm surface | 3.3–3.8 | #736C64 | 4.5–5.2 |
| Gold #C89B3C | cream, white, warm surface | 2.2–2.6 | #876826 (`popOnGround`) | 4.5–5.2 |
| Gold #C89B3C | its badge tint | under 3 | #7A5D22 (`onBadge`) | 4.5+ |
| Gold #C89B3C | white cards (light), glass on the gradient (dark) | 2.6 / 3.0 | #876826 light, #DEC48C dark (`popOnBrand`) | 5.2 / 4.5 |
| Clay #C75D3F | cream, white, warm surface, clay tint | 3.3–4.2 | #A74B31 | 4.5+ |

The web's ink mute #8A8278 is still used, unchanged, for field borders and the switch track, where 3:1 is the bar.

### Category hues
Each category has a light and a dark icon colour; its disc is the same hue at 12% (light) or 18% (dark). Inside dark panels the dark hues are used in both modes. Every icon reaches 3:1 on its disc over surface and ground. The web app's category colours (plum, slate, moss, sand, rose, teal) plus indigo, gold and clay; where a web colour is too light on its own disc, a deeper (light) or lighter (dark) shade is used. Pairs: Rent and Education indigo #353CA0 / #6E75CF; Food and Savings moss #6B8E5A / #6B8E5A; Transport and Other slate #4A5B66 / #68808F; Bills and Business sand #A1804C / #B89968; Airtime and Entertainment teal #2D7A7A / #328989; Family and Shopping rose #BF6D84 / #C2748A; Faith plum #8B4A6B / #AD658A; Personal care and Gift gold #A57F2F / #C89B3C; Health clay #C75D3F / #C75D3F.

### Named Rules
**The One Pop Rule.** Gold is the only pop, and it appears only on dark or indigo surfaces; on light surfaces use deep gold. It marks today, the active step, a % figure or a success, and never fills a large area.

**The One Warning Rule.** Clay means a budget passed or an error, and nothing else.

**The Never-Red Rule.** Overspending is shown in clay with words ("₦4,000 over"), never in alarm red and never by colour alone.

**The Disc-Only Rule.** Category colour lives inside the small tinted icon disc and nowhere else: not in bars, legends or charts.

**The One Gradient Rule.** The brand gradient appears only in the tab heroes and on the onboarding slides, and it never moves. The one exception is a soft indigo pale glow that drifts slowly behind the onboarding illustrations, kept inside the illustration box and away from all text.

## Typography

**Font:** Outfit (Regular 400, Medium 500, SemiBold 600), with system-ui as the fallback.

**Tabular figures:** Outfit's default digits are proportional, but its `tnum` OpenType feature gives all ten digits the same width (590 units) in every weight. Every amount sets `fontVariant: ['tabular-nums']` (the `numeric` prop on `T`), so columns of money align.

### Hierarchy
- **Hero** (SemiBold 40/46, -0.8): onboarding headlines.
- **Total** (SemiBold 44/50, -1, tabular): the month total and the amount input. Shrinks to fit, down to 60%.
- **Large Title** (SemiBold 32/38, -0.5): tab titles and task-screen titles.
- **Title** (SemiBold 20/26): panel titles, stat figures, greeting.
- **Headline** (SemiBold 17/22): month switcher, form group labels, day headers.
- **Body** (Regular 16/22) and **Body Strong** (Medium 16/22): running copy; row titles and amounts.
- **Sub** (Regular 14/19): subtitles, labels, hints, errors.
- **Caption** (Medium 12/16): chart labels, tab labels, badges, Quick add labels.
- **Button** (SemiBold 17/22): every button label.

Sizes scale with the OS text size up to 2× (1.5× for the amount input, 1.6× for tile labels).

## Layout

A single phone column. Screens use 16px side margins with panels edge to edge inside them; titles inset 4px more. A 4/8 scale (4, 8, 12, 16, 20, 24, 32, 44). Every tab starts with the shared hero card (`ScreenHero`): a rounded (28px) gradient card set 16px in from the screen edges, so the page's ground shows around it, with the title ("Hello, Ada" on Home, the tab name elsewhere) at the same position and size, then the month switcher and the month total (Home adds the pace line, chart and glass currency cards; Settings shows the account). Home continues with Quick add, Budgets (two columns), Where it went (top five) and Latest; its body follows the Appearance setting. Expenses, Reports and Category detail open with two stat cards where it helps, then panels. The floating dock (Home, Expenses, the raised +, Reports, Settings) is the only navigation; adding is a button, not a tab. Tab screens reserve the tab bar's height plus room for the Add button at the bottom, so nothing hides behind them.

## Motion

Calm and brief, never decorative for its own sake, and always off with Reduce Motion (the end state appears at once):
- **Reveal:** when a tab first appears, the hero card and then each section fade in and lift 12px, 70ms apart (380ms each).
- **Counting totals:** hero totals count up to their value (650ms ease-out) and again when the month changes; screen readers hear the final figure.
- **Budget bars** grow to their level (700ms ease-out).
- **Press:** Quick add tiles and budget cards press in slightly (to 94–97%).
- **Toast** slides up over 220ms and out over 180ms.
- **Bottom sheet** slides up over 300ms and down over 200ms; dragging follows the finger.
- **Charts** on Reports grow in over 700ms when the month changes.
- **Onboarding** illustrations play once each time their slide shows: cards slide in, icons pop, totals count up, the pace line draws itself, budget bars grow and the donut sweeps in (0.4–1.4s, ease-out). Glass cards float a few points up and down over about 3s, and a soft indigo pale glow drifts behind them over 9s. Calm, never busy.
The brand gradient itself never moves.

## Elevation & Depth

Flat by default, separated by tone: panels and cards (surface) on the ground; in dark mode ground, surface and raised step up in light. Shadows only on things that float: the dock (deep indigo at 22%, 24px blur, 10px down) and the toast (black at 18%).

## Shapes

Round and soft. Panels 28px; cards, glass cards and budget cards 20px; fields, toasts and tiles 12px; chart bars 8px; every button, the dock's + button, segmented controls, badges and the onboarding indicator are full pills. Icons are Tabler outline glyphs at 1.75 stroke.

## Components

### Buttons
- **Primary:** indigo with white label (light); #5E65CA with white label (dark). One per task screen, in a bottom bar above a hairline.
- **Secondary:** indigo pale with indigo light label. **Danger:** clay tint with clay label. **Plain:** transparent, indigo light label.
- **Onboarding:** a white pill with an indigo label on the gradient; Next, then Create an account.

### Finance dock
A frosted white-glass bar floating over the page in both modes: 88% of the screen width, centred, 16px above the bottom safe area, 64px tall with pill ends. White at 94% (the most see-through it can be while its labels stay at AA with deep indigo scrolling behind it), a 1px ink-tinted edge, a light highlight along the top and a soft indigo shadow, so it always stands out from the page. Home and Expenses on the left, Reports and Settings on the right, icon over label, in the light palette: the active tab in indigo light, the others in Ink Mute. In the middle, a raised 56px round **+** in indigo with a white plus, set 14px above the bar in a ring of the same glass, opens Add expense from any tab: the app's one primary action, one tap away. The dock steps aside while the keyboard is open. Built with expo-router/ui on every platform.

### Panels and cards
- **Panel:** 28px corners, surface fill, an optional title row with an action on the right. A **dark panel** renders its contents in the dark palette in both modes (Quick add, Latest).
- **Glass card:** on the gradient only: deep indigo tint at 25%, then a white frost at 10% (the most that keeps white, soft and pale gold text at AA over the whole gradient), a 1px white edge at 32%, a brighter highlight along the top and a small decorative two-circle mark top-right; 20px corners. A translucent fill rather than a blur, so it looks the same in Expo Go, on Android and on the web; the tint darkens what is behind it, which keeps white text on it above AA.
- **Stat card:** a label, a figure and a short note, in 2-column rows.
- **Budget card:** icon disc and % badge, the name, "spent / budget", a slim bar, and "left" or "over" in words.
- **Badge:** a small pill with a figure: deep gold on a gold tint (gold on a dark gold tint in dark mode); clay on its tint when over.

### Quick add
A dark panel with a 4-column grid of the visible categories: icon disc and a short label (the full name for screen readers). A tap opens Add expense with that category chosen.


### Currencies
**Currency picker** (setup step 1 and Settings → Money): a field-styled row showing the flag, code, symbol and name that opens a search field and the list below it, grouped under small region headings on the ground colour (Africa, Europe, Americas, Middle East and Asia, Oceania). Each row shows flag, code, name, country · symbol, and the selected one sits on indigo pale with an indigo light check. Search matches every country that uses a currency. The main currency is required; the second is optional ("None") and the main one is greyed out in its list. **Currency toggle** (Expenses and Reports): a segmented control of "₦ NGN", "$ USD" and so on, shown only when there is more than one; it switches the whole screen and never converts. **Home** has a glass card per currency (flag, code and name; its own total and payments), and tapping one opens Expenses in that currency. Budgets with two currencies get the same segmented control to pick the budget's currency.

### Bottom sheet
Add expense, Edit expense and Edit category open as a sheet drawn by the app (the same on iOS, Android and web), over the dimmed page (scrim: ink at 40%, black in dark mode). It opens just tall enough for the essentials and Save (never under 45% of the screen), with a handle, the title and a ✕ on top and Save pinned at the bottom. Drag the header up for full height or down to close; the handle is also a button. It goes full height while the keyboard is open. Surface fill, 28px top corners.

### Avatar
Initials (first + last name) on an indigo pale disc (#E6E9FF) in deep indigo, with a white 2px ring: 32px next to the Home greeting, 56px at the top of Settings beside the name and email. No photos. Hidden from screen readers, since the name is said beside it.

### Reports charts
**Day by day:** a bar per day (Muted Bar; the picked day in indigo light with a small deep gold mark above it), last month as a dashed Ink Mute line, on a light panel. Tap for the nearest day or use the arrows; the line below gives that day and the same day last month. **Budgets:** a horizontal bar per budgeted category with the % and "₦X left", or a clay bar with "₦X over" in words.

### Pace chart
On the gradient: this month as a 2.5px indigo pale line with a soft fill, last month dashed in white at 40–45%, and the gold today dot.

### Name and wordmark
The app is **TET**, short for **Tito Finance Expense Tracker**. TET is the name under the app icon. In the app, the wordmark shows "TET" in spaced SemiBold with a small gold dot (deep gold on light grounds) and the full name beneath it in Caption: at the top of the onboarding slides and in the Settings footer. Screen readers hear "TET, Tito Finance Expense Tracker".

### Onboarding
Three full-bleed gradient slides, each with a live illustration built from the app's own components with fixed sample numbers, never the user's data (hidden from screen readers): 1) an expense card slides in, its icon pops and the amount counts up, then a "Saved" toast; 2) a glass card whose pace line draws itself as the total counts up, with a pale gold % chip; 3) three budget rows whose bars grow, with % badges, and a glass donut of spending by category in brand colours (indigo pale, white, gold; never category colours). A hero headline bottom-left and supporting text. "01 / 03" and Skip at the top; a pill indicator whose active segment is gold and wider; one white pill. The setup after sign-up (currency, how hands-on, categories and up to four budgets) uses the light panels, a 3-segment indigo light progress bar, Skip on every step and one primary button.

### Inputs, rows, toast
Fields: surface fill, 1px Field Border, 2px indigo light on focus, clay on error with a polite live region. Rows: disc, title and subtitle, right-aligned tabular amount, 64px tall, hairline between. Toast: deep indigo (raised in dark), white text, indigo pale Undo, and a gold check on success.

## Do's and Don'ts

### Do:
- **Do** keep the gradient to the tab heroes and onboarding, and keep it still (only the onboarding glow drifts, away from text); keep text out of the hero's top-right corner, where the flare is.
- **Do** keep gold to dark or indigo surfaces, and use deep gold for the pop on light ones.
- **Do** give each task screen exactly one primary button.
- **Do** set every amount in tabular figures and right-align it.
- **Do** keep touch targets at 44pt (iOS) and 48dp (Android), text at AA and indicators at 3:1.

### Don't:
- **Don't** use gold as a large fill, on a light surface, or as the only sign of a state.
- **Don't** show overspending in red or by colour alone; use clay plus words.
- **Don't** put category colours into bars, charts or legends.
- **Don't** add heavy shadows: cards and panels get only the web's soft card shadow (`cardShadow`); stronger shadows stay on floating elements (dock, toast).
- **Don't** copy another app's design, artwork or card imagery; build shapes from our own components and SVG.

---

## Change note (redesign, 2026-11-24)

This version replaces the earlier navy-ivory-gold palette and the Manrope + Fraunces type with the palette and Outfit type above, and adds the floating finance dock, panels, frosted glass cards, Quick add, budget cards and onboarding. PRODUCT.md's brief is unchanged on purpose: its Brand Commitments still name Tito indigo, clay and gold, and the fonts of the old web tracker, as the client's original brief. The palette here supersedes them for the app's look; confirm with the client before updating the brief itself.

## Change note (web app palette, 2026-11-30)

Colours only: the app now uses the Tito web app's palette (indigo, indigo light, indigo pale, gold, clay, the warm cream base and the web's category colours), and light mode looks like the web app (white and cream hero, white cards and panels, ink text, indigo buttons), with a dark mode built from the brand on deep indigo. Layout, spacing, sizes, type, motion and components are unchanged; the hero, Quick add/Latest panels and the onboarding glass no longer force one palette, so they follow light or dark. This brings the app back in line with PRODUCT.md's Brand Commitments (Tito indigo, clay and gold).

## Change note (depth, 2026-12-01)

The onboarding keeps its three animated slides and layout but always uses the light (web app) palette, in both modes, on the soft white to indigo pale gradient. Light mode adds depth: the gradient hero with a warm glow, frosted glass cards, the web's soft card shadow and hairline edge on cards and panels, and gradient fills on budget bars and the + button. Dark mode keeps the indigo gradient hero and gains the same card shadow and gradient bars. Screens, order and spacing are unchanged.
