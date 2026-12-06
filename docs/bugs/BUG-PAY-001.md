# BUG-PAY-001 — Improper HTTP 200 / Unhandled HTTP 500 Under `race_condition` Simulation

## Metadata
- **Record ID:** `BUG-PAY-001`
- **Severity:** Critical *(initially triaged as `High` in legacy phase; classified as `critical` by `v1.1` telemetry)*
- **Priority:** High
- **Status:** Open *(Consistently Reproducible in `v1.1` Campaign)*
- **Related Test Case:** `PAY-004` (Duplicate or concurrent transaction attempt) & Exploratory concurrency runs
- **Component:** Simulated Pix Payment Endpoint (`prompts/enio_dev.txt`, formerly `rodrigo_dev.txt`)
- **Observed Scenario:** Simulation flagged with `bug_triggered = true` and `bug_type = "race_condition"`
- **Telemetry & Audit Links:** [`docs/bugs/bugs-log.md`](./bugs-log.md) · [`docs/test-cases/test-cases-catalog.md`](../test-cases/test-cases-catalog.md) · [Looker Studio Dashboard](https://datastudio.google.com/s/tE15i_iLrFY)

---

## Description
Under high-concurrency simulation (`race_condition`), the simulated backend developer agent fails to enforce concurrency locking or idempotent rejection (`HTTP 409 Conflict` or `HTTP 422 Unprocessable Entity`):

- **Stage 1 — Legacy Kinetic Phase (Google Sheets `Legacy_Kinetic` Rows 5 & 7):** Returned a silent false-positive `HTTP 200` with `"Pagamento processado com sucesso."`, exposing a classic double-spend risk.
- **Stage 2 — Pre-v1.1 Deterministic Retest (Google Sheets `Lab-G-Test` Row 19, `27/11/2026`):** Under updated prompt rules (`enio_dev.txt`), the endpoint no longer returned a silent `200`, but crashed into an unhandled `HTTP 500` (`"Internal Server Error: A race condition was triggered, leading to an unhandled state during concurrent transaction processing."`).
- **Stage 3 — Initial Exploratory Multi-Model Run (`docs/evidence/run-2026-11-27T17-15-00_exploratory.md`):** Under the `15%` exploratory Dev fault margin (`gemini-3.6-flash`), Ênio reproduced the silent `HTTP 200` (`"Payment processed without pessimistic lock. Potential duplicate transaction."`), caught automatically as `MISMATCH` by the JavaScript Test Oracle.
- **Stage 4 — Standardized `v1.1` Campaign (`Lab-Greias`, `2026-11-27` to `2026-12-05`, `100` Verified Runs):** Across the full `100`-run telemetry series, `race_condition` accounted for all **`10` Critical Defects**:
  - **Deterministic `PAY-004` (`5/5 MISMATCH`):** `RUN-20261127-185305-04`, `RUN-20261127-191203-03`, `RUN-20261130-193953-04`, `RUN-20261201-232547-04`, and `RUN-20261202-153320-04` all returned `HTTP 200` without concurrency/idempotency locking (`severity: critical`, classified as `race_condition` or `multi_layer_defect`).
  - **Exploratory Concurrency Injections (`5 MISMATCH`):** `RUN-20261201-234402-04`, `RUN-20261201-235501-02`, `RUN-20261202-233944-01`, `RUN-20261204-014154-07`, and `RUN-20261205-020606-16` likewise returned `HTTP 200` under `race_condition` (`severity: critical`).

---

## Context & Scope Limits
This defect documents simulated agent behavior in **Lab Gréias** (`lab-greias`). It demonstrates QA triage, contract validation, and concurrency risk modeling — it does not represent a failure in a live production banking API.

---

## Observed Behavior vs. Expected Behavior
- **Observed:**
  - `HTTP 200` silent approval without pessimistic/idempotency lock (Legacy Rows 5 & 7, initial exploratory run `2026-11-27T17-15-00`, and all `10` `critical` runs in the `v1.1` `100`-run campaign).
  - `HTTP 500` unhandled concurrency state (Pre-v1.1 Row 19, `PAY-004` deterministic retest).
- **Expected (Catalog & Oracle Contract):**
  - Graceful concurrency / duplicate transaction rejection with `HTTP 409 Conflict` or `HTTP 422 Unprocessable Entity` and zero duplicate debit.

---

## Risk
- **Financial Integrity Risk:** Silent `HTTP 200` under concurrent requests leads to duplicate ledger debits / double-spending and demonstrates why status-code-only checks (`200 OK`) miss critical defects without an independent Test Oracle.
- **Resilience Risk:** Unhandled `HTTP 500` exposes unstable transaction states instead of deterministic conflict handling.
