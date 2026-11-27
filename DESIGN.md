---
name: Micomar
description: A national-park guide map of fungi that never marks the exact spot.
colors:
  land: "#8ED462"
  water: "#F5F1E4"
  ink: "#2C2E2A"
  ink-soft: "#4A4D45"
  sun: "#F5E211"
  coral: "#FF705D"
  pond: "#4FA6E3"
  rule: "#D8D2BF"
  danger: "#B3261E"
typography:
  display:
    fontFamily: "Schibsted Grotesk, Roboto, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: "42px"
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Schibsted Grotesk, Roboto, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "30px"
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Schibsted Grotesk, Roboto, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: "24px"
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  body-s:
    fontFamily: "Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 500
    lineHeight: "20px"
  label-s:
    fontFamily: "Roboto, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  data:
    fontFamily: "Roboto Mono, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  field: "4px"
  chip: "8px"
  fab: "16px"
  capsule: "28px"
  full: "999px"
spacing:
  screen-margin: "24px"
  touch-min: "48px"
  row-min: "56px"
components:
  capsule-action:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    width: "364px"
    height: "56px"
  capsule-private:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    width: "364px"
    height: "56px"
  capsule-outline:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    width: "364px"
    height: "56px"
  capsule-forest:
    backgroundColor: "{colors.land}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.capsule}"
    width: "364px"
    height: "56px"
  count-capsule:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    width: "40px"
  count-capsule-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
  filter-chip:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    height: "32px"
  filter-chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
  fab-register:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.fab}"
  text-field:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.field}"
  nav-bar:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    typography: "{typography.label-s}"
    height: "80px"
  nav-indicator-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.full}"
    width: "64px"
    height: "32px"
  top-app-bar:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    height: "64px"
  list-row:
    backgroundColor: "{colors.water}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: "56px"
  snackbar:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    typography: "{typography.body-s}"
  zone-window:
    backgroundColor: "{colors.water}"
    rounded: "0px"
---

# Design System: Micomar

## Overview

**Creative North Star: "The Park Guide Map That Never Marks the Spot"**

Micomar reads like the printed guide map of a national park: flat color, no texture, no satellite imagery, no pins. Forest is a full-bleed band of land green with a hand-cut, many-lobed coastline; the cream ground is water and paper at once; everything is drawn and lettered in one warm near-black ink. Against that ground the published zone is always an exact square window cut into the forest, because the zero-knowledge proof speaks of a square. The exact point exists only as a coral dot, and only on the finder's phone or on the phone of the person the finder chose.

The system is built for outdoor daylight on Android: light only, high contrast, 48dp targets, Material 3 structure (top app bar, navigation bar, tabs, outlined fields, snackbar) dressed in the map's palette and ink strokes. Density is calm: one decision per screen, controls stacked at the bottom of the thumb's reach, display type that names the species or the screen in large tight grotesk.

The world rejects the category default named in its thesis: dark mode with a neon accent, rows of identical cards, and a satellite map with pins.

**Key Characteristics:**
- Flat land, water and ink; no textures, gradients or shadows doing structural work.
- The zone is an exact square with a 3px ink stroke; terrain is always an irregular blob; the two never swap.
- Color has a single job per hue: sun acts, coral is private, pond names water.
- Every control is either a Material 3 component with ink strokes or the Cápsula with its ink knob.
- Photo slots are reserved ink windows for the author's real photos, never stock or third-party images.

## Colors

A three-material map palette (land, water, ink) with two signal hues and one geographic label hue, each locked to a single job.

### Primary
- **Trail Sun** (sun): the action color. Primary Cápsula, extended FAB Registrar, count capsules on zones, pending tags, and the label that hangs off the published square ("Zona publicada", "Punto exacto"). Always carries ink text (10.3:1).

### Secondary
- **Private Coral** (coral): only the private exact point (the 16px dot and its halo) and the private-action Cápsula ("Compartir solo con ella"). Always a fill under ink text (5.05:1), never text itself.

### Tertiary
- **Forest Land** (land): forest and terrain fills, the full-bleed land band around zone squares, earned-badge ground, and the Bosque Cápsula. Ink on land holds 7.7:1.
- **Lagoon Pond** (pond): only lagoon and water labels on the map ("Laguna Conguillío"), with ink text.

### Neutral
- **Map Cream** (water): the ground of every screen, the inside of the published zone square, and the cream text on ink surfaces.
- **Field Ink** (ink): all text, strokes, icons, and the selected, verified and success states (ink fill with cream text). 12.1:1 on the ground.
- **Soft Ink** (ink-soft): secondary text such as captions and scientific-name lines. 7.6:1 on the ground.
- **Survey Rule** (rule): the spinner track only.
- **Erase Red** (danger): only the "Borrar datos" action.

### Named Rules
**The One Job Per Hue Rule.** Sun means act, coral means private, pond means water. A hue never borrows another's job; if a new element needs emphasis and is not an action, it uses ink.

**The Coral Stays Home Rule.** Coral appears only where the exact point legitimately exists: the finder's own phone or the approved recipient's. Public and validator views never show coral.

**The Ink Means Settled Rule.** Selected, verified and successful states are ink with cream text, never green. Land is terrain, not a success color.

## Typography

**Display Font:** Schibsted Grotesk (with Roboto fallback)
**Body Font:** Roboto (the Android system face)
**Label/Mono Font:** Roboto Medium for labels; Roboto Mono for data only

**Character:** A tight, bold grotesk letters the map's place names and the species at display scale; Roboto carries everything the hand has to read or tap, so controls feel native to Android.

### Hierarchy
- **Display** (Bold 700, 44px, 42px line, -0.04em): the species name and screen-hero statements. Screens scale this style up to 52–56px with 50–54px lines for the species name on a finding and the welcome statement; the tracking stays -0.04em.
- **Headline** (Bold 700, 28px, 30px line, -0.03em): top-level screen titles in the app bar ("Micomar", "Mis hallazgos", "Validar"), zone coordinates on the land band, decoded coordinates.
- **Title** (Bold 700, 20px, 24px line, -0.02em): section heads and bottom-sheet titles ("Zona 38,6°S 71,7°O", "¿Qué hongo es?").
- **Body** (Regular 400, 16px, 24px line): explanations and request messages.
- **Body S** (Regular 400, 14px, 20px line): supporting text, captions under controls, sheet descriptions.
- **Label** (Medium 500, 14px, 20px line): Cápsula text, chips, list-row primary lines, tabs.
- **Label S** (Medium 500, 12px, 16px line): navigation labels, tags, count capsules, badge names.
- **Data** (Roboto Mono 400, 13px, 18px line): account addresses and keys only.

### Named Rules
**The Italic Is Latin Rule.** Scientific names are set in Roboto Italic (e.g. *Cyttaria espinosae*) under the common name; italic is used for nothing else.

**The Mono Is Keys Rule.** Roboto Mono appears only for account addresses and keys. Coordinates are set in the grotesk, not mono.

## Layout

Frames are Android phone screens at 412×915dp with a 28dp status bar at the top and an 80dp navigation bar plus 24dp gesture inset at the bottom on top-level destinations. Content holds a 24dp side margin; full-width controls are 364dp (412 minus two margins). The map and the land bands are the only elements that break the margin, running full bleed with their coastline leaving the frame on both sides.

Screens are single-column and stack top to bottom: app bar, display name or title, the land band with the zone square, explanation, then the decision Cápsulas anchored low for one-handed reach. Lists use rows of at least 56dp; every tap target is at least 48dp. On the map the 0.1° cell grid shows as faint dashed lines across land and water, and zone squares sit on that grid.

## Elevation & Depth

The system is flat. Depth comes from ink strokes and from land cut against water, not from shadows or tonal layers. Surfaces that would float in stock Material separate with a 2px ink stroke instead: the navigation bar's top edge, the bottom sheet's outline, the FAB's border. The one halo in the system is the coral point's 36px halo at 32% opacity, which marks the point rather than lifting it.

### Named Rules
**The Stroke Not Shadow Rule.** When a surface needs to separate from the map, give it an ink stroke (2px for containers and controls, 3px for the zone square, 1.5px for count capsules), not a drop shadow.

## Shapes

Two geometries carry meaning and never trade places. Exact geometry is public truth: the published zone is a perfect square with square corners and a 3px ink stroke. Irregular geometry is nature and the private: the land coastline is hand-cut from many quadratic-curve lobes generated from a seed, lagoons are soft blobs, photo slots are lobed ink windows, and species badges sit on irregular blobs. The exact point is a circle.

Controls follow a short radius ladder: outlined fields at 4px, filter chips at 8px, the extended FAB at 16px, the Cápsula at 28px (half its 56px height), and full rounding for count capsules, tags and the navigation indicator. Dividers between list rows are straight 1px ink rules.

## Components

### Buttons
The Cápsula is the system's control: a 364×56dp capsule with label text at the leading edge and a 40px ink knob ("perilla") at the trailing edge carrying an arrow tinted to the capsule's own fill (sun arrow on Acción, coral on Privado, cream on Contorno).
- **Shape:** full capsule (28px radius).
- **Acción:** sun fill, ink label. The default forward action ("Empezar", "Continuar", "Sí, es morchella").
- **Privado:** coral fill, ink label. Only for the action that releases the exact point.
- **Contorno:** cream fill with a 2px ink stroke. Secondary and declining actions ("Rechazar", "No, es otra especie", "Abrir en una app de mapas").
- **Bosque:** land fill, ink label.
- **Text link:** underlined Label in ink for tertiary paths ("Ya tengo una wallet", "Ver todas las especies").
- **Pressed / Focus:** not yet specified in the design.

### FAB Registrar
Extended Material FAB in sun with a 2px ink stroke and 16px radius, plus icon and "Registrar" label. Sits above the navigation bar on the map.

### Chips
- **Filter chip:** Material 3, 32dp high, 8px corners, 1px ink stroke on cream, Label text. Selected is ink fill with cream text and a leading check, so selection never depends on color.
- **Count capsule:** sun with a 1.5px ink stroke, minimum width 40dp, Label text, hung off the top-right corner of a zone square. The selected zone's count inverts to ink with cream text.
- **Tags:** full-round capsules in Label S for status ("Verificado 2 de 2" in ink, "N.º 42" in cream outline, pending in sun).

### Cards / Containers
There are no card shells. Information sits directly on the cream ground or on the land band. The Material bottom sheet on the map has an ink stroke and rounded top corners and holds text about the selected zone, never the zone square itself. Verified confirmations use an ink block with cream text and a check.

### Inputs / Fields
- **Style:** Material outlined text field, 2px ink stroke, 4px radius, floating label, cream fill.
- **Single select:** radio rows of at least 56dp, separated by 1px ink rules, common name in Label with the scientific name in italic below.
- **Focus / Error:** not yet specified in the design.

### Navigation
- **Top app bar:** 64dp, cream, Material arrow_back or close for sub-screens, 48dp icon buttons, title in Headline (top level) or Title (sub-screens).
- **Navigation bar:** Material 3, three destinations (Mapa, Mis hallazgos, Validar), 80dp plus 24dp gesture inset, 2px ink top stroke. The active destination gets a 64×32 ink indicator with a cream icon; labels in Label S.
- **Tabs:** Material primary tabs with a 3dp ink indicator (Registros, Colección, Solicitudes).
- **Snackbar:** ink with cream text and a sun action.

### Zone Window (signature)
The published zone is an exact cream square with a 3px ink stroke, cut into a full-bleed land band whose coastline is hand-cut and many-lobed. A sun label hangs off its top-right corner. On the finder's or approved recipient's phone the exact point appears inside it: a 16px coral dot with an ink ring and a 36px coral halo at 32%. A legend pairs the shapes (coral dot "Tu punto, solo aquí", square "Zona pública") so the distinction reads by form as well as color.

### Photo Slot
An ink window shaped as an irregular lobe, labelled "Espacio para tu foto" with a camera icon, reserved for the author's real photos.

### Species Badge
Each of the 12 species has its own ink line pictogram on an irregular blob. Earned: land fill with a solid ink stroke. Locked: cream fill with a dashed ink stroke at 45% opacity. Name in Label S below.

## Do's and Don'ts

### Do:
- **Do** draw every published zone as an exact square with square corners and a 3px ink stroke, cut into land.
- **Do** keep coral to the exact point and the single private-release Cápsula, always under ink text.
- **Do** mark selection with ink fill plus a check, and pair the zone square and the coral dot in a legend, so nothing depends on color alone.
- **Do** keep every target at least 48dp and list rows at least 56dp.
- **Do** separate surfaces with ink strokes (2px controls and containers, 3px zone square).
- **Do** use the Cápsula with its ink knob for primary and secondary decisions, stacked low in the screen.
- **Do** mark example data (counts, N.º, accounts, reasons, dates, catalog) in page annotations and keep photo slots as reserved ink windows until the author's photos arrive.

### Don't:
- **Don't** put the zone square inside a rounded card or any soft container shell.
- **Don't** draw a zone as a blob or terrain as a square; exact geometry is public, irregular geometry is nature.
- **Don't** use coral for text, for errors, or on any public or validator view.
- **Don't** make filter chips full pills; they are 8px-cornered Material chips.
- **Don't** add a dark theme or night palette; the app is light only for outdoor daylight.
- **Don't** use drop shadows, textures or gradients for depth.
- **Don't** use satellite imagery, pins, or third-party and stock photos.
- **Don't** use land green as a success color; settled states are ink.
