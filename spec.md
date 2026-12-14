# Description

MetroSim is an urban growth simulation system that uses OpenStreetMap geographic data to build a starting 3D city. Users select a city or region, configure a year range and population growth setting, generate a possible future growth scenario, and explore changes through an interactive 3D view and timeline. MetroSim distinguishes existing map features from simulated development. Its results are possible scenarios, not guaranteed predictions or official city plans.

*Draft status: The available Project 1 notes contain 15 functional requirements. The final SRS summary refers to 17 requirements and 6 original BDD scenarios, which are not available in full. The acceptance criteria below are proposed replacements for review, not transcriptions. Reconcile the draft with the final SRS and object model before submission.*

# Goals

1. **G1:** Provide a 3D starting city.
2. **G2:** Generate possible growth scenarios.
3. **G3:** Make changes easy to explore over time.
4. **G4:** Clearly identify simulated results.

# Domain Model

## Actors

- Student: explores a real city's starting layout and learns about possible growth.
- Researcher: configures time ranges and growth assumptions to study possible scenarios.
- Urban Planning Enthusiast: explores the 3D city and changes over time.
- City Planner: compares starting and future layouts and distinguishes existing and simulated development.
- OpenStreetMap: external geographic data source used by MetroSim.

## Objects

- City or Region: selected geographic area for the simulation.
- Geographic Boundary: defines the extent of the selected area.
- Node: map point with geographic coordinates.
- Way: connected nodes representing a line or area.
- Relation: grouping of related map elements.
- Tag: descriptive metadata for a map element.
- Building: building footprint and available height information; missing height is represented by an estimated display height.
- Road: geographic road feature.
- Land Area: geographic area with available land-use information.
- Starting City: 3D representation of the available geographic data.
- Growth Settings: starting year, ending year, and population growth setting.
- Simulation Scenario: possible future changes generated from the starting city and growth settings.
- Simulated Building: building added by the simulation and distinguished from existing map features.
- Simulation Year: a year within the scenario used to explore changes over time.

The object list condenses the documented Subject Facet and user stories. Exact ontology class names must be verified against the original object model.

# Functional Requirements

- **FR-001 [G1]:** As a Student, I want to select a city or region so that I can explore a real place in MetroSim.
- **FR-002 [G1]:** As a Student, I want to view a 3D model of the selected city so that I can understand its starting layout.
- **FR-003 [G2]:** As a Researcher, I want to choose a starting year and ending year so that I can study a specific period of possible growth.
- **FR-004 [G2]:** As a Researcher, I want to adjust the population growth setting so that I can try different growth assumptions.
- **FR-005 [G2]:** As a Researcher, I want to run a simulation using my chosen settings so that I can generate a possible city growth scenario.
- **FR-006 [G3]:** As an Urban Planning Enthusiast, I want to zoom, rotate, and move around the 3D city so that I can explore different parts of the city.
- **FR-007 [G3]:** As an Urban Planning Enthusiast, I want to use a timeline to switch between simulation years so that I can see how the city changes over time.
- **FR-008 [G3]:** As a City Planner, I want to compare the starting city with a selected future year so that I can see what changed in that scenario.
- **FR-009 [G4]:** As a City Planner, I want to tell existing buildings apart from simulated buildings so that I do not mistake possible development for existing development.
- **FR-010 [G4]:** As a Student, I want to see a notice that future results are only possible scenarios so that I do not confuse a simulation with a certain prediction.
- **FR-011 [G1]:** The system shall process available roads, buildings, and land-use data from OpenStreetMap for the selected area. **Why:** This creates the real-world data needed for the starting city.
- **FR-012 [G2]:** The system shall generate possible new buildings and density changes from the selected years and growth settings. **Why:** This produces the scenario requested by the user.
- **FR-013 [G4]:** The system shall keep existing map features separate from features added by the simulation. **Why:** This lets MetroSim identify which buildings are real and which are simulated.
- **FR-014 [G4]:** The system shall show OpenStreetMap attribution when displaying scenes built from its data. **Why:** This identifies the original data source.
- **FR-015 [G1]:** If a building is missing a height value, the system shall use a default display height and keep it marked as estimated. **Why:** This allows the base city to be displayed while showing that some details are estimates.

# Acceptance Criteria

The following draft Gherkin scenarios use the requirement IDs above. Valid inputs, supported year ranges, growth rate bounds, default building height, and simulation rules still require clarification before tests are implemented.

## AC-001: Select and view a starting city

**Requirements:** FR-001, FR-002, FR-011

```gherkin
Scenario: Load a selected city
  Given a city or region with available OpenStreetMap roads, buildings, and land-use data
  When the user selects that area
  Then the system processes its available geographic features
  And displays a 3D model of the selected starting city
```

## AC-002: Configure and run a growth scenario

**Requirements:** FR-003, FR-004, FR-005, FR-012

```gherkin
Scenario: Run a simulation using selected settings
  Given a starting city has been loaded
  When the user selects a valid starting year and ending year
  And sets a valid population growth setting
  And runs the simulation
  Then the system generates a possible growth scenario using those settings
  And the scenario represents possible new buildings and density changes
```

## AC-003: Explore the city and timeline

**Requirements:** FR-006, FR-007

```gherkin
Scenario: Navigate a generated scenario
  Given a growth scenario has been generated
  When the user zooms, rotates, and moves around the 3D city
  Then the view responds to those navigation actions
  When the user selects another available simulation year on the timeline
  Then the system displays the city for that year
```

## AC-004: Compare starting and future city layouts

**Requirements:** FR-008

```gherkin
Scenario: Compare a future year with the starting city
  Given a generated scenario with a selectable future year
  When the user selects that year for comparison
  Then the system presents the starting city and selected future city for comparison
  And the user can identify changes between them
```

## AC-005: Identify simulated results and source data

**Requirements:** FR-009, FR-010, FR-013, FR-014

```gherkin
Scenario: Distinguish existing and simulated development
  Given a scenario containing existing map features and simulated buildings
  When the user views the scenario
  Then existing map features remain separate from simulated features
  And existing buildings are distinguishable from simulated buildings
  And a notice explains that future results are possible scenarios
  And the OpenStreetMap-based scene displays OpenStreetMap attribution
```

## AC-006: Display buildings with missing height data

**Requirements:** FR-015

```gherkin
Scenario: Handle a missing building height
  Given the selected area contains a building with no height value
  When the system prepares the starting 3D city
  Then the building is displayed using the default display height
  And its height remains marked as estimated
```
