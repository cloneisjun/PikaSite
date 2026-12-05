# Integrate the team's agents and improve the first-screen background

## Decisions
- The user prioritizes teammates' behavior and intent over conflicting earlier Minchan UI choices, especially Asano Yu and Hyeongjun Jang.
- Include main through 89ebce1 (Yu PR #2/#6/#12/#14, Hyeongjun API PR #4 and team README/factory documentation through PR #11), Hyeongjun's declutter contribution (PR #3, 2327ef2), and Daisuke134's ocean-mode PR #13 (merged as 559decd). The user explicitly authorized merging all integrated work to main after validation.
- Yu's bundled-data request parser, evaluation engine, animated four-agent graph, candidate results, draft inquiries and map handoff are the default experience. They must not be hidden behind an API-key requirement.
- Keep Minchan's Pika identity, one-sentence first screen, minimal composer, stable JA/EN sizes and accessible online research route. Keep Hyeongjun's tooltips, result hierarchy, compact controls and bilingual docs.
- Use a bright neutral background, dark heading and charcoal composer, per the latest user correction; retain the team’s animated survey-field geometry and workflow. It is decorative geometry, not real geographic evidence. Desktop and narrow desktop panels are the target.

- Latest visual corrections: use a bright neutral background for black-ear contrast; remove the green cast and remove the inner yellow textarea rectangle; keep the rounded composer focus indicator.
- The user selected language switching as the only first-screen upper-right action. Keep web research under the screening result and map access through results or error recovery, rather than restoring header shortcuts.

## Acceptance
- The ordinary default route and #agent show Yu's screen, including in automated browsers. #map and ?workspace=map open the parcel workspace; ?workspace=research retains the OpenAI conversation and citation flow.
- A 5 MW Hokkaido prompt runs the actual bundled engine, animates the graph, finishes all four nodes and opens the same parcel with its target capacity. A container request must keep the requested facility type.
- Inquiries are drafted only. No simulated call scheduling or awaiting-reply state is presented as actual outreach.
- Map layers, camera/orbit, layout editing, facility types, evidence, saved candidates, reports, inquiry packets and recorded replies remain accessible. In layout editing, the summary stays in the bottom dock so it cannot cover building drag targets on narrow desktop views.
- Cancellation and failed collection stop cleanly; unseen map controls are not active behind the agent screen.
- Verify first-screen/composer geometry in English and Japanese at desktop and 1000px panel sizes; inspect normal motion and reduced-motion behavior.
- Lint, unit tests, local server tests, build and the agent/conversation/map/inquiry/ocean/round6/round7 browser suites pass. Transport fixtures are labeled; no actual institution outreach is performed.
- Verify the new call-answer map updates and Daisuke's ocean sample, depth/pressure figures, 3D seabed controls and saved-site recovery. Preserve unknown marine constraints.
- Render the local result at the existing review URL, preserve review evidence, push feature-minchan and merge PR #1 to main after validation as requested.

## Design direction
Operate mode. A small Pika, one useful sentence and one composer form the entry. Yu's motion makes the evaluation legible after submission. A subdued perspective field gives the background depth while keeping the center quiet. Preserve the graph's flow, pulse and step choreography and pause decorative motion for reduced-motion users or hidden tabs.

## Limits
One bundled illustrative parcel per requested region is not an actual available-land search. Geographic and regulatory gaps stay unknown. Live OpenAI research and the voice provider need configured credentials; automated transport coverage is not evidence of live-provider operation. The background and first-screen UI are not a public deployment.
