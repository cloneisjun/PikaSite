# Integrate the team's agents and improve the first-screen background

## Decisions
- The user prioritizes teammates' behavior and intent over conflicting earlier Minchan UI choices, especially Asano Yu and Hyeongjun Jang.
- Include latest main (38e97d6, Yu PR #2) and Hyeongjun's declutter contribution (PR #3, 2327ef2) in feature-minchan. Do not merge either this branch or PR #3 into main on the user's behalf.
- Yu's bundled-data request parser, evaluation engine, animated four-agent graph, candidate results, draft inquiries and map handoff are the default experience. They must not be hidden behind an API-key requirement.
- Keep Minchan's Pika identity, one-sentence first screen, minimal composer, stable JA/EN sizes and accessible online research route. Keep Hyeongjun's tooltips, result hierarchy, compact controls and bilingual docs.
- Use the team's dark agent surface with a restrained animated survey-field background. It is decorative geometry, not real geographic evidence. Desktop and narrow desktop panels are the target.

## Acceptance
- The ordinary default route and #agent show Yu's screen, including in automated browsers. #map and ?workspace=map open the parcel workspace; ?workspace=research retains the OpenAI conversation and citation flow.
- A 5 MW Hokkaido prompt runs the actual bundled engine, animates the graph, finishes all four nodes and opens the same parcel with its target capacity. A container request must keep the requested facility type.
- Inquiries are drafted only. No simulated call scheduling or awaiting-reply state is presented as actual outreach.
- Map layers, camera/orbit, layout editing, facility types, evidence, saved candidates, reports, inquiry packets and recorded replies remain accessible.
- Cancellation and failed collection stop cleanly; unseen map controls are not active behind the agent screen.
- Verify first-screen/composer geometry in English and Japanese at desktop and 1000px panel sizes; inspect normal motion and reduced-motion behavior.
- Lint, unit tests, local server tests, build and the agent/conversation/map/inquiry/round6/round7 browser suites pass. Transport fixtures are labeled; no actual institution outreach is performed.
- Render the local result at the existing review URL, preserve review evidence, and push only feature-minchan after validation.

## Design direction
Operate mode. A small Pika, one useful sentence and one composer form the entry. Yu's motion makes the evaluation legible after submission. A subdued perspective field gives the background depth while keeping the center quiet. Preserve the graph's flow, pulse and step choreography and pause decorative motion for reduced-motion users or hidden tabs.

## Limits
One bundled illustrative parcel per requested region is not an actual available-land search. Geographic and regulatory gaps stay unknown. Live OpenAI research and the voice provider need configured credentials; automated transport coverage is not evidence of live-provider operation. The background and first-screen UI are not a public deployment.
