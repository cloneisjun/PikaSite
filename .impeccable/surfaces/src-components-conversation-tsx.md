---
version: 1
slug: "src-components-conversation-tsx"
primary_target: "src/components/Conversation.tsx"
related_targets: ["src/conversation.css","src/components/ResearchMap.tsx"]
---

# Optional online research conversation

## Route scope
This retained light surface is served at `?workspace=research`. It is not the default route after the team integration; see `src-components-agenthome-tsx.md` and `factory/requests/004-team-integration.md`. Preserve its map and citations flow.

## User decisions
- Merge latest main into feature-minchan, preserving unfinished files and the existing workspace.
- Start with a minimal composer. Show a left map once location is selected, then collect budget, power and operating date one question at a time.
- Add a yellow/black Pikachu-like agent logo next to PikaSite.
- Search height must not change when switching languages.
- Entry refinement: one sentence above the composer; no country suggestions, tagline, extra map link or decorative composer label.
- Desktop and the Clone Browser panel are the target; phone usage is out of scope.
- Real OpenAI conversation and public web research, with citations. API key is provided by the user through a private local form, never chat/source code. No institution outreach during this work.

## Acceptance
- The online-research route contains the composer, small Pika brand and language/connection controls; no persistent map or result panels.
- Country/location replies and research results come from the server. Missing key and failed requests do not create fake replies; drafts survive.
- A location from the conversation opens a real MapLibre view; retain a usable arrangement in a narrow desktop panel.
- Research topics show separate progress, source links and explicit unresolved states. Retrying failed topics preserves successful results.
- Existing parcel screening, saved candidates, comparison, inquiries and reports remain at `/?workspace=map`.
- Search stays 62px and its button 44px in Japanese and English.
- Build, unit tests, server tests, map-first, conversation and inquiry browser suites pass. AI/voice transport fixtures are explicitly labeled and are not proof of live calls.
- Open the resulting local app in Clone Browser; push feature-minchan only, no main merge.

## Direction contract
THESIS: One useful question at a time, with a map revealed when location makes it useful.
OWN-WORLD: PikaSite charcoal, gold and quiet warm-white surfaces; system UI type, restrained dividers, a compact yellow/black agent.
STORY: Enter country, refine location and requirements, inspect public evidence, continue to parcel-level screening.
FIRST VIEWPORT: A small wordmark in the top-left, connection/language controls at right, one small centered agent, one sentence and a refined composer on a quiet neutral background; primary send action in the composer's lower-right.
FORM: Task-focused conversation. seed: none (pinned), “컴포저로 시작하고 위치 선택 후 지도 표시”; “Gigi 급의 퀄리티” and Grok Bot-like yellow/black agent. The signature transition reveals the map beside the conversation without fabricating a parcel.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Limits
Live OpenAI testing requires the user's key. The local server is loopback-only, not a public deployment. Map detail is limited to the bundled Japanese coverage; worldwide data is an approximate overview.
