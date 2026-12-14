# MetroSim implementation plan

## Baseline (before implementation)

The full original Node test suite was rerun using Node v22.16.0: 20 tests, 0 passed, 20 failed. All failures are assertion failures against the not_implemented stubs. No tests are skipped or edited. Browser-local function contracts replace REST routes; there are no HTTP 501 endpoints. The source sections below use the headings in spec.md and numbered sections in architecture.md/contracts.md.

| Primary criterion | Failing test IDs (cross-linked cases assigned once to a slice below) |
| --- | --- |
| BDD-01 | T01 |
| BDD-02 | T02, T03 |
| BDD-03 | T04 |
| BDD-04 | T05 |
| BDD-05 | No automated test; T24 browser check |
| BDD-06 | T14, T15 |
| BDD-07 | T06–T13 |
| BDD-08 | T14 (shared with BDD-06) |
| BDD-09 | T15 (shared with BDD-06) |
| BDD-10 | T04, T05 (shared with BDD-03/04) |
| Extra NFR / rules | T16, T17, T18, T19, T20 |

## Ordered implementation slices

### Slice 1: Baseline import and recovery

- Goal: Select a local city dataset, normalize map features, report an import error or show a baseline in Scenario Setup; this is the thin end-to-end path from UI through controller to loader and back.
- Spec sources: Functional Requirements US-01/02, FR-11/15/16, Rule-02/03; NFR-01/04/07; architecture §§2, 3.1, 4; contracts §§1–3.
- Criteria: BDD-01, BDD-08. BDD-06 is completed by slice 2 after both failure paths exist.
- Tests that should turn green:
  - T01 BDD-01 import and estimated heights
  - T14 BDD-06/08 import failure then retry
  - T17 extra NFR-04 outside area and control
- Skeleton to fill in: loadMap; dispatch (selectCity); mountUI (city selection, baseline summary and errors).
- Depends on: none.
- Done when: listed tests pass without regression; a browser can select a local fixture and show normalized baseline counts and estimated heights. The final 3D component of BDD-01 remains a visual acceptance gate in slice 3; real OSM datasets are a release gate.
- Status: implemented for local-m data; 3/3 assigned automated tests passed. PR #1 merged. Browser and 3D gates remain pending.

### Slice 2: Validated deterministic growth and run recovery

- Goal: Validate year/rate settings, compute complete yearly snapshots, and publish only successful results.
- Spec sources: Functional Requirements US-03/04/05, FR-12/13/17, Rule-01/02/03; NFR-01/02/03/04/07; architecture §§2, 3.2, 4; contracts §§1–3.
- Criteria: BDD-02, BDD-06, BDD-07, BDD-09.
- Tests that should turn green:
  - T02 BDD-02 yearly demand and density
  - T03 BDD-02 publish only completed scenario
  - T06 BDD-07 / extra invalid settings and control
  - T07 BDD-07 / extra invalid settings and control
  - T08 BDD-07 / extra invalid settings and control
  - T09 BDD-07 / extra invalid settings and control
  - T10 BDD-07 / extra invalid settings and control
  - T11 BDD-07 / extra invalid settings and control
  - T12 BDD-07 / extra invalid settings and control
  - T13 BDD-07 / extra invalid settings and control
  - T15 BDD-06/09 run failure then retry
  - T16 extra NFR-03 deterministic results and stable IDs
  - T19 extra Rule-02 invalid state and control
  - T20 extra concurrency busy and control
- Skeleton to fill in: validateSettings; runScenario; dispatch (run, phase guards); mountUI (settings and completed snapshot summary).
- Depends on: slice 1.
- Done when: listed tests pass without regression; browser submits a valid scenario and shows yearly results; invalid settings and failed runs do not publish results.
- Status: implemented; 14/14 assigned automated tests passed. PR #2 merged. Browser and spatial edge-case gates remain pending.

### Slice 3: Timeline, comparison and 3D viewer

- Goal: Reuse completed snapshots for timeline and comparison, render geometry in Three.js and support camera interaction.
- Spec sources: US-02/06/07/08/09, FR-13/15, Rule-04/05; NFR-01/05/06; architecture §§2, 3.3, 4; contracts §§1–3.
- Criteria: BDD-03, BDD-04, BDD-10. Also completes the pending BDD-01 3D visual gate.
- Tests that should turn green:
  - T04 BDD-03/10 select year without reload or rerun
  - T05 BDD-04/10 comparison reuses snapshot
  - T18 extra Rule-04 unavailable year and control
- Skeleton to fill in: dispatch (selectYear, compare, editSettings, changeCity); renderScene; navigate; mountUI (timeline, comparison and viewer).
- Depends on: slices 1–2.
- Done when: all listed tests pass without regression and browser checks T21–T23 pass; no map reimport or rerun occurs during exploration.
- Status: implemented for the basic synthetic classroom demo; all 3 assigned automated tests passed. Browser checks T21–T23 still pending.

### Slice 4: Disclosure and final visual validation

- Goal: Verify readable attribution, disclaimer and text legend on baseline and results views, then perform remaining quality checks.
- Spec sources: US-10, FR-14/15, Rule-06, NFR-05/06; architecture §§3–5; contracts §2.
- Criteria: BDD-05.
- Tests that should turn green: no existing automated test; planned T24 browser check.
- Skeleton to fill in: mountUI (final scene disclosures and legend); renderScene (visual verification).
- Depends on: slices 1–3.
- Done when: T24 and quality checks are recorded; all previous automated tests remain green.
- Status: not started.

## Coverage and review

All ten BDD criterion IDs have exactly one primary slice. All twenty existing test names are assigned exactly once, even where a test references multiple criteria. All seven public functions are allocated; dispatch, mountUI and renderScene are incrementally filled by action or responsibility. No REST route exists. No slice depends on a later slice. Remaining boundary and performance cases B01–B14/Q01–Q03 from test_plan.md are verification backlog, not existing tests. The minimum assignment requires two slices rather than full product completion.

## Design questions

- Real OSM extract acquisition, source date, projection details and licensing are unresolved; use a clearly marked synthetic local fixture for development, not as a real city claim.
- Grid anchor, tie ordering and geometric boundary tolerance are not specified precisely. A deterministic order from local bounds can be proposed, but exact spatial placement needs project-owner confirmation; no exact coordinate acceptance test is currently defined.
- Three.js/Vite dependency installation and actual WebGL performance require a network-enabled environment. The package registry is unreachable in the current environment. Do not substitute an unapproved rendering technology or claim the 3D criteria passed.
- The synchronous state contract verifies a busy phase but does not simulate actual asynchronous event interleaving.

## Test issues

- No contradiction with the listed numeric acceptance targets was found. T06–T13 verify rejection before the injected generator and valid controls; the tests do not validate exact building locations or all map geometry cases.
- BDD-05 has no automated test, and T21–T24 require a browser. A green Node suite does not establish 3D acceptance or NFR-06 performance.
- T03/T14/T15 use injected collaborators, so a separate browser smoke test is needed to demonstrate actual integration.
- Mathematical demand is calculated using the specified formula; floating-point threshold behavior needs care. No test changes are permitted in this stage.

Initial next action: Slice 1, make T01 BDD-01 import and estimated heights pass first.

Current next action: verify basic Three.js rendering in a local browser. Full quality and real-map validation remain outside the classroom prototype.

## Implementation record

- Slice 1 changed src/map-loader.js, src/workflow-controller.js, src/ui.js and index.html. Tests T01, T14 and T17 turned green; 3/20 total. The import accepts normalized local-m input; WGS84 projection is deferred because origin/transform details are unresolved. The UI summarizes baseline data, not 3D geometry.
- Slice 2 changed src/simulation-engine.js, src/workflow-controller.js and src/ui.js. All 14 assigned tests turned green; 17/20 total. No regression. Exact test names/output are in implementation-test-output.txt. The controller uses its production loader and engine by default and accepts injected test collaborators. The UI submits settings and renders yearly counts, density and capacity notices.
- The implementation uses a synthetic fixture visibly identified as not OpenStreetMap. No actual geographic source claim is made. A Node integration check ran actual modules through selection, invalid settings and valid simulation. The browser attempt was blocked before rendering; 3D viewer, timeline/comparison, real OSM imports and benchmark remain pending.
- Review decisions: preserve all tests; exact decimal arithmetic for demand thresholds; deterministic lower-left grid anchor, x then y order; conservatively reject contact with land boundaries or existing footprints; road distance strictly less than 5 m excluded (exact 5 m permitted). These are proposed geometry conventions for owner review, not validated planning rules. Self-intersecting polygon and projection edge cases remain unverified. Controller default dependency wiring was moved from UI to controller to conform to the permitted dependency direction. No new business modules or runtime dependencies were introduced.
- The first two slices meet their automated test gates, not all visual acceptance gates. Full product completion is explicitly outside the minimum assignment.


## Optional Slice 3 prototype extension

The academic submission is preserved on the academic-submission branch. This extension changes src/viewer.js, src/workflow-controller.js, src/ui.js and index.html. It uses the existing Three.js dependency and OrbitControls, simple rectangular buildings, roads, a year slider, text legend, and side-by-side comparison. A synthetic 400 m × 400 m demo with 20 buildings and a default 20-year horizon makes growth visible. No backend, real OSM import, paid API or new dependency was added. The original 20-test suite was executed with Node v22.16.0 against local copies whose Git blob hashes match the branch; 20 passed, 0 failed, 0 skipped. T04, T05 and T18 now pass and the test file is unchanged. This verifies workflow and simulation behavior, not actual WebGL rendering. Browser and performance validation remain pending; the original submission's historical test logs are unchanged. Start using npm install and npm run dev rather than the bare Python static server because the Three.js package uses Vite module resolution.
