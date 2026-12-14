# MetroSim test plan

Source: spec.md and architecture.md. This test plan was derived before implementing behavior. Function contracts replace HTTP requests/statuses because the application is client-side. Success means a returned value or DispatchResult.ok=true. A negative case expects a coded exception or ok=false and no new baseline/scenario; rejected controller transitions retain prior valid data and do not mutate the input. Error messages must be present (wording unspecified). Synthetic fixtures are for verification only.

## 1. Test inputs and hand calculations

Fixture A: city demo, baseline 2026, 1,000 x 1,000 m = 1 km²; 20 existing 10 x 10 m building footprints (b0–b19), one residential polygon, one road, 22 features total. b0 has no height; the others have height 12 m. The land polygon leaves room for new buildings. Fixture A uses invented test data, not real map data. Valid settings S = {startYear:2026,endYear:2028,growthRate:5}. Each expected scenario contains 3 years, including baseline.

Architecture section 4 defines demand as floor(20 × ((1 + 0.05)^t − 1)). Baseline t=0: 0 additions. t=1: floor(1)=1. t=2: floor(2.05)=2. Total building counts are 20, 21 and 22; density in the 1 km² area is 20, 21 and 22 buildings/km². For zero growth, every year has 20 buildings, no additions. New IDs remain stable and distinct from imported IDs. Candidate ordering is not fully specified, so exact new coordinates are not asserted.

## 2. BDD acceptance test refinement

| ID | Requirement | Cases (call/action, expected result and side effects) | Inside/outside | Control |
| --- | --- | --- | --- | --- |
| BDD-01 | US-01/02, FR-11/15 | T01: loadMap(demo, reader A), success, 22 features including road/land IDs, b0=10 m estimated, b1=12 m not estimated, source attribution retained. T21 (browser): choose demo, baseline appears in setup; estimated-height indication visible. | See B01–B05 for dataset bounds and malformed data. | Same supported dataset with b0 explicitly 12 m: no estimated flag. |
| BDD-02 | US-03/04/05, FR-12 | T02: runScenario(A,S), success, years [2026,2027,2028], counts/densities [20,21,22], additions [0,1,2], original baseline unchanged. T03: dispatch run in setup, ok=true, results, full scenario published, selectedYear=2026. | T10–T13, B06–B09. | Valid S; B06 covers minimum horizon and zero growth. |
| BDD-03 | US-06/07 | T04: selectYear(2028) from completed scenario, ok=true, selection 2028, same scenario reference, no import or run. T22 (browser): zoom, rotate, pan; selected year remains 2028 and camera changes, controls remain available. | T18: unavailable year 2029, retain 2026. | Select 2028 on same completed scenario. |
| BDD-04 | US-08/09, FR-13 | T05: compare(true) at 2028, ok=true, comparison true, selection and scenario unchanged, no import/run. T23 (browser): display baseline of 20 and future of 22 with 2 simulated additions visually distinct and labeled. T16 verifies stable identities. | B10: malformed comparison flag. | compare(false) or compare(true) with a boolean. |
| BDD-05 | US-10, FR-14 | T24 (browser): show baseline and results at 1280 x 800, readable OSM credit and scenario disclaimer on both; text legend for existing/simulated on results. | NFR-05 requires both views; test omission of either as a failed assertion rather than a rejected request. | Show complete attribution and disclaimer. |
| BDD-06 | FR-16/17 | T14/T15: inject one reader/loader or simulation execution failure, coded rejection, recovery screen, no new completed data; restore dependency, retry success. | Separate single fault cases in BDD-08/09. | Same city/settings with healthy dependency. |
| BDD-07 | US-03/05, FR-12, Rule-01/02 | T06–T09: start 2025, start 2027, end 2025, end 2026 respectively; other fields S. ok=false, invalid_settings, setup remains, no scenario created or generator called, input state unchanged. | Start must equal 2026; end 2027 accepted, 2026 rejected. T10: 2077 rejected, 2076 accepted. T11–T13: rate/type. | For T06–09 use S; T10 use end 2076; T11 use rate 0; T12–13 use rate 5. |
| BDD-08 | FR-16, Rule-03 | T14: selectCity(demo) with injected import_failed, ok=false, choose_city, baseline/scenario null; retry healthy loader, setup, baseline A. | B01–B05 invalid dataset variants. | Identical selectCity with healthy reader/loader. |
| BDD-09 | FR-17, Rule-03 | T15: run(S) with injected simulation_failed, ok=false, setup, baseline preserved, scenario null; retry healthy engine, results. | T20 conflicting run, separate from execution failure. | Same S with successful engine. |
| BDD-10 | US-07/08, Rule-04 | T04/T05: select year and compare, retain identical scenario reference; loader/generator spies must not be invoked. | T18 and B10 invalid actions. | Available year 2028, boolean comparison. |

T01–T20 are the selected automated Node tests for this assignment. T21–T24 are planned browser checks, not executed against the placeholder UI. B01–B14 and Q01–Q03 below extend the plan and are not all implemented now. The automated tests check observable return values, coded failures and state changes; visual assertions remain browser checks.

## 3. Additional boundary, control and gap cases

Each rejection below changes exactly one input or state from its valid control. For each rejection, assert no newly created data or scenario, input unchanged, and a nonempty error message when implemented. For pure functions a thrown exception means no success result. Cases already executed against stubs are identified by T numbers.

| ID | Extra requirement / gap category | Inside/control (expected success) | Outside or other expected result |
| --- | --- | --- | --- |
| B01 / T17 | NFR-04, bounds | width 2,000 m, height 1,000 m | width 2,001 m, same fixture: invalid_dataset; no baseline |
| B02 | NFR-04, bounds | height 2,000 m, width 1,000 m | height 2,001 m: invalid_dataset |
| B03 | NFR-04, building count | generated valid dataset with 2,000 unique buildings in area ≤4 km² | add one unique building, total 2,001; keep total features below 5,000: invalid_dataset |
| B04 | NFR-04, feature count | 5,000 unique features including 20 buildings; other features roads/land | add one valid road, total 5,001: invalid_dataset |
| B05 | FR-15/16, identity/types | valid fixture A; all IDs unique; one missing height allowed | duplicate a building ID only: invalid_dataset. Separate cases: empty attribution, zero-width bounds, no usable buildings; each invalid_dataset with valid control A (no usable buildings uses paired fixture with one usable building). Malformed height alone is accepted with 10 m estimated flag; malformed geometry skipped with warning where usable buildings remain. |
| B06 | Rule-01/02, time | start=2026, end=2027, rate=0: years [2026,2027], both counts 20 | end=2026 only: invalid_settings, T09 |
| B07 / T10 | NFR-04, horizon | start=2026, end=2076: 51 snapshots | end=2077: invalid_settings; no run |
| B08 / T11–13 | US-04, numeric bounds/types | rate=0 or 5 accepted; growth values are percentage points | rate=-0.01 or 5.01, or string "5" (one case each): invalid_settings; no generator call |
| B09 | US-03/04, input types | integer years, finite rate S | end=2028.5, start="2026", growthRate=NaN, growthRate=Infinity: separate invalid_settings cases; no run |
| B10 | Rule-04, listing/returned fields | select year 2028, compare(true); years returned in ascending order, each includes count/density/IDs and capacityNotice | year 2029 (T18), or year 2025, or nonboolean comparison in separate cases: invalid_year or invalid_action, retain prior scenario and selection |
| B11 / T19–20 | Rule-02/03, state/concurrency | run(S) in setup with baseline | same action from choose_city: invalid_state; same action from running: busy. No new scenario. Additional busy test: loading state rejects selectCity. Actual interleaved events require browser/integration review. |
| B12 | Rule-03, errors and precedence | valid run from setup; known city selection succeeds | one unavailable city: import_failed. Unknown action in otherwise valid state: invalid_action. A conflicting action while running returns busy before action-specific validation (precedence check uses a valid run action). |
| B13 | Rule-05, state | from completed results, editSettings retains baseline and clears scenario; changeCity clears baseline/scenario and returns choose_city | same editSettings from choose_city: invalid_state, no new data |
| B14 | NFR-04, simulated capacity | high-demand fixture with enough eligible grid positions; test demand just below 10,000 and at 10,000 when possible | demand above 10,000 is a constrained success, not a rejection: ≤10,000 additions, all yearly snapshots, unmet-demand notice. Exact threshold and candidate construction need clarified ordering/geometry rules; no claimed executed boundary case. Also no eligible land with positive demand returns zero additions and a notice. |

## 4. Nonfunctional verification

| ID | Criterion | Verification |
| --- | --- | --- |
| T16 / Q01 | NFR-01/03 | Repeat run(A,S); deep equality, stable distinct IDs, no mutation (T02/T16). Additional full provenance/height flag comparison over all imported features and snapshots planned. |
| T14/T15 | NFR-02 | Inject one failure, verify recovery and successful retry. |
| B01–B09/B14 | NFR-04 | Verify area, feature counts, horizon, rate, capacity as described above. |
| T24 | NFR-05 | Inspect baseline and results at 1280 x 800 for readable text, labels, disclaimer and attribution. |
| Q02 | NFR-06 | Reference browser, local dataset of 500 buildings, 20 years at 2%; record five runs after asset load; each ≤5 seconds and timeline update ≤1 second. Environment and results not yet available. |
| Q03 | NFR-07 | Run Node tests without live network or rendering dependency; inspect Map Loader and Simulation Engine imports. Repeat once business logic exists. |

## 5. Spec gaps

- All 17 original functional requirements are mapped to BDD-01–10; no orphan BDD was found. Rule-05 (return navigation) has no explicit BDD of its own; B13 probes it. Quality requirements have verification statements but not all have dedicated original Gherkin scenarios.
- The spec does not fix a supported city list, exact geographic source/date, coordinate projection origin, candidate-grid anchor/order and geometry tolerance, error-message wording, treatment of partially malformed geometries, or precise capacity-notice wording. The architecture supplies some prototype preferences; unresolved details need owner review before exact geometry tests.
- The allowed maximum baseline year and handling numerical floating-point rounding at exact growth thresholds are unspecified; the expected counts above follow the mathematical formula, not binary rounding artifacts.
- NFR-04 limits simulated buildings but does not define whether a request demanding more must reject; architecture defines a successful capacity-limited result. Confirm this distinction before release.
- BDD-05 and NFR-05 describe human-visible results; headless function tests alone cannot prove readability or actual 3D behavior.
- Browser reference environment, real OSM datasets, actual Vite startup and performance remain unverified.
- The code skeleton deliberately contains no business logic. Test failures must not be interpreted as product defects or successful validation.

## 6. Initial red test run

Run: npm test (Node v22.16.0). Selected: T01–T20. See test-output.txt for the recorded excerpt; all 20 failures were assertion failures caused by missing implementation (19 expected successful callable outcomes, T17 expected invalid_dataset but received not_implemented). No syntax, missing-module or test-discovery failures. Test controls are coded, but early red assertions prevent the later control checks from executing until implementation is present.
