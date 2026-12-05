---
name: "PikaSite"
description: "Warm charcoal and gold for a quiet desktop site-research conversation."
colors:
  gold: "#ffd66a"
  gold-hover: "#f5c350"
  gold-edge: "#a37018"
  accent-ink: "#76500e"
  accent-dark: "#553907"
  accent-soft: "#fff3cf"
  ink: "#28251f"
  muted: "#60594d"
  line: "#e8e1d3"
  paper: "#fff"
  soft: "#faf7ef"
  header: "#211f1b"
  canvas: "#f3f3ef"
  map-surface: "#fbfaf7"
  quiet-fill: "#eeece5"
  agent-yellow: "#FFD35A"
  agent-black: "#29251F"
  agent-eyes: "#FFF9E7"
typography:
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  support:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.6
  field:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  button:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "11px"
    fontWeight: 550
    lineHeight: 1.4
  wordmark:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "21px"
    fontWeight: 650
    letterSpacing: "-.6px"
rounded:
  button: "4px"
  search-action: "6px"
  control: "8px"
  map-search: "10px"
  map-overlay: "12px"
  dialog: "16px"
  composer: "24px"
  circle: "50%"
spacing:
  "6": "6px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
  "32": "32px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.header}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  button-primary-hover:
    backgroundColor: "{colors.gold-hover}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.button}"
    padding: "12px 14px"
  button-secondary-hover:
    backgroundColor: "{colors.soft}"
  composer:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.composer}"
    padding: "18px 18px 14px"
  composer-send:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    height: "40px"
    width: "40px"
    padding: "0"
  quiet-control:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  quiet-control-hover:
    backgroundColor: "{colors.quiet-fill}"
    textColor: "{colors.ink}"
  connection-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px"
    height: "48px"
  map-search:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.map-search}"
    height: "62px"
    padding: "8px 8px 8px 18px"
  map-search-action:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.header}"
    rounded: "{rounded.search-action}"
    height: "44px"
    padding: "12px 20px"
  research-row:
    textColor: "{colors.ink}"
    padding: "12px 0"
  map-overlay:
    backgroundColor: "{colors.map-surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.map-overlay}"
    padding: "14px 18px"
  pika-avatar:
    width: "36px"
    height: "36px"
  pika-hero:
    width: "106px"
    height: "120px"
---

# Design System: PikaSite

## Overview

**Creative North Star: "One useful question at a time"**

PikaSite gives a desktop research conversation a quiet neutral ground. Charcoal text and send controls, selective gold actions, restrained dividers and a compact yellow-and-black agent carry the identity. The agent provides the expressive detail; the surrounding interface stays sparse and legible.

Density follows the task. Controls use short labels, information opens when requested, and conversation and map evidence share the same light chrome. Japanese and English use the same control geometry. The supported design scope for this pass is desktop; existing narrow-screen fallback code is not a phone-product commitment.

**Key Characteristics:**

- A neutral entry ground, white composer, charcoal text and selective gold emphasis.
- A round yellow-and-black agent, drawn as a flat mark and a softly shaded hero.
- Quiet controls, thin dividers and selective map overlays.
- Stable Japanese and English control dimensions on desktop.

This record describes the source at this documentation pass: `src/conversation.css`, the root tokens and shared controls in `src/styles.css`, `src/components/PikaAvatar.tsx`, `public/pika.svg`, and `src/components/Conversation.tsx`. The simplified entry was visually checked in `test-results/conversation-entry-1440-1440x900.png` (English, 1440 × 844), `.impeccable/review/desktop.png` (Japanese, 1440 × 900) and `.impeccable/review/user-1000.png` (Japanese, 1000 × 800). The earlier `test-results/conversation-map-fixture-1440x900.png` was also inspected for its left-map/right-conversation arrangement; the updated source controls the final composer and map-control treatments. The map conversation and connected English capture use fixtures; these images do not verify live AI, live research or calls. Final personal review remains pending. This is an extracted implementation record, not a claim of production readiness.

## Colors

The palette is warm and low in saturation around a concentrated gold accent. Frontmatter owns exact primitive values; token names below describe their use.

### Primary

- **Action Gold** (`gold`, `gold-hover`): shared primary buttons, active map controls and the location pin. The composer send action uses Charcoal Ink with Paper text.
- **Gold Edge** (`gold-edge`): primary-action borders and visible keyboard focus.
- **Amber Ink** (`accent-ink`, `accent-dark`): links, caret color and selected text treatments. Gold itself is not the default text color.
- **Pale Gold** (`accent-soft`): selected and focused workspace accents.
- **Agent Yellow, Agent Black and Warm Eyes** (`agent-yellow`, `agent-black`, `agent-eyes`): the flat SVG identity. Keep these asset colors distinct from the shared action palette.

### Neutral

- **Charcoal Ink** (`ink`) and **Muted Umber** (`muted`): primary and secondary content.
- **Neutral Ground** (`canvas`): the entry shell and its transparent header.
- **Warm Map Surface** (`map-surface`): the conversation pane beside the map, shared parcel-workspace header and map overlays.
- **Paper** (`paper`): composer, fields and secondary actions.
- **Soft Paper** (`soft`): secondary-action hover and existing workspace surfaces.
- **Quiet Fill** (`quiet-fill`): user messages and quiet-control hover.
- **Warm Divider** (`line`): section and panel separation.
- **Deep Charcoal** (`header`): inherited token name, currently used for primary-action text; the final shared header is light.

Connected and researched indicators use the source’s restrained green; errors use a warm red surface. Power, planning and risk icons have separate muted category tints. These semantic treatments do not create additional brand palettes.

### Named Rules

**The Gold Action Rule.** Use gold for shared primary actions, active map controls and location emphasis; use charcoal for the composer send action and darker accent ink for text links and caret color.

**The Agent Material Rule.** Keep the agent’s yellow-and-black silhouette. Its soft gradients and inset shading belong to the character, rather than to every interface surface.

## Typography

The body and controls inherit the system UI stack recorded in the frontmatter, including Japanese fallbacks. No downloaded display font is present in the inspected implementation. Use the system stack for interface text; do not infer a separate brand display family from it.

### Hierarchy

- **Title:** the compact conversation heading (17px, weight 600, line-height 1.4).
- **Body:** messages (15px, weight 400, line-height 1.75); content wraps long words and preserves authored line breaks.
- **Label:** quiet navigation (13px, weight 400, 20px line-height).
- **Support:** subtitles and supporting details (12px, weight 400, line-height 1.6).
- **Field:** composer text (16px, weight 400, 24px line-height).
- **Button:** existing shared action base (11px, weight 550, line-height 1.4). The connection dialog overrides this to 14px with a 44px minimum height; map search uses 14px, weight 600, with a fixed 44px height. Preserve those contextual overrides.
- **Wordmark:** PikaSite in the conversation header (21px, weight 650, letter-spacing −0.6px).

The welcome heading currently uses the same UI stack with `clamp(25px, 2.25vw, 32px)`, weight 500, line-height 1.25 and letter-spacing −0.03em. This is an observed first-surface exception, not a normative display token. Legacy eyebrow and report-kicker selectors also remain outside this reusable hierarchy.

### Named Rules

**The Stable Control Rule.** Changing Japanese and English changes labels, not the map search’s 62px height or its 44px action height. Preserve the composer’s fixed textarea and toolbar geometry within each conversation state.

## Layout

Desktop is the confirmed scope. The conversation shell occupies the viewport height with a 540px minimum. Its header is 72px tall with 32px horizontal padding. Before the map is revealed, the centered conversation pane has a maximum width of 720px, including 24px padding on each side. The entry presents one sentence and the composer beneath the small hero agent. Its initial lower padding is 100px, keeping the group above the viewport midpoint. The first surface and its reveal sequence are defined in `.impeccable/surfaces/src-components-conversation-tsx.md`; they are not a required composition for every future screen.

When location and map focus are available, the map takes the flexible left side and the conversation becomes a fixed right pane separated by a divider. The pane is 440px wide by default, 480px from a 1400px viewport, and 400px at or below 1000px. At 1400px and above, its horizontal padding is 32px. Conversation history scrolls within its pane while the composer remains below it.

Spacing is an observed set rather than a strict mathematical scale. Six- and eight-pixel gaps connect related controls; 12–16px values shape components; 24–32px values separate or inset larger groups. Messages have a 28px bottom gap. The composer’s initial textarea is 52px tall, changing to 48px after the conversation starts; its toolbar stays 40px tall with a 4px top gap. This intentional state change is distinct from a language change.

The parcel workspace retains its centered search field (maximum width 580px), fixed search height (62px), and fixed action height (44px). A map-container query at 960px moves the search to another row to keep map controls apart. The existing short-desktop rule at a 740px maximum height reduces the welcome hero’s scale and spacing. Narrow-screen fallback rules also remain in source, but phone layout and validation are outside this desktop record.

## Elevation & Depth

Message and research surfaces are mostly flat, separated by tone and thin borders. A soft, diffuse shadow lifts the borderless white composer from the neutral entry ground. Other soft shadows distinguish floating controls from a detailed map. The hero agent alone has shaped light and inset shading; the small SVG mark stays flat. There are no hard offset shadows in the documented components.

### Shadow Vocabulary

- **Composer:** `0 10px 28px -16px #28251f38`, deepening on focus to `0 12px 28px -16px #28251f40`.
- **Map overlay:** `0 4px 18px #28251f15` for the location label and parcel-workspace link.
- **Map control:** `0 3px 12px #28251f15` for floating map controls.
- **Map search:** `0 5px 22px #173b3620` for the parcel search field.
- **Agent body:** `inset -5px -7px 12px #a76f272b, 0 14px 18px -10px #4c3c2345` for the hero only.
- **Dialog:** the inherited shared dialog uses `0 20px 80px #102e3540` with a dimmed, 2px-blurred backdrop. This is an overlay treatment, not a default panel treatment.

### Named Rules

**The Selective Lift Rule.** Keep message and research surfaces flat. Use soft shadows to lift the white composer, separate controls from the map and model the agent.

## Shapes

Ordinary controls use modest rounding; the main composer and agent carry the softer silhouettes. Shared buttons use 4px corners; map-search actions use 6px; quiet controls and small fields use 8px; map search uses 10px; map labels use 12px; the connection dialog uses 16px; and the desktop composer uses 24px. Send controls and category icons are circles.

The user-message bubble uses an asymmetric `16px 16px 4px 16px` radius. Assistant messages have no enclosing bubble. Borders are generally one pixel. The agent keeps its two ears, round body, dark face and paired light eyes; its hero proportions and gradients are a character-specific construction.

## Components

### Buttons

Gold actions are compact and direct. The shared primary and secondary variants use 12px × 14px padding, 4px rounding and a 40px minimum height. Primary uses Gold with Deep Charcoal text and a Gold Edge border; secondary uses Paper with Charcoal Ink and a Warm Divider border. Hover shifts to `gold-hover` or `soft` over 150ms. Disabled shared actions use 0.48 opacity. Keyboard focus retains the shared 3px Gold Edge outline with a 3px offset.

The circular composer send control is 40px square, filled with Charcoal Ink and a white arrow; hover lightens its charcoal. It becomes a square stop glyph during work. An empty draft uses an opaque quiet gray disabled treatment rather than the shared opacity rule. Its arrow is the existing SVG rotated upward.

### Cards / Containers

Keep the conversation surface continuous. The site brief uses horizontal dividers and disclosure; research topics use divider-separated rows rather than detached cards. Topic summaries have a 72px minimum height and a 36px circular category icon. A subdued status and optional check indicate the research state, while expansion reveals the answer and source links.

The floating map location label uses a warm surface, 12px corners, 14px × 18px padding and the map-overlay shadow. It identifies an approximate location, not a parcel boundary. The conversation’s connection dialog is 440px wide with 16px corners and 24px content padding.

### Inputs / Fields

The white composer is borderless, with a 24px radius, 18px × 18px × 14px padding and a diffuse shadow. Focus adds a muted 2px outline with a 3px offset and slightly deepens the shadow. The textarea keeps a fixed height, allows internal scrolling and disables manual resize. Its toolbar contains only the right-aligned send/stop control. An initial pending message appears above the composer with `role="status"`; the current busy state also disables the textarea.

The parcel search field keeps its 62px height and 44px input/action geometry. The connection key field is a conventional 48px-high white input with 8px corners and 12px padding. Error copy appears in a warm red block above the composer or inside the dialog; its text wraps.

### Navigation

The transparent entry header, and warm light parcel-workspace header, pair the small agent and wordmark at left with quiet workspace, connection and language controls at right. Navigation controls use a 44px minimum height, 8px corners and muted text; hover adds Quiet Fill and Charcoal Ink. Connection status combines a dot and a text label. The conversation language control reserves at least 62px, preventing short-label jitter. Source SVG icons remain small and subordinate to text.

### Pika Agent

The small agent is the supplied inline-compatible SVG, displayed at 36px in the header and 28px beside assistant messages. The hero is constructed with CSS at 106px × 120px and displayed at 0.82 scale with −10px block margins: two tipped ears, a shaded round yellow body and a dark inset face with two light eyes. Busy hero eyes blink over 1.6 seconds; the separate thinking dots animate over one second with staggered delays. Both stop under `prefers-reduced-motion: reduce`. These two renderings are established identity assets; do not replace them with generic icon-font characters.

## Do's and Don'ts

### Do:

- Do reuse the shared ink, gold, paper and divider tokens before introducing another interface color.
- Do preserve the yellow-and-black agent silhouette and its two established renderings.
- Do retain visible keyboard focus and the reduced-motion treatment for blinking states.
- Do keep Japanese and English search and composer geometry stable within the same state.
- Do distinguish user messages with a quiet fill and keep assistant messages on the conversation surface.
- Do use the desktop surface brief for the composer-to-map transition and detailed placement.

### Don't:

- Don’t spread the agent’s decorative gradients or shadows across ordinary panels.
- Don’t turn every information group into a separate card or an always-open panel.
- Don’t introduce glyph or emoji substitutes for the existing SVG icon system.
- Don’t treat the map’s geographic colors as new brand accent colors.
- Don’t promote inherited eyebrow styles or the welcome system-font display treatment into new reusable display rules.
