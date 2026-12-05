# PikaSite

<!-- impeccable:product-schema 1 -->

## Platform
web

## Product Purpose
Help people screening data-center sites collect requirements, examine map evidence and identify questions that still need an authoritative answer.

## Operating Context
The user explicitly targets desktop and the Clone Browser panel; phone usage is out of scope.

The default hackathon workflow follows Asano Yu’s agent-first implementation: a request with capacity and Japanese region runs the bundled evaluation, shows four animated agents, lists the sample parcel and drafted inquiries, and hands the same parcel and assumptions to the map. The user explicitly prioritizes team intent over conflicting earlier Minchan choices. Hyeongjun’s compact explanations, tooltips, result hierarchy and bilingual documentation are retained.

An optional online-research route retains the country → location → budget → IT power → operating date conversation and map/citations flow. Preserve parcel screening, saved candidates, comparison, reports and inquiry workflows. The first screen remains a single heading and composer without suggestion buttons or a tagline.

## Capabilities and Constraints
- Bundled sample screening requires no provider key. It is a deterministic engine workflow, not live LLM research.
- OpenAI supplies actual conversation and cited online research through a local server; an API key is required and is never stored in the browser or source tree.
- Bundled detailed geographic and regulatory evidence covers Japanese sample regions. A worldwide overview is not parcel-level evidence.
- The user permits the phone demo only to team members' phones. Do not call real institutions. This UI work does not authorize sending email or making calls.
- All work goes to feature-minchan. Merge to main follows human and team review.
- UI quality is a target, not a claim of production hosting, security certification or verified feasibility.

## Brand Commitments
PikaSite; minimal Gigi-inspired conversational hierarchy; a yellow/black, round, Pikachu-like agent mark with Grok Bot-like simplicity. Avoid excessive cards, always-open panels and explanatory copy.

## Evidence on Hand
Existing source data, municipal inquiry evidence and tests are in this repository. Live OpenAI verification awaits the user's key. Never label test fixtures as actual searches or calls.

## Product Principles
- Ask one useful question at a time.
- Reveal the map and detail when they help the current task.
- Preserve unknowns and link sources.
- Keep controls stable across Japanese and English.
