# PikaSite Software Factory

We built PikaSite for the **Data Center Supply Chain** challenge at c0mpiled. Our Software Factory uses a written spec, AI-assisted implementation, agent reviews, and regression tests to turn findings into tested fixes. [c0mpiled challenge](https://luma.com/tptokyo2026_c0mpiled15)

## From an AI call to updated site evidence

![PikaSite flags missing facts, receives a live transcript from the AI voice service, and extracts replies with question IDs and comparison tags. After the call ends, the candidate moves from Asked to Answered and the report can show the recorded reply. The Software Factory replays call results to verify the update.](../diagrams/pikasite-software-factory.png)

During the call, the voice service sends transcript updates to the inquiry panel. Once the call ends, PikaSite validates the response, matches each answer to a question, and saves it to the candidate. The inquiry panel flags unanswered questions. The report reads the same record and shows the answer alongside the public-data estimate. [Voice transport](../voice/README.md), [Call result and record](../src/engine/voiceCalls.ts), [Report](../src/components/Report.tsx)

![PikaSite shows the saved call reply under Differs from prediction.](screens/software-factory-call-result.png)

*Captured from PikaSite after saving a controlled call response.*

The browser test exercises this handoff and checks that the answer survives a reload. PikaSite currently uses LiveKit browser audio. Outbound dialing to public offices is planned. [Browser regression](../tests/inquiry-workflow.spec.ts)

## How it works

| Stage | What we used to build PikaSite |
| --- | --- |
| **Specification and design** | A shared spec defines the candidate screening workflow, data sources, architecture, and ten acceptance criteria. Reviewers use those criteria to assess the running app. [Specification](SPEC.md) |
| **AI-assisted implementation** | Coding agents implement features and work from fix briefs. The repository records agent-assisted changes to the prompt screen and inquiry workflow. [Prompt screen change](https://github.com/cloneisjun/PikaSite/commit/38e97d69bd9d8052b583a1338d6336a34f54036d), [Inquiry workflow change](https://github.com/cloneisjun/PikaSite/commit/4932f77bd050e5aeb72877ce5bf9ff346d4bdf7a) |
| **AI review** | A Copilot CLI runner starts ten reviewer roles, including data-center engineering, data quality, security, and UX. It collects structured findings by severity. Five archived rounds contain 50 reviews. [Review runner](../reviews/run-review.sh), [Archived reviews](../reviews) |
| **Testing and QA** | Repair briefs carry findings into the next implementation pass. Vitest checks the evaluation rules. Playwright checks workflows such as the prompt-to-map handoff and whether inquiry replies survive a reload. [Repair brief](../reviews/fix-prompt-6.txt), [Unit tests](../src/engine/engine.test.ts), [Browser tests](../tests/inquiry-workflow.spec.ts) |
| **Deployment** | A maintainer triggers a GitHub Actions workflow that builds the app and publishes it to GitHub Pages. [Pages workflow](../.github/workflows/deploy-pages.yml) |

A Round 5 reviewer also found a false zoning rejection on a fully mapped parcel with only 2.5% residential overlap. A fix brief led to a narrower rejection rule and regression tests for both sides of the threshold. [Review finding](../reviews/round5/04-dc-domain-expert.json), [Fix brief](../reviews/fix-prompt-6.txt), [Regression tests](../src/engine/engine.test.ts)

PikaSite helps developers see what still needs confirmation and prepares questions for the utility or local authority. [Try PikaSite](https://cloneisjun.github.io/PikaSite/)

[Mermaid source](../diagrams/pikasite-software-factory.mmd) · [Editable Excalidraw](../diagrams/pikasite-software-factory.excalidraw) · [SVG](../diagrams/pikasite-software-factory.svg)
