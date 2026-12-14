# MetroSim module contracts

Source: spec.md (17 requirements, BDD-01–10, NFR-01–07) and architecture.md sections 2–4. At the initial test-first stage, all exported application functions threw a coded Error with code not_implemented. Slices 1 and 2 now implement normalized local map import, scenario settings validation, deterministic growth, recovery and the corresponding UI flow. The original function signatures remain unchanged. The 3D viewer, timeline and comparison actions remain unimplemented; WGS84 projection is deferred. See plan.md for implementation status. The browser application has no backend; its callable interfaces are ES module functions, not REST routes. The Vite development server only serves static application assets; HTTP 501 routes would contradict the architecture.

## 1. Data types

JavaScript ES modules; the types below describe the agreed object shapes. Inputs are treated as read-only.

- CityId: nonempty string from a supported local catalog.
- Catalog: array of {cityId: string, label: string, readDataset: (cityId: string) => RawDataset}. The reader is synchronous for bundled data.
- RawDataset: {cityId, baselineYear: integer, attribution: nonempty string, coordinateSystem: "local-m" or "WGS84", bounds: [minX,minY,maxX,maxY], features: RawFeature[]}. Bounds for local-m data are in meters; WGS84 input is projected before enforcing metric limits. A raw feature has id, kind ("building", "road", "land"), geometry (GeoJSON-like Polygon with rings or LineString), optional height in meters and optional landUse. The raw imported feature ID must be a unique nonempty string. For tests the dataset is synthetic, in local-m coordinates, not a claim of real OSM coverage.
- MapDataset: normalized RawDataset in local-m coordinates, warnings: string[], and features with provenance "existing"; usable buildings have positive finite height and estimatedHeight: boolean. Source attribution and IDs survive normalization.
- SimulationSettings: {startYear: integer, endYear: integer, growthRate: finite number} in annual percentage points, not a fraction.
- SimulatedBuilding: {id: string, kind: "building", provenance: "simulated", geometry: Polygon, height: 10, estimatedHeight: false}. ID is stable across yearly snapshots and cannot collide with an imported ID.
- ScenarioYear: {year: integer, simulatedBuildings: SimulatedBuilding[], buildingCount: integer, density: number, capacityNotice: string or null}. Density = total building count / area in km². Yearly additions are cumulative.
- SimulationScenario: {baseline: MapDataset, settings: SimulationSettings, years: ScenarioYear[]}. Years are ascending and include baseline through end year, inclusive.
- WorkflowState: {phase: "choose_city" | "loading" | "scenario_setup" | "running" | "results", baseline: MapDataset or null, scenario: SimulationScenario or null, selectedYear: integer or null, comparison: boolean, error: ErrorInfo or null}. Initial state is choose_city with null data and false comparison. State ownership is logical: the controller is the only authority that produces a changed workflow state; the UI stores and passes its returned state.
- ErrorInfo: {code: string, message: nonempty string}. Coded exceptions have Error.message and Error.code.
- DispatchResult: {ok: boolean, state: WorkflowState, error: ErrorInfo or null}. Expected operational rejections return ok=false and a state, not thrown exceptions. The skeleton's not_implemented exception is intentionally outside the eventual business contract.
- Dependencies: {readDataset: (cityId) => RawDataset, loadMap: typeof loadMap, runScenario: typeof runScenario}. The controller imports validateSettings directly to validate before invoking the injected generator. Injected test doubles must honor their contracts; no clock or random source is needed.
- SceneInput: {baseline: MapDataset, snapshot: ScenarioYear or null, comparison: boolean}. A null snapshot renders the baseline.
- ViewHandle: opaque viewer-owned object with rendered scene and camera state. CameraAction: {type: "zoom", delta: number} or {type: "rotate" | "pan", dx: number, dy: number}. All values finite.
- UIHandle: opaque mounted interface handle.

## 2. Public functions

| Module / file | Signature | Success result | Failure | Spec rule / criterion | Injected |
| --- | --- | --- | --- | --- | --- |
| Map Loader / src/map-loader.js | loadMap(cityId: CityId, readDataset: (CityId) => RawDataset): MapDataset | Complete normalized dataset, height flags and warnings | Throws import_failed when data cannot be read or city is unavailable; invalid_dataset when metadata, identity, bounds, counts or usable buildings violate the contract | US-01/02, FR-11/15/16, BDD-01/08, NFR-01/04/07 | readDataset |
| Simulation Engine / src/simulation-engine.js | validateSettings(baseline: MapDataset, settings: SimulationSettings): SimulationSettings | Validated settings, unchanged values | Throws invalid_settings for bad types, year mismatch, horizon or rate; invalid_dataset for invalid baseline | US-03/04/05, Rule-01/02, BDD-07, NFR-04 | None |
| Simulation Engine / src/simulation-engine.js | runScenario(baseline: MapDataset, settings: SimulationSettings): SimulationScenario | All yearly snapshots, unchanged baseline, deterministic IDs, capacity notice when applicable | Throws validation errors as above, simulation_failed for execution failure; returns no partial scenario | FR-12/13/17, BDD-02/04/09, NFR-01/03/04/07 | None |
| Workflow Controller / src/workflow-controller.js | dispatch(state: WorkflowState, action: Action, dependencies: Dependencies): DispatchResult | ok=true, new valid state, error=null | ok=false, coded error and correct recovery state; never creates a new baseline/scenario on rejection | US-01/03/05/07/08, FR-16/17, Rule-02–05, BDD-02/03/06–10, NFR-02 | reader, loader, generator |
| 3D Viewer / src/viewer.js | renderScene(container: HTMLElement, scene: SceneInput, previousView: ViewHandle or null = null): ViewHandle | Rendered baseline/snapshot and comparison with preserved camera if supplied | Throws invalid_scene for bad input; render_failed for rendering errors; no data mutation | US-02/06–09, FR-13/15, BDD-01/03/04, NFR-05/06 | DOM container, previous view |
| 3D Viewer / src/viewer.js | navigate(view: ViewHandle, action: CameraAction): ViewHandle | Updated camera without changing underlying snapshot | Throws invalid_camera_action for unsupported or nonfinite input | US-06, BDD-03 | Existing view |
| User Interface / src/ui.js | mountUI(root: HTMLElement, catalog: Catalog): UIHandle | Mounted controls, state, scene, attribution, disclaimer, legend and errors, wired to controller/viewer | Throws ui_failed if mount cannot occur; displays operational errors returned by controller | US-01–10, FR-14/16/17, BDD-01–10, NFR-05 | DOM root, catalog |

The controller Action variants are selectCity {type, cityId}, run {type, settings}, selectYear {type, year}, compare {type, enabled:boolean}, editSettings {type}, changeCity {type}. Retry uses the original selectCity or run action; no additional public method is needed.

## 3. Controller state and error contract

| Action | Required state | Success | Rejection |
| --- | --- | --- | --- |
| selectCity | choose_city | scenario_setup, new baseline, null scenario, null selectedYear | import_failed/invalid_dataset; choose_city, no failed baseline or scenario |
| run | scenario_setup and loaded baseline | results, full scenario, selectedYear=baselineYear | invalid_settings or simulation_failed; scenario_setup, retain baseline, no incomplete scenario |
| selectYear | results and completed scenario | same scenario reference, selectedYear=requested year | invalid_year, retain selection and scenario |
| compare | results and completed scenario | comparison=enabled, same scenario and selection | invalid_action for malformed boolean, preserve previous state |
| editSettings | results | scenario_setup, keep baseline, discard active scenario and selection | invalid_state, preserve existing data |
| changeCity | scenario_setup or results | choose_city, clear baseline and scenario | invalid_state, preserve existing data |

An operation in loading or running rejects conflicting actions with busy before action-specific validation. Other wrong-phase actions return invalid_state. Unknown action types or malformed action payloads not covered by a specific validation return invalid_action. Rejected actions do not mutate the input state or its data. Each successful transition clears the error. Failure messages must be nonempty but wording is not fixed. Validation precedence and the controller's functional state interface are proposed contract refinements of architecture section 4; no extra services/modules have been added. Busy is a state-guard contract; actual asynchronous interleaving is not implemented by this skeleton.

## 4. REST API mapping

None. MetroSim is a static web application with browser-local ES module contracts. All 17 requirements are reachable via the listed functions; UI and viewer behavior must also be validated in a browser. No artificial server or HTTP business statuses are added.

## 5. Start and test

```sh
npm install
npm run dev
npm test
```

Node 22 was used for the initial tests. npm test uses the built-in node:test framework, so it does not require installing Three.js or Vite. A static HTTP server can also serve the skeleton before these packages are installed: python3 -m http.server 8000. The HTML entry point now demonstrates baseline import and simulation with an explicitly labeled synthetic dataset, without requiring rendering dependencies. The Three.js viewer remains a skeleton. Vite dependency installation and browser rendering have not yet been verified.
