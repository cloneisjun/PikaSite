#!/bin/zsh
# usage: reviews/run-review.sh <round> <app-url>
# Runs 10 reviewer personas through Copilot CLI (5 at a time). Reviewers must not edit source.
ROUND=$1; URL=$2; DIR="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$DIR/reviews/round$ROUND"; mkdir -p "$OUT"
typeset -A P
P[01-first-time-user]="a first-time user at a Japanese real-estate developer with no data center background. Use the running app in a real browser (Playwright). Judge: can you reach a result for a sample site in 30 seconds without help (A1), draw your own site and evaluate (A2), understand the verdict and what to do next."
P[02-visual-design]="a senior product designer. Take screenshots at 1280x800 and 1440x900 of every screen and state. Judge visual hierarchy, spacing, typography, color, consistency, map legibility, polish, and whether it looks like a credible professional GIS tool rather than a template."
P[03-ux-copy]="a UX writer and interaction designer fluent in Japanese and English. Judge flow, labels, empty/loading/error states, Japanese wording naturalness, EN/JA completeness (A8), and whether every control does what its label says."
P[04-dc-domain-expert]="a data center development engineer in Japan (site selection, special high voltage power intake, MEP). Read src/engine and the assumptions. Judge whether criteria, thresholds, formulas (IT MW, MVA, voltage class, transformers, generators), knockouts and scoring are logical and defensible, and whether the test-fit layout is plausible. Point out wrong physics or wrong Japanese practice."
P[05-data-honesty]="a data auditor. Verify every number shown traces to real data or a stated assumption (A3). Check hazard pixel-to-depth mapping against the official legend, DEM decoding, OSM voltage parsing, attribution, and that unknowns are shown as unknown. Find any fabricated or misleading value."
P[06-code-quality]="a staff frontend engineer responsible for maintaining this code. Review structure, types, tests, error handling, dead code, build health (npm run build, npm test), and how hard it would be to add a new region or a new criterion."
P[07-security-privacy]="an application security reviewer. Check dependency risk (npm audit), XSS via geocoder/OSM strings, unsafe HTML, URL handling, localStorage contents, CSP, third-party requests, and anything that leaks user site locations."
P[08-qa-tester]="a meticulous QA tester. Use the running app in a real browser. Try odd inputs: tiny site, huge site, self-intersecting polygon, site in the sea, site outside bundled regions, rapid toggling, reload persistence (A7), comparison of 3+ sites, print preview (A6), assumption extremes (A5). Report every bug with steps."
P[09-reliability-perf]="a reliability engineer. Measure load and evaluation time (A2: under 10s), behavior when tile or geocoder requests fail or are slow (block requests in Playwright), memory/CPU on 3D view, console errors (A9), bundle size."
P[10-hackathon-judge]="a YC-style hackathon judge watching a 90-second demo. Judge: is the value obvious in 30 seconds, is it fun to watch, is it believable, does the logic visibly change between a good site and a flooded site (A4), what single change would most improve the demo. Also check keyboard access and contrast (A10)."
run_one() {
  k=$1
  copilot -C "$DIR" -p "You are ${P[$k]}

Review the app in this directory against docs/SPEC.md (especially section 7 acceptance criteria). The built app is already running at $URL — use that; do not start or stop servers. You may read all files and run read-only commands, tests, and Playwright scripts (write any scratch scripts and screenshots only under reviews/round$ROUND/$k/). DO NOT modify anything under src/, public/, scripts/, tests/, docs/ or config files. Do not run git commit/push or gh.

Write your review to reviews/round$ROUND/$k.json as strict JSON:
{\"reviewer\":\"$k\",\"score\":<0-100 integer, where 90+ means you would ship it for the demo>,\"summary\":\"<3 sentences>\",\"findings\":[{\"severity\":\"blocker|major|minor\",\"title\":\"...\",\"evidence\":\"<file:line, screenshot path, or exact steps>\",\"fix\":\"<concrete suggested change>\"}],\"passed_criteria\":[\"A1\",...],\"failed_criteria\":[\"A4\",...]}
Be specific and evidence-based; only report what you actually observed. Max 12 findings, most important first." \
  --autopilot --max-autopilot-continues 40 --model gpt-6.1-sol --reasoning-effort medium --allow-all-tools --allow-all-paths --allow-all-urls \
  --deny-tool "shell(git push)" --deny-tool "shell(git commit)" --deny-tool "shell(gh)" > "$OUT/$k.log" 2>&1
}
keys=(${(ok)P}); i=0
for k in $keys; do run_one $k & i=$((i+1)); if (( i % 5 == 0 )); then wait; fi; done; wait
python3 - "$OUT" <<'PY'
import json,sys,glob,os
out=sys.argv[1]; rows=[]
for f in sorted(glob.glob(out+'/[0-9]*.json')):
    try: d=json.load(open(f)); rows.append(d)
    except Exception as e: print('BAD',f,e)
tot=[r.get('score',0) for r in rows]
print('reviews',len(rows),'avg',round(sum(tot)/max(1,len(tot)),1))
for r in rows:
    print(f"{r.get('reviewer'):26s} {r.get('score')}  fail={r.get('failed_criteria')}")
allf=[dict(f,reviewer=r.get('reviewer')) for r in rows for f in r.get('findings',[])]
order={'blocker':0,'major':1,'minor':2}; allf.sort(key=lambda f:order.get(f.get('severity'),3))
json.dump({'avg':sum(tot)/max(1,len(tot)),'scores':{r.get('reviewer'):r.get('score') for r in rows},'findings':allf},open(out+'/merged.json','w'),ensure_ascii=False,indent=1)
print('findings',len(allf),{s:sum(1 for f in allf if f.get('severity')==s) for s in order})
PY
