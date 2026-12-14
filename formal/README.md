# Formalizing FR-13

## 1. Candidate selection

Reviewed spec.md, Functional Requirements and Domain and workflow rules.

| Candidate | Entities | Ambiguity |
| --- | --- | --- |
| FR-13: Keep existing map features separate from simulation additions. | MapDataset, GeographicFeature, SimulatedBuilding, identity sets | Does separation mean identity, spatial position, rendering, or storage? |
| FR-15: Supply a default display height and mark missing heights estimated. | ExistingBuilding, height, estimated flag | Whether invalid, zero, or missing values are equivalent. |
| FR-17: Report failure without presenting partial results as completed, and allow another attempt. | SimulationScenario, workflow state, error and publication | What counts as completion or a retry, and what happens to partial data? |
| US-07 / Rule-04: Selecting a year reuses an already completed scenario. | SimulationScenario, ScenarioYear, selected year | Whether an unavailable year changes the selection or causes a new run. |

Selected FR-13 [G4]: “The system shall keep existing map features separate from features added by the simulation.” NFR-01 reinforces the preservation of imported identities and provenance, and distinct simulated identities. This model explores identity separation rather than physical spatial overlap or the visual labeling of BDD-04.

## 2. Formal model

Executable language: SMT-LIB 2 (quantifier-free bit vectors), checked with Z3. The four bits represent four abstract feature identities, not building counts. A set contains an identity when its bit is 1. The invariant is:

**Existing ∩ Simulated = ∅**

The initial state contains no simulated identities. An add operation accepts exactly one unused identity, inserts it into the simulated set, and keeps the imported set unchanged. A collision or duplicate is rejected and both sets remain unchanged.

Assumptions and scope:

- Model one active scenario and one addition at a time. The loaded baseline is fixed during these operations.
- Interpret separation as disjoint identity sets. NFR-01 supports this interpretation, but FR-13 alone does not specify an identity representation.
- Treat duplicates and imported-ID collisions as rejected insertion requests, without mutation. The English requirement does not prescribe this error-handling policy or a public add API. This is an abstract model operation, not a new application interface.
- Use four abstract identities for a finite verification scope. No specific real feature IDs, geometry, time interval, persistence, visual labeling, or concurrency is modeled.
- Initial state means after map import and before growth generation. No simulated features exist yet.

## 3. Z-style counterpart

The following is a set-based rendering using the Z conventions studied in class. It describes the same behavior; it is supplied for reading and review, not claimed to have been checked by a Z type checker. The executed artifact is feature-separation.smt2.

```text
-- Domain Model: abstract identity of a geographic feature.
[FEATUREID]
-- Assumption: report whether an abstract add was accepted.
REPORT ::= accepted | rejected

-- FR-13: the two sets of identities are disjoint.
-- NFR-01: existing identities are tracked separately.
FeatureState
    existing, simulated : ℙ FEATUREID
    ──────────────────────────────────
    existing ∩ simulated = ∅

-- Domain Model: before generation, no simulated features exist.
Init
    FeatureState′
    ──────────────────────────────────
    simulated′ = ∅
    -- existing′ is the imported baseline, unconstrained here.

-- FR-13 / NFR-01: a fresh identity may be added.
AddFresh
    Δ FeatureState
    id? : FEATUREID
    report! : REPORT
    ──────────────────────────────────
    id? ∉ existing ∪ simulated
    existing′ = existing
    simulated′ = simulated ∪ {id?}
    report! = accepted

-- Assumption: a collision rejects the request and preserves state.
AddCollision
    Ξ FeatureState
    id? : FEATUREID
    report! : REPORT
    ──────────────────────────────────
    id? ∈ existing ∪ simulated
    report! = rejected

-- Total operation over valid states and a single FEATUREID input.
AddFeature == AddFresh ∨ AddCollision
```

The executable encoding also rejects a malformed bit mask (zero or multiple bits); the Z input type already restricts the request to a single FEATUREID. The initial schema deliberately leaves existing′ unconstrained because the baseline is supplied by import. No time interval is relevant.

## 4. Run and results

Install Z3 if needed (on macOS: brew install z3), then from the repository root:

```sh
z3 formal/feature-separation.smt2
```

The current environment has the Z3 4.13.3.0 shared library, not the CLI. The file was actually evaluated with Z3_eval_smtlib2_string through Python ctypes. See verification-output.txt for the exact solver output. No CafeOBJ, Alloy or Z analyzer was available.

| Check | Expected | Actual |
| --- | --- | --- |
| C01 Initial example | SAT | SAT |
| C02 Fresh addition | SAT | SAT |
| C03 Imported ID accepted | UNSAT | UNSAT |
| C04 Duplicate simulated ID accepted | UNSAT | UNSAT |
| C05 Initial invariant counterexample | UNSAT | UNSAT |
| C06 Invariant preservation counterexample | UNSAT | UNSAT |
| C07 Baseline mutation counterexample | UNSAT | UNSAT |
| C08 Rejected operation mutation counterexample | UNSAT | UNSAT |
| C09 Unguarded addition counterexample | SAT | SAT |

SAT means a satisfying example exists; UNSAT means none exists in the encoded finite model. C09 finds an actual counterexample: existing=0x8, simulated=0x6 and requested identity=0x8. An unguarded addition would put the imported identity into both sets. All nine results match expectations. This negative control tests that the verification can detect the modeled defect.

## 5. Lessons and limitations

The English phrase “keep separate” required a precise definition. The invariant and guarded insertion clarify identity separation, while BDD-04 still covers visible distinctions. The formal operation is an abstraction of identity allocation, not a replacement for runScenario. The guard rejects duplicate requests at the model boundary; an implementation could instead allocate a different fresh ID.

No change to the functional scope is necessary: FR-13 and NFR-01 already support the invariant. The clarification in spec.md explicitly connects the model to these requirements. The solver establishes properties of the four-identity model, not the full JavaScript implementation, real datasets, geometric overlap, or correctness for arbitrary numbers of identities. The companion Z notation was manually reviewed, not tool-checked. AI helped compare candidates, translate the invariant into a model, identify assumptions and design counterexample checks; actual solver results were recorded separately.
