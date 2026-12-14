; MetroSim FR-13: imported and simulated feature identities remain separate.
; Source: spec.md / Functional Requirements / FR-13 and NFR-01.
; Assumptions: four abstract identities, encoded as bits; one active scenario;
; one addition per operation; imported identities are fixed after loading;
; a duplicate or imported identity is rejected without changing either set.
; Spatial overlap, geometry, years, UI labels and storage are outside this model.
; No time intervals are needed for this requirement.
(set-logic QF_BV)
(set-option :produce-models true)

; FR-13: no identity can belong to both sets.
(define-fun separated ((existing (_ BitVec 4)) (simulated (_ BitVec 4))) Bool
  (= (bvand existing simulated) #b0000))
; Assumption: a new feature is represented by exactly one identity bit.
(define-fun one-id ((id (_ BitVec 4))) Bool
  (and (distinct id #b0000) (= (bvand id (bvsub id #b0001)) #b0000)))
; Domain model: the baseline contains existing features before simulation.
(define-fun initial ((existing (_ BitVec 4)) (simulated (_ BitVec 4))) Bool
  (= simulated #b0000))
; FR-13 and NFR-01: accept only an unused single identity from a valid state.
(define-fun can-add ((existing (_ BitVec 4)) (simulated (_ BitVec 4)) (id (_ BitVec 4))) Bool
  (and (separated existing simulated) (one-id id)
       (= (bvand id (bvor existing simulated)) #b0000)))
; NFR-01: imported identities are unchanged by the operation.
(define-fun next-existing ((existing (_ BitVec 4))) (_ BitVec 4) existing)
; FR-13: insert an accepted identity, or leave the simulated set unchanged.
(define-fun next-simulated ((existing (_ BitVec 4)) (simulated (_ BitVec 4)) (id (_ BitVec 4))) (_ BitVec 4)
  (ite (can-add existing simulated id) (bvor simulated id) simulated))
; FR-13: arbitrary pre-state and requested identity for counterexample checks.
(declare-const e (_ BitVec 4))
(declare-const s (_ BitVec 4))
(declare-const id (_ BitVec 4))

; Domain model: a nonempty imported baseline with no simulated features is possible.
(echo "C01 initial example: expected sat")
(push 1)
(assert (and (initial e s) (= e #b0011) (separated e s)))
(check-sat)
(pop 1)
; FR-13: valid addition is accepted and preserves separation.
(echo "C02 fresh identity: expected sat")
(push 1)
(assert (and (= e #b0011) (= s #b0100) (= id #b1000)
             (can-add e s id) (= (next-simulated e s id) #b1100)))
(check-sat)
(pop 1)
; FR-13: an identity already in the imported baseline must not be accepted.
(echo "C03 imported identity accepted: expected unsat")
(push 1)
(assert (and (= e #b0011) (= s #b0100) (= id #b0001) (can-add e s id)))
(check-sat)
(pop 1)
; NFR-01: an identity already simulated must not be accepted again.
(echo "C04 duplicate simulated identity accepted: expected unsat")
(push 1)
(assert (and (= e #b0011) (= s #b0100) (= id #b0100) (can-add e s id)))
(check-sat)
(pop 1)
; FR-13: search for an initial state violating separation.
(echo "C05 initial invariant counterexample: expected unsat")
(push 1)
(assert (and (initial e s) (not (separated e s))))
(check-sat)
(pop 1)
; FR-13: search for any valid pre-state whose next state violates separation.
(echo "C06 invariant preservation counterexample: expected unsat")
(push 1)
(assert (and (separated e s) (not (separated (next-existing e) (next-simulated e s id)))))
(check-sat)
(pop 1)
; NFR-01: search for a transition that changes imported identities.
(echo "C07 baseline mutation counterexample: expected unsat")
(push 1)
(assert (distinct (next-existing e) e))
(check-sat)
(pop 1)
; Rejection assumption: search for a rejected operation that changes the state.
(echo "C08 rejected operation mutation counterexample: expected unsat")
(push 1)
(assert (and (separated e s) (not (can-add e s id))
             (or (distinct (next-existing e) e) (distinct (next-simulated e s id) s))))
(check-sat)
(pop 1)
; FR-13 negative control: removing the guard permits a collision.
(echo "C09 unguarded addition counterexample: expected sat")
(push 1)
(assert (and (separated e s) (one-id id) (not (separated e (bvor s id)))))
(check-sat)
(get-value (e s id))
(pop 1)
