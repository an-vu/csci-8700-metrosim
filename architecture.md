# 1. Overview

MetroSim is a single-user browser application for exploring a geographically grounded 3D baseline and possible future urban growth. A modular client-side design separates map import, simulation, workflow control, and presentation; static local datasets and a deterministic growth model keep the prototype inexpensive and testable. See spec.md, Description, Functional Requirements, and Nonfunctional Requirements.

# 2. Modules

The module view uses the **uses** relation from the software architecture lectures: dependencies are permitted in the stated direction only. Each row is one implementation unit with one primary responsibility. Shared data shapes below are interface contracts, not additional runtime modules.

| Module | Responsibility | May depend on |
| --- | --- | --- |
| User Interface | Present controls, workflow status, errors, legends and attribution; capture user actions (US-01, US-03–10, FR-14/16/17; NFR-05). | Workflow Controller, 3D Viewer |
| Workflow Controller | Coordinate valid workflow state transitions and publication of results (US-01/05/07/08, FR-16/17, Rule-02–05; NFR-02). | Map Loader, Simulation Engine |
| Map Loader | Convert a selected map dataset into a validated baseline (US-01/02, FR-11/15; NFR-01/04/07). | Local OSM-derived data files |
| Simulation Engine | Generate deterministic yearly snapshots from a baseline and settings (US-03/04/05, FR-12/13, Rule-01; NFR-01/03/04/07). | No other application modules |
| 3D Viewer | Render the supplied baseline or snapshot and support navigation and visual comparison (US-02/06–09, FR-13/15, BDD-03/04; NFR-01/05/06). | Three.js rendering library |

## Interfaces and data ownership

| Boundary | Input | Output / failure contract |
| --- | --- | --- |
| UI → Controller | Select supported city ID, submit settings, select year, compare, retry or return | Workflow state, current baseline or completed scenario, selected year, comparison flag, user-readable error |
| Controller → Map Loader | Supported city ID and its dataset reference | Validated MapDataset or typed import failure; never a partly valid baseline |
| Controller → Simulation Engine | Read-only MapDataset and SimulationSettings | Completed SimulationScenario with all years, or validation/simulation failure; no partial publication |
| UI → 3D Viewer | Read-only baseline, selected snapshot, comparison flag | Rendered scene, camera interaction and visual feature labels; no modification of simulation data |

The MapDataset carries city ID, baseline year, source attribution, local metric bounds, and imported feature IDs, geometries and provenance. ExistingBuilding carries height and estimated-height flag. SimulationSettings contains integer start/end years and a finite annual growth percentage. SimulationScenario carries settings, a read-only baseline reference and ordered ScenarioYears; each ScenarioYear has year, cumulative simulated building IDs/geometries, building count, density and any capacity notice. SimulatedBuilding identities are separate from existing feature identities. The controller owns the current baseline and completed scenario, while the viewer owns only camera and rendering state.

# 3. Request flow

## 3.1 Select city and load baseline (BDD-01, BDD-08)

1. The UI sends a supported city ID to the Workflow Controller.
2. The controller enters Loading and calls Map Loader.
3. Map Loader reads the local dataset, validates the metadata and bounds, converts geometries, preserves feature IDs and supplies estimated heights where necessary.
4. On success, the controller stores the baseline and transitions to Scenario Setup; the UI passes baseline data to the 3D Viewer and displays attribution and the scenario disclaimer.
5. On failure, the controller returns to Choose City, clears the failed baseline and reports the problem through the UI. The user can retry or select another city.

## 3.2 Configure and run a scenario (BDD-02, BDD-07, BDD-09)

1. With a valid baseline loaded, the UI submits start year, end year and annual growth percentage.
2. The controller checks workflow state. The Simulation Engine validates settings against the baseline year and supported limits before generation.
3. If valid, the controller enters Running and prevents duplicate submissions or conflicting navigation. Invalid input leaves the user in Scenario Setup.
4. The engine computes the baseline snapshot and one snapshot per future year, without mutating the baseline. It returns the complete scenario or a failure.
5. Only a successful full return is published by the controller, which selects the baseline year and enters Results Explorer.
6. The UI passes the selected snapshot and baseline to the viewer and presents the legend, disclaimer and attribution. A failed run returns to Scenario Setup with an error; incomplete results are not published.

## 3.3 Explore and compare (BDD-03, BDD-04, BDD-05, BDD-10)

1. The UI sends the selected year or comparison toggle to the controller.
2. The controller checks that a completed scenario exists and that the requested year is available.
3. The controller returns the corresponding stored snapshot without calling Map Loader or Simulation Engine.
4. The UI updates the viewer, which renders existing and simulated features using distinct text-labeled visual categories and preserves camera controls.
5. Changing assumptions returns to Scenario Setup; changing cities returns to Choose City and invalidates the previous active baseline/scenario (Rule-05).

# 4. Design decisions

These choices answer the architectural questions raised by the spec review. Where the spec motivates a decision but does not mandate its exact implementation, the chosen value or technology is identified as a prototype preference.

| Decision | Reason |
| --- | --- |
| Use HTML/CSS, JavaScript ES modules and Three.js, with Vite for local development/static builds and Node-based unit tests. | Preference: a browser is a simple way to realize US-02/06/07; the spec does not mandate a language, framework or tooling. |
| Use a static application with one active user session, no login, backend, database or persistent scenario history. | Preference: the Actors section defines roles rather than permission levels; no persistence or multi-user requirements exist. |
| Select cities by stable ID from a small catalog of bundled, real OSM-derived geographic extracts, each with recorded source and baseline year. Do not require live API access. | FR-11, FR-14, Rule-01/06, BDD-01; local data supports NFR-07. Catalog-based selection is a preference that limits scope; extracts still need to be acquired and attributed. |
| Use a normalized dataset with local metric coordinates, simple Polygon building/land-use footprints and LineString roads; project WGS84 coordinates to a local metric plane for small areas during import. | FR-11, FR-15, NFR-04; supported geometry subset and projection are prototype preferences. |
| Reject missing/invalid dataset metadata, invalid bounds, excessive feature counts, duplicate identities and datasets with no usable buildings. Skip unsupported or malformed individual geometries with a visible import warning; invalid or missing heights on usable buildings get a 10 m default and estimated flag. | FR-15/16, BDD-01/08, NFR-01/04. Exact default height and malformed-data policy are proposed decisions. |
| Enforce an integer start year equal to the recorded baseline, integer end year strictly later and within 50 years; finite annual growth of 0–5% inclusive. No historical reconstruction or negative growth in this version. | Rule-01/02, BDD-07, NFR-04. The rate range and positive-growth-only model are explicit prototype preferences, not original requirements. |
| Use a deterministic, illustrative building-demand model: for elapsed year t, target additional buildings = floor(B × ((1 + r/100)^t − 1)), where B is baseline building count and r is annual growth percentage. | FR-12, BDD-02, NFR-03; formula is a preference, not a calibrated population-to-building forecast. |
| Place new 10 m × 10 m footprints, 10 m high, at ordered 20 m grid candidate positions within bounds and eligible residential/commercial/mixed-use land polygons. Reject footprints overlapping existing/new buildings or within 5 m of road centerlines. Process candidates in a fixed coordinate order with stable IDs. | FR-12/13, NFR-01/03/04; geometry dimensions, land eligibility and spacing are simplifying preferences rather than planning rules. |
| Cap additions at available valid candidate positions and 10,000 simulated buildings. A valid run that reaches capacity returns all years with a visible unmet-demand notice; absence of eligible land yields no additions and a notice. Density is total building count divided by dataset area in km², not population density. | FR-12, US-10, NFR-03/04; capacity behavior and density definition are proposed decisions. Capacity is a valid constrained outcome, distinct from FR-17 execution failure. |
| Store cumulative snapshots in memory, sharing immutable baseline data. Each new building retains the same ID in later years. | FR-13, Rule-04, BDD-04/10, NFR-01/06. In-memory storage is a preference. |
| Permit only one import or simulation at a time. UI disables conflicting actions and controller rejects them even if triggered programmatically. Invalid timeline requests retain the last valid year and report a validation error. | Rule-02/03, BDD-07/09/10, NFR-02/04. Single-operation policy is a preference. |
| Distinguish imported and simulated buildings using contrasting materials plus text legend; visibly identify estimated heights and display source credit and scenario disclaimer. | FR-13/14/15, US-09/10, BDD-01/04/05, NFR-05. Exact colors are presentation preferences. |
| Map loader and engine expose errors without relying on browser rendering; controller translates errors into recovery states. | FR-16/17, Rule-03, BDD-06/08/09, NFR-02/07. |
| Keep dependencies acyclic and test map import and simulation with local data fixtures; measure performance separately in a documented reference browser. | NFR-06/07 and BDD-01/02/06. |

# 5. Constraints and known limits

- One static browser application, JavaScript/Three.js; no paid services, authentication, database or server-side processing are required by the design. These are selected prototype constraints, not requirements from the original SRS.
- Supported extracts are bounded by NFR-04. The chosen geometry subset excludes complex relations, multipolygons, and terrain reconstruction. Import warnings communicate omitted geometries.
- The growth model is illustrative, deterministic and forward-only. It is not trained on historical population data and does not model demographic migration, economic forces, zoning approvals, road network growth or verified urban forecasts. A scientific forecasting requirement would require validated data and a different simulation model.
- Real OSM-derived extracts with source dates, attribution and applicable ODbL compliance are required before release. Bundling a dataset is not permission to omit licensing obligations. No live geocoding or arbitrary worldwide selection is implemented by this design.
- Browser memory and rendering capacity limit the area and horizon. Larger areas would require spatial indexing, level-of-detail rendering and/or a different data-loading strategy; remote or persistent multi-user scenarios would require storage and service boundaries.
- NFR-06 timing targets are unmeasured until a reference dataset, environment and running implementation exist. No claim of passing tests or achieved performance is made.

# 6. Out of scope

Copied from the spec.md Description:

- Guaranteed predictions.
- Official planning approval.
- Live traffic forecasting.
- Reconstruction of past cities from today's map.
- Citywide simulations without practical area limits.

# 7. Architecture review

Review against the acceptance criteria in spec.md. The following module assignments identify design ownership, not executed test results.

| Criterion | Enforcing module(s) |
| --- | --- |
| BDD-01 | Map Loader (map features and height flags), Workflow Controller (baseline ready), 3D Viewer (baseline display), UI (estimate indicators) |
| BDD-02 | Simulation Engine (yearly results), Workflow Controller (completed result), UI (Results Explorer) |
| BDD-03 | Workflow Controller (valid selected year), 3D Viewer (camera and scene), UI (timeline) |
| BDD-04 | Simulation Engine (provenance separation), Workflow Controller (comparison selection), 3D Viewer and UI (comparison and labels) |
| BDD-05 | UI (attribution and disclaimer); Map Loader supplies attribution metadata |
| BDD-06 | Map Loader and Simulation Engine (failure signaling), Workflow Controller and UI (recovery) |
| BDD-07 | Simulation Engine (year validation), Workflow Controller and UI (remain in setup) |
| BDD-08 | Map Loader (failure), Workflow Controller and UI (choose/retry) |
| BDD-09 | Simulation Engine (failure), Workflow Controller (no partial publication), UI (recovery) |
| BDD-10 | Workflow Controller (reuse completed snapshots), 3D Viewer and UI (display) |

| Quality criterion | Verification owner |
| --- | --- |
| NFR-01 | Map Loader, Simulation Engine, 3D Viewer |
| NFR-02 | Workflow Controller, UI, Map Loader, Simulation Engine |
| NFR-03 | Simulation Engine |
| NFR-04 | Map Loader, Simulation Engine |
| NFR-05 | UI, 3D Viewer |
| NFR-06 | Simulation Engine, Workflow Controller, 3D Viewer, UI |
| NFR-07 | Map Loader, Simulation Engine; dependency review |

Review findings: a consistency check found that BDD-05 applies to the baseline as well as future scenes, so NFR-05 and the baseline request flow were refined to require the disclaimer on both. All ten BDD criteria and all seven NFRs have module ownership; each of the five modules supports at least one criterion. No cache, database, service or queue was added solely for speculative scalability. Technology choices, dataset catalog, numerical defaults and model details are marked as preferences where the original spec does not dictate them. This is a design-level AI review in the same conversation, not independent external validation. Remaining issues are recorded below.

# 8. Spec issues

- US-03 permits choosing a starting year, but Rule-01 requires it to equal the selected dataset baseline. The UI may display the start year as fixed; validation still enforces equality. This resolves the apparent conflict in favor of the explicit baseline rule.
- BDD-02 does not specify how population assumptions translate into buildings. The deterministic building-demand proxy and capacity handling in section 4 are proposed, not empirical requirements.
- The source does not specify which areas must be available, whether arbitrary city search is required, or how to handle complex geometries. The catalog and geometry subset need project-owner approval; actual extracts are not yet acquired.
- Original BDD-06 combines two error paths; BDD-08 and BDD-09 separate them for validation.
- Growth limits, default heights, density units, concurrent requests and invalid year behavior were not fully specified in Project 1. Section 4 records proposed decisions explicitly; the owner should confirm them before implementation.
- No instructor feedback, independent architecture review, or benchmark results were available for this draft.
