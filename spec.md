# Description

MetroSim lets students, researchers, urban planning enthusiasts, and city planners select a geographic area, import available OpenStreetMap (OSM) data, and explore a 3D starting city. Users configure a baseline-to-future year range and a population growth assumption to generate one possible development scenario. A timeline and comparison view show changes over time while distinguishing imported features from simulated additions. The baseline represents the available map dataset, not a verified historical snapshot. Guaranteed predictions, official planning approval, live traffic forecasting, reconstruction of past cities from today's map, and citywide simulations without practical area limits are outside the scope.

Source: MetroSim Software Requirements Specification, Project 1, October 11, 2026, sections 1–10.

# Goals

1. **G1:** Provide a 3D starting city.
2. **G2:** Generate possible growth scenarios.
3. **G3:** Make changes easy to explore over time.
4. **G4:** Clearly identify simulated results.

# Domain Model

## Actors

- Student: explores the starting layout and learns how cities work.
- Researcher: tests growth assumptions and studies possible scenarios.
- Urban Planning Enthusiast: explores changes over time.
- City Planner: compares possible outcomes and distinguishes simulated development.
- OpenStreetMap: external provider of geographic data.

User roles describe intended users, not separate logins or permission levels.

## Objects

The following class names and relationships follow the Project 1 object model (section 7).

- **City:** geographic area selected by the user; has a MapDataset.
- **MapDataset:** imported features for the selected area; contains GeographicFeatures and provides the baseline.
- **GeographicFeature:** parent class for ExistingBuilding, SimulatedBuilding, Road, and LandArea.
- **ExistingBuilding:** building present in imported OSM data; its height may be estimated.
- **SimulatedBuilding:** new building appearing in a generated year, separate from existing buildings.
- **Road:** geographic road feature.
- **LandArea:** geographic land area.
- **SimulationScenario:** possible future for a selected City; has SimulationSettings and ScenarioYears.
- **SimulationSettings:** starting year, ending year, and population growth assumption for one scenario.
- **ScenarioYear:** year within a scenario that shows simulated buildings at that point in time.

OSM nodes, ways, relations, and tags represent source map features. A baseline is the imported city condition used to start a simulation. A snapshot represents the simulated city features shown for a particular year.

# Functional Requirements

## User stories

The identifiers below preserve the original Project 1 SRS numbering.

- **US-01 [G1]:** As a Student, I want to select a city or region so that I can explore a real place in MetroSim.
- **US-02 [G1]:** As a Student, I want to view a 3D model of the selected city so that I can understand its starting layout.
- **US-03 [G2]:** As a Researcher, I want to choose a starting year and ending year so that I can study a specific period of possible growth.
- **US-04 [G2]:** As a Researcher, I want to adjust the population growth setting so that I can try different growth assumptions.
- **US-05 [G2]:** As a Researcher, I want to run a simulation using my chosen settings so that I can generate a possible city growth scenario.
- **US-06 [G3]:** As an Urban Planning Enthusiast, I want to zoom, rotate, and move around the 3D city so that I can explore different parts of the city.
- **US-07 [G3]:** As an Urban Planning Enthusiast, I want to use a timeline to switch between simulation years so that I can see how the city changes over time.
- **US-08 [G3]:** As a City Planner, I want to compare the starting city with a selected future year so that I can see what changed in that scenario.
- **US-09 [G4]:** As a City Planner, I want to tell existing buildings apart from simulated buildings so that I can avoid mistaking possible development for existing development.
- **US-10 [G4]:** As a Student, I want to see a notice that future results are only possible scenarios so that I can avoid confusing a simulation with a certain prediction.

## Internal system requirements

- **FR-11 [G1]:** The system shall process available roads, buildings, and land-use data from OSM for the selected area.
- **FR-12 [G2]:** The system shall generate possible new buildings and density changes from the selected years and growth settings.
- **FR-13 [G4]:** The system shall keep existing map features separate from features added by the simulation.
- **FR-14 [G4]:** The system shall display OpenStreetMap attribution when showing scenes based on its data.
- **FR-15 [G1]:** When a building has no height value, the system shall apply a default display height and mark it as estimated.
- **FR-16 [G1]:** If map import fails, the system shall report the problem and let the user retry or choose another city.
- **FR-17 [G2]:** If a simulation fails, the system shall report the failure without showing partial results as a completed scenario and allow another attempt.

## Domain and workflow rules

These clarify the existing requirements using Project 1 sections 3.3, 6, 8, 9 and 10.

- **Rule-01 (US-03, FR-12):** The starting year must match the available baseline year. The ending year must be in the future relative to that baseline. Earlier years must not be labeled historically accurate unless a separate historical dataset is provided.
- **Rule-02 (US-05, FR-12):** A city must load successfully before scenario configuration, and a simulation can run only with valid years and settings.
- **Rule-03 (FR-16, FR-17):** A failed import returns the user to Choose City; a failed simulation returns the user to Scenario Setup. Only a completed simulation opens the Results Explorer as a completed scenario.
- **Rule-04 (US-07, US-08):** Changing years and comparing snapshots reuse the completed scenario without generating a new scenario or importing the city again.
- **Rule-05 (US-05, US-01):** From Results Explorer, the user can return to Scenario Setup to change assumptions or to Choose City to select another city.
- **Rule-06 (FR-14, FR-15):** Preserve estimated-value labels, acknowledge OpenStreetMap contributors, and follow applicable ODbL obligations and data service usage policies.

# Acceptance Criteria

The six original Project 1 BDD scenarios are retained in Gherkin format. Additional review scenarios below clarify the existing baseline and recovery rules; they do not expand the product scope.

## BDD-01: Loading a city with incomplete map details

Requirements: US-01, US-02, FR-11, FR-15 / G1

```gherkin
Scenario: Loading a city with incomplete map details
  Given the user selects a supported geographic area
  And some buildings have no recorded height
  When MetroSim imports the available map features
  Then it shows the 3D starting city
  And assigns default display heights only where needed
  And marks those heights as estimated
```

## BDD-02: Running a future growth scenario

Requirements: US-03, US-04, US-05, FR-12 / G2

```gherkin
Scenario: Running a future growth scenario
  Given a starting city is loaded
  And the user chooses a future end year and growth assumption
  When the user selects Run Simulation
  Then the system generates yearly scenario results using those settings
  And opens the Results Explorer
```

## BDD-03: Exploring city changes over time

Requirements: US-06, US-07 / G3

```gherkin
Scenario: Exploring city changes over time
  Given a completed simulation is open in the 3D viewer
  When the user moves the timeline or changes the camera view
  Then the 3D scene shows the selected year
  And keeps the navigation controls available
```

## BDD-04: Comparing simulated versus existing features

Requirements: US-08, US-09, FR-13 / G3, G4

```gherkin
Scenario: Comparing simulated versus existing features
  Given a completed scenario contains existing and newly simulated buildings
  When a city planner turns on comparison for a future year
  Then MetroSim shows the chosen future year against the starting city
  And visually labels which buildings are simulated
```

## BDD-05: Showing limitations and data credit

Requirements: US-10, FR-14 / G4

```gherkin
Scenario: Showing limitations and data credit
  Given a user opens a MetroSim scene generated from OpenStreetMap data
  When the scene is displayed
  Then MetroSim shows OpenStreetMap attribution
  And a notice that future changes are possible scenarios rather than guaranteed predictions
```

## BDD-06: Recovering from a map or simulation error

Requirements: FR-16, FR-17 / G1, G2

```gherkin
Scenario: Recovering from a map or simulation error
  Given map data is unavailable or a scenario run cannot finish
  When the operation fails
  Then the system shows an error
  And keeps the operation incomplete
  And allows retrying or changing settings
```

## BDD-07: Reject an invalid time range (additional review scenario)

Requirements: US-03, US-05, FR-12, Rule-01, Rule-02

```gherkin
Scenario Outline: Reject an invalid time range
  Given a city has been loaded with a baseline year of 2026
  When the user requests a simulation from <start> through <end>
  Then the simulation does not start
  And the user remains in Scenario Setup

  Examples:
    | start | end  |
    | 2025  | 2046 |
    | 2027  | 2046 |
    | 2026  | 2025 |
    | 2026  | 2026 |
```

## BDD-08: Recover from a failed map import (additional review scenario)

Requirements: FR-16, Rule-03

```gherkin
Scenario: Recover from a failed map import
  Given the user has selected a city
  When map import fails
  Then the system reports the error
  And returns the user to Choose City
  And allows retrying or selecting another city
```

## BDD-09: Recover from a failed simulation (additional review scenario)

Requirements: FR-17, Rule-03

```gherkin
Scenario: Recover from a failed simulation
  Given a valid scenario is running
  When the simulation fails before completion
  Then the system reports the failure
  And does not present partial results as a completed scenario
  And returns the user to Scenario Setup
  And allows another attempt
```

## BDD-10: Reuse a completed scenario (additional review scenario)

Requirements: US-07, US-08, Rule-04

```gherkin
Scenario: Reuse a completed scenario
  Given a completed scenario with yearly snapshots is open in Results Explorer
  When the user selects another available year or enables comparison
  Then the system displays the corresponding snapshot or comparison
  And does not reimport the map or rerun the simulation
```

## Traceability

| Goal | Requirements | Acceptance criteria |
| --- | --- | --- |
| G1 | US-01, US-02, FR-11, FR-15, FR-16 | BDD-01, BDD-06, BDD-08 |
| G2 | US-03, US-04, US-05, FR-12, FR-17 | BDD-02, BDD-06, BDD-07, BDD-09 |
| G3 | US-06, US-07, US-08 | BDD-03, BDD-04, BDD-10 |
| G4 | US-09, US-10, FR-13, FR-14 | BDD-04, BDD-05 |

All 17 original requirements are linked to a goal and at least one acceptance scenario. This mapping establishes traceability, not proof of implementation or exhaustive test coverage.

# Nonfunctional Requirements

The following prioritized quality requirements were added in Project 2. Numerical values are proposed prototype targets, not measurements or original Project 1 requirements.

| Priority / ID | Quality attribute | Requirement and verification | Rationale / traceability |
| --- | --- | --- | --- |
| 1 / NFR-01 | Data integrity and transparency | In every tested snapshot, 100% of imported feature identities and provenance flags remain unchanged; each simulated building has a distinct identity; estimated heights stay flagged. Verify against the original dataset after a run and across years. | FR-13, FR-15, US-09, BDD-01, BDD-04, G4 |
| 2 / NFR-02 | Reliability and recoverability | For every injected import or simulation failure in the test suite, report an error, return to the appropriate recovery screen, and publish no incomplete result as complete. A subsequent valid retry must succeed when the fault is removed. | FR-16, FR-17, Rule-03, BDD-06/08/09, G1/G2 |
| 3 / NFR-03 | Reproducibility | Two runs using identical normalized map data and settings must produce identical yearly building identities, locations and density values (excluding diagnostic timing). Verify by deep equality. | FR-12, US-05, BDD-02; Project 1 SRS section 10.1, G2 |
| 4 / NFR-04 | Resource bounds | The prototype accepts at most a 2 km by 2 km area, 2,000 existing buildings, 5,000 total imported features and a 50-year forward horizon. Inputs exceeding limits are rejected before scenario generation; no run may create more than 10,000 simulated buildings. Verify at and beyond each boundary. | US-01/03/05, FR-11/12, Rule-02, Description scope limits, G1/G2 |
| 5 / NFR-05 | Usability and transparency | Every OSM-based scene must show readable attribution and a notice that future changes are possible scenarios, not guaranteed predictions; every simulated results view must also show an existing/simulated legend with text labels, not color alone. Verify on starting-city and results views at a 1280 x 800 viewport. | US-09/10, FR-14, BDD-04/05, G4 |
| 6 / NFR-06 | Responsiveness | On a documented reference desktop browser with WebGL support, a local reference dataset of up to 500 buildings and a 20-year scenario at 2% annual growth should complete within 5 seconds, and each timeline selection should update the displayed year within 1 second, measured over five runs after asset loading. All five runs must meet the targets. External download time is excluded. | US-05/06/07, Rule-04, BDD-02/03/10, G2/G3 |
| 7 / NFR-07 | Maintainability and testability | Map import and simulation modules must be testable with local fixtures without a live map service, rendering engine, browser DOM, or paid API. Verify automated unit tests run with network access disabled; dependency review must confirm neither module imports UI or viewer code. | FR-11/12/16/17, BDD-01/02/06, Project 1 SRS sections 8–10, G1/G2 |

Refinement: integrity and recoverability take priority over visual polish and speed. Resource and performance targets are limited to a classroom prototype, not citywide capacity guarantees. The architecture establishes a concrete implementation strategy and records decisions that are not mandated by Project 1.

# Formal Specification (FR-13)

For the identity-separation aspect of FR-13, let Existing be the set of imported feature identities in a loaded baseline and Simulated be the set of identities created by one active simulation. Their intersection must be empty in every modeled state. This clarification follows FR-13 and NFR-01; it does not impose a spatial non-overlap rule or replace BDD-04's visual labeling requirement. The abstract add operation in [formal/README.md](formal/README.md) rejects identity collisions without changing either set. This rejection behavior is a model assumption, not a new public application API. The executable [SMT-LIB model](formal/feature-separation.smt2) was verified with Z3 for four abstract identities; the [solver output](formal/verification-output.txt) records the checks and a negative-control counterexample. The finite result does not establish correctness of the full implementation.
