---
name: "PikaSite"
description: "A bright neutral agent entry with a charcoal composer and dark evidence cards, joined to light research and map surfaces."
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
  a-bg: "#f4f1eb"
  a-ink: "#292725"
  a-mute: "#625e57"
  a-faint: "#6d675e"
  a-card: "#252423"
  a-line: "#d6cfc3"
  a-gold: "#f2ce78"
  a-red: "#ff8a80"
  a-amber: "#f2c46d"
  a-green: "#8fd6a8"
  agent-placeholder: "#c9c4bb"
  agent-focus: "#807566"
  agent-send-hover: "#ffe4a4"
  agent-disabled: "#57524a"
  agent-bubble: "#e8e1d5"
  agent-panel: "#252423"
  agent-say: "#292725"
  survey-top: "#f4f1eb"
  survey-bottom: "#eeeae4"
  survey-dot: "rgb(126, 113, 89)"
  agent-composer-ink: "#f7f4ee"
  agent-panel-ink: "#f5f2eb"
  agent-panel-muted: "#bdb6aa"
  agent-panel-faint: "#b2aa9c"
  agent-panel-line: "#49453e"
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
  agent-display:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, \"Hiragino Mincho ProN\", \"Yu Mincho\", Georgia, serif"
    fontSize: "clamp(32px, 3vw, 43px)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-.025em"
  agent-body:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "15px"
    lineHeight: 1.7
  agent-label:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "14px"
  agent-metadata:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "12.5px"
  agent-card-title:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "18px"
    fontWeight: 600
  agent-score:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "34px"
    fontWeight: 600
  agent-brand:
    fontFamily: "-apple-system, BlinkMacSystemFont, \"Segoe UI\", \"Hiragino Kaku Gothic ProN\", \"Noto Sans JP\", sans-serif"
    fontSize: "20px"
    fontWeight: 650
    letterSpacing: "-.035em"
  agent-display-compact:
    fontFamily: "\"Iowan Old Style\", \"Palatino Linotype\", Palatino, \"Hiragino Mincho ProN\", \"Yu Mincho\", Georgia, serif"
    fontSize: "36px"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-.025em"
rounded:
  button: "4px"
  search-action: "6px"
  control: "8px"
  map-search: "10px"
  map-overlay: "12px"
  dialog: "16px"
  composer: "24px"
  circle: "50%"
  agent-composer: "22px"
  agent-card: "16px"
  agent-inquiry: "12px"
  agent-pill: "99px"
spacing:
  "6": "6px"
  "8": "8px"
  "12": "12px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
  "28": "28px"
  "32": "32px"
  "18": "18px"
  "22": "22px"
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
  agent-composer:
    textColor: "{colors.agent-composer-ink}"
    rounded: "{rounded.agent-composer}"
    padding: "20px 18px 16px 22px"
    height: "148px"
  agent-send:
    backgroundColor: "{colors.a-gold}"
    textColor: "{colors.a-ink}"
    rounded: "{rounded.circle}"
    height: "40px"
    width: "40px"
  agent-primary:
    backgroundColor: "{colors.a-gold}"
    textColor: "{colors.a-ink}"
    rounded: "{rounded.agent-pill}"
    padding: "10px 18px"
  agent-result:
    backgroundColor: "{colors.agent-panel}"
    textColor: "{colors.agent-panel-ink}"
    rounded: "{rounded.agent-card}"
    padding: "18px"
  agent-step:
    textColor: "{colors.agent-panel-ink}"
    typography: "{typography.agent-label}"
    padding: "6px 0"
  agent-inquiry:
    backgroundColor: "{colors.agent-panel}"
    textColor: "{colors.agent-panel-ink}"
    rounded: "{rounded.agent-inquiry}"
    padding: "14px 16px"
---

# Design System: PikaSite

## Overview

**Creative North Star: "Operate — a quiet survey field"**

PikaSite opens on a bright warm-neutral field with dark text, a single Pika, one sentence and a charcoal composer. The light ground separates the black ear tips clearly. Restrained abstract survey geometry occupies the lower background and leaves the action area quiet.

The merged system preserves the teammates’ established contexts. AgentHome pairs its light entry with dark run, candidate and inquiry cards and Yu’s evaluation choreography; online research and the parcel workspace retain their light surfaces, stable bilingual controls and Hyeongjun’s compact explanations, tooltips and result hierarchy. Desktop and narrow desktop panels are the supported target.

**Key Characteristics:**

- Bright neutral AgentHome, dark heading, charcoal composer and restrained gold.
- One centered action before submission; four-agent progress and evidence afterward.
- Light research and map surfaces remain intentional route-specific variants.
- Abstract survey geometry is decoration, never geographic evidence.

This merges the previous light-surface record with the finalized team source. Evidence inspected: `src/agent.css` including its final overrides, `src/components/AgentHome.tsx`, `src/components/SiteBackdrop.tsx`, `src/App.tsx`, `src/main.tsx`, `PRODUCT.md`, `factory/requests/004-team-integration.md`, and the AgentHome findings in `../artifacts/team-integration/detector.json`, and the merged Who/Why/Ask inquiry source. The latest neutral-light overrides are conflict-free in the inspected stylesheet. Earlier white-entry screenshots are obsolete evidence for the default route. This record does not claim live-provider verification or final user approval.

## Colors

### Primary

AgentHome uses the final root `a-*` values, not overridden historical declarations. **Neutral Field** (`a-bg`) forms the base and **Charcoal Text** (`a-ink`) carries headings and conversation. **Agent Gold** (`a-gold`) marks send, primary actions and active/completed graph states. Root muted/faint text uses `a-mute` and `a-faint`; verdicts retain `a-green`, `a-amber` and `a-red`. The charcoal composer uses `agent-composer-ink` for light text. Dark run, candidate and inquiry cards use separately recorded `agent-panel-ink`, `agent-panel-muted`, `agent-panel-faint` and `agent-panel-line` overrides: these must not overwrite the light entry’s root tokens.

### Neutral

The earlier `ink`, `muted`, `line`, `paper`, `soft`, `canvas`, `map-surface` and gold-family tokens remain normative for light online research and parcel controls. The supplied agent-yellow/agent-black/agent-eyes values remain the identity asset palette. Map and evidence colors remain semantic, not additional brand colors.

**The Route Context Rule.** Keep AgentHome’s charcoal composer and dark evidence cards scoped to that context; preserve the light research/map surfaces and shared Pika identity.

## Typography

Yu’s entry retains its serif stack: Iowan Old Style, Palatino, Japanese Mincho fallbacks and Georgia. The final headline is `clamp(32px, 3vw, 43px)`, weight 400, line-height 1.15, tracking −0.025em; at widths up to 1100px it uses 36px. This is an intentional inherited teammate choice. The old 30–46px declaration is overridden and is not a second scale.

The system UI stack continues for controls and evidence: 15px agent body at 1.7 line-height; 14px step labels, facts and primary buttons; 12.5px metadata; 18px candidate titles; and 34px tabular scores. The agent wordmark is 20px, weight 650. Light research retains 17px titles, 15px messages, 13px labels and 16px composer text. Preserve contextual button sizes rather than flattening the routes into one ramp.

**Yu shimmer exception:** the active step label alone uses a 1.6-second linear text shimmer. It communicates ongoing work and is explicitly retained with the teammate choreography. It is not a general permission for gradient text. Reduced motion restores solid readable text and removes animation.

**The Functional Motion Rule.** Preserve Yu’s active-step shimmer, graph flow, node pulse and completion choreography only where they explain progress; stop animation for reduced motion.

## Layout

The ordinary default route and `#agent` show AgentHome, including automated browsers. `?workspace=research` opens the retained conversation; `?workspace=map` and `#map` open the parcel workspace. AgentHome is a fixed full-window layer; the hidden map chrome is inert while it is active.

The desktop header has an 80px minimum height and 32px side padding, reduced to 24px at 1100px. The entry is centered in a maximum 720px column with 64px total viewport clearance, a 580px minimum height and 11vh lower padding (8vh on compact desktop). The hero has one Pika, one sentence and one composer. No suggestion row or tagline belongs to this first surface.

The entry composer is 148px high with a 96px textarea and a 40px send control. The run thread is at most 760px wide, with 18px vertical gaps and room for its fixed composer dock. Run content uses a flexible step column plus a 240px graph. The target review widths are 1440px, 1280px and 1000px desktop panels. Existing smaller-screen fallbacks are not a phone-product commitment.

The retained research entry has a 128px composer (52px textarea plus toolbar and padding), changing its textarea to 48px in conversation. Its location-driven map remains left of the conversation. Parcel search stays 62px with a 44px action in both languages. Preserve Hyeongjun’s compact map controls and result hierarchy.

## Elevation & Depth

AgentHome uses a white radial light over a warm-neutral vertical gradient. A masked perspective field of muted neutral dots occupies the lower area; it is drawn procedurally by `SiteBackdrop`, not a raster or real map. It pauses in hidden tabs, stops under reduced motion, and becomes quiet during a run. The first action remains the highest-contrast visual group.

The dark composer uses `inset 0 1px 0 #ffffff19, 0 18px 42px -20px #0009`; focus changes it to `inset 0 1px 0 #ffffff19, 0 20px 44px -20px #000b` and adds a 1px warm-gray outline with a 3px offset. The running group uses `0 16px 45px -24px #d4b55750`. Light research keeps its soft white-composer shadow; map controls keep their existing soft floating shadows.

**The Composer Focus Rule.** Show focus on the rounded AgentHome composer; suppress the textarea’s inner rectangle while retaining the outer focus indicator.

## Shapes

The AgentHome composer has 22px corners; run and candidate containers use 16px; draft inquiry rows use 12px; navigation uses 8px; primary actions use 99px capsules; send and graph nodes are circular. Preserve these distinct roles. Earlier agent composer radii of 18px and 20px are overridden by 22px, not additional canonical variants.

The light system remains intact: 24px research composer, 10px parcel search, 8px controls, 16px connection dialog, and asymmetric `16px 16px 4px 16px` user-message bubbles. Pika’s supplied flat mark and shaded CSS hero retain their established silhouette.

## Components

### Buttons

AgentHome send is a 40px gold circle with a charcoal arrow, a lighter hover and a one-pixel upward hover movement. Disabled send uses muted charcoal-gray with no opacity fade. Its primary result action is a gold capsule with 10px × 18px padding and a 42px minimum height. Other focusable controls retain the scoped visible gold outline. The light primary and secondary variants remain in their existing contexts.

### Inputs / Fields

AgentHome’s borderless composer uses 20px × 18px × 16px × 22px padding and an 18px internal gap. Focus belongs to the rounded outer shell; the textarea has no inner focus rectangle. Preserve the fixed entry geometry across languages. The light research composer remains white and distinct; the parcel search remains its own compact field.

### Navigation

AgentHome uses a small Pika and wordmark, with only language switching in the idle header. Muted 13px ghost controls have a 40px minimum height and a low-contrast hover fill. New search appears after a request starts; research and map actions belong with results or recovery. Light research and map headers keep their quiet controls. Retain Hyeongjun’s tooltips and concise labels instead of expanding explanatory chrome.

### Run, Graph and Results

The dark run container presents a step list and the four-agent SVG graph. Active edges flow over 0.6 seconds; nodes pulse over one second; spinners turn over 0.8 seconds; result groups rise over 0.5 seconds. These states reflect the bundled evaluation sequence. Candidate cards show a title, score and separated facts. Yu’s latest drafted-inquiry blocks retain a channel/status header and explicit Who, Why and Ask details. Their 14px body uses a 4.5em label column and a flexible content column, with 8px × 12px gaps and 14px × 16px padding. These useful details are not removed by the compact-entry rule. Preserve source-specific completion, unknown and failure states. No card or animation may imply a real call or reply.

### Pika and Survey Field

Reuse the existing yellow/black SVG and CSS hero. The field is abstract perspective geometry with a quiet center, not geographic evidence. The backdrop uses a 54 × 92 procedural dot field and an approximately 20fps paint cadence; it is dimmed outside the idle entry. No raster asset is introduced.

## Do's and Don'ts

### Do:

- Do preserve the teammate-owned agent flow and the existing light workspace controls.
- Do keep AgentHome’s composer at 148px, parcel search at 62px and the initial research composer at 128px across Japanese and English.
- Do use the bright neutral field and dark heading; keep the charcoal composer’s text light.
- Do keep the survey field abstract and visually subordinate to the centered action.
- Do retain unknown evidence states and label inquiries as drafts.

### Don't:

- Don’t add a yellow rectangular focus outline inside the AgentHome textarea.
- Don’t turn the active-step shimmer into decorative headline or body styling.
- Don’t recolor the light research and parcel workspaces to match AgentHome indiscriminately.
- Don’t present the survey field, sample evaluation or drafted inquiries as live geographic discovery or completed outreach.
- Don’t add phone-specific design commitments to this desktop scope.
