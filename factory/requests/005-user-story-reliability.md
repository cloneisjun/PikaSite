# Test and repair the most important user stories

## Request and scope

The owner asked to test and fix the most important user stories one at a time after PR #1 merged. Start from current main, work on feature-minchan, and keep the review at http://127.0.0.1:5173/?iteration=impeccable. Preserve Yu's animated screening and inquiry updates, Hyeongjun's interpretation API and map controls, and Daisuke's ocean mode. Desktop is the target.

## Priority and acceptance

1. **Enter a requirement and reach the matching parcel.** The documented development command must render the first screen. A 5 MW container request in Hokkaido runs the bundled screening engine, animates the agents and hands the same region, capacity and facility type to the map. The optional interpretation API still supplies region and capacity when available.
2. **Save and resume the candidate.** After opening a parcel from the agent, save it, refresh and reopen it from Sites. Keep its facility type and target. Switching back to Agent must also survive refresh. Preserve the hosting base path and unrelated URL parameters.
3. **Record an inquiry and see the result.** Test confirmation/cancel, transcript polling, changed and unanswered questions, storage failure/retry, map updates/replay, and recovery after refresh. Test manual answers and report/packet output. If the voice service is unavailable, keep the script and packet accessible without a real-office dial link or changing inquiry status. All call and email transports in automation are intercepted fixtures; do not contact real institutions.
4. **Edit and retain a layout.** A valid drag/swap changes the layout; removal changes capacity. Invalid drags leave geometry intact and show a visible reason. Save/report/reload/reset must agree.
5. **Retain the team's other working paths.** Verify map search/drawing, research retry and missing-connection behavior, desktop language switching, and ocean depth/pressure/3D view/save/reload. Include the latest per-question research plan → cited research → answer flow and its offline sea-area fallback.
6. **Make the updated entry discoverable.** The bare published and local URLs open the composer without an `iteration` parameter. Both READMEs distinguish the default home from intentional map/research deep links.

## Reproduced defects

- `npm run dev` showed a blank page: the static script CSP blocked React Refresh's inline preamble. Development should authorize Vite's scripts with a nonce in both header and HTML policies; production keeps its existing policy.
- Agent → map changed only React state. Refresh returned to Agent and hid Sites even after a successful save. Workspace navigation must update the URL as well as the view.

## Verification and review

Run the focused failing cases first, then `npm run factory:check -- factory/requests/005-user-story-reliability.md`. The factory includes a real development-server browser smoke test alongside production-preview regressions. Preserve failed reproduction traces and the final evidence manifest outside source; link the passing run and review PR. Do not mark external OpenAI/voice providers verified from fixtures, or claim a real phone-ring demo occurred.

The local environment has no configured OpenAI key or running voice provider. Credentials and a teammate's test phone session remain required for a live provider demonstration. Existing local voice code uses a participant join link; automated tests do not establish a phone-network call.
