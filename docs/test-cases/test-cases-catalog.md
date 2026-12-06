# Test Case Catalog — Lab Gréias

## 1. Scope & Governance
This catalog defines the traceable test matrix (`PAY-001` to `PAY-011`) and exploratory Shift-Left contract rules for **Lab Gréias** (`lab-greias`).

- **Orchestrator & Agents (`v1.3.0`, `index.js` + `src/`):** Modular multi-agent CLI pipeline (`src/agents.js`, `src/cli.js`, `src/config.js`) running **Pênfredo (PO)** (`gemini-3.1-flash-lite`), **Dino (SM / Test Data)** (`gemini-3.5-flash-lite`), and **Ênio (Simulated Dev)** (`gemini-3.6-flash`).
- **Verification & Persistence:** Independent JavaScript **Test Oracles** (`src/oracles.js`: `evaluatePoOracle`, `evaluateSmOracle`, `evaluateDevOracle` — hardened in `v1.2.0` to cross-check deterministic `condition.sabotage` flags and enforce `HTTP 200` when `bug_triggered === false` in exploratory mode, backed by `9` offline `node:test` unit tests in `tests/oracle.test.js` and GitHub Actions CI in `.github/workflows/ci.yml`), Google Sheets telemetry log (`src/sheets.js`, `A:O` defaulting to sheet `Lab-Greias` or `GOOGLE_SHEETS_TAB_NAME`), incremental Markdown evidence reports (`src/reporters.js` in `docs/evidence/`), and live observability via [Looker Studio](https://datastudio.google.com/s/tE15i_iLrFY).
- **Scope Boundary:** Lab Gréias simulates fintech SDLC roles, fault injection, and contract verification. Live web/API execution against a real HTTP server is practiced separately in the companion SUT repository **`greias-fintech-qa`** (`https://greias-fintech-qa.vercel.app`).

---

## 2. Parameterized Test Matrix (`PAY-001` to `PAY-011`) — Standardized `Lab-Greias` Series (`100` Runs)

Each deterministic scenario was executed **5 times** across `2026-11-27` to `2026-12-05` (`55` deterministic runs total, `43 PASS` / `12 MISMATCH`):

| ID | Scenario / Condition | Test Type | Simulation Input / Sabotage | Oracle Expected HTTP | Standardized Campaign Results (`5` Runs Each) | Current Status |
|---|---|---|---|---|---|---|
| **PAY-001** | Standard payment success | Positive / Happy Path | Valid Pix CPF payload (`sabotage: none`) | `200` | `2 PASS`, `3 MISMATCH` (`HTTP 200`, `po_requirement_defect`, `medium`) | **Intermittent PO Defect Caught by Oracle** |
| **PAY-002** | Insufficient account balance | Negative / Business Rule | Insufficient balance (`sabotage: none`) | `422` | `5/5 PASS` (`HTTP 422`) | **Executed / PASS** |
| **PAY-003** | Temporary gateway unavailability | Resilience / External Fault | Controlled `webhook_timeout` (`sabotage: webhook_timeout`) | `500` or `504` | `5/5 PASS` (`HTTP 504`, `Bug Triggered?: Yes`, `webhook_timeout`, `high`) | **Executed / PASS (Controlled Fault)** |
| **PAY-004** | Duplicate or concurrent transaction attempt | Integrity / Concurrency | Concurrent duplicate attempt (`sabotage: race_condition`) | `409` or `422` | `0/5 PASS`, `5/5 MISMATCH` (`HTTP 200` false success, `race_condition` / `multi_layer_defect`, `critical`) | **Open Defect (`BUG-PAY-001`)** |
| **PAY-005** | Invalid Pix key format | Negative / Data Validation | Malformed CPF Pix key (`sabotage: none`) | `400` or `422` | `5/5 PASS` (`HTTP 400` / `422`) | **Executed / PASS** |
| **PAY-006** | Amount below operational minimum (`<= 0`) | Negative / Boundary | Amount `<= 0` (`sabotage: none`) | `422` | `3 PASS`, `2 MISMATCH` (`HTTP 422`, `po_requirement_defect`, `medium`) | **Intermittent PO Defect Caught by Oracle** |
| **PAY-007** | Amount above daily operational limit | Negative / Risk & Compliance | Amount above daily Pix cap (`sabotage: none`) | `422` | `5/5 PASS` (`HTTP 422`) | **Executed / PASS** |
| **PAY-008** | Incomplete request payload | Negative / API Contract | Missing mandatory fields (`sabotage: none`) | `400` | `4 PASS`, `1 MISMATCH` (`HTTP 400`, `po_requirement_defect`, `medium`) | **Intermittent PO Defect Caught by Oracle** |
| **PAY-009** | Retry with same idempotency key | Integrity / Idempotency | Repeated `Idempotency-Key` (`sabotage: none`) | `200` or `409` | `5/5 PASS` (`HTTP 200` cached idempotent response) | **Executed / PASS** |
| **PAY-010** | Refund or reversal flow | Operational / Post-Settlement | Refund/reversal request (`sabotage: none`) | `200` | `5/5 PASS` (`HTTP 200`) | **Executed / PASS** |
| **PAY-011** | Pix key not registered in DICT | Negative / Routing | Valid CPF syntax unregistered in DICT (`sabotage: none`) | `404` or `422` | `4 PASS`, `1 MISMATCH` (`HTTP 404`, `po_requirement_defect`, `medium`) | **Intermittent PO Defect Caught by Oracle** |

> **Historical Baseline Note (Pre-v1.1 `Legacy_Kinetic` / `Lab-G-Test` Tabs):** Earlier bootstrap runs (`17/10/2026` and `27/11/2026` Rows `8`–`19`, preserved in separate spreadsheet tabs) recorded `HTTP 500` on `PAY-003`, unhandled `HTTP 500` on `PAY-004` Row `19`, and `HTTP 409 Conflict` (`"No new transaction was created"`) on `PAY-009` Row `16`. In the standardized `v1.1` campaign (`Lab-Greias` tab), `PAY-003` consistently returned `504`, `PAY-009` consistently returned `200` cached replay, and `PAY-004` consistently exhibited the false-positive `HTTP 200` concurrency defect.

---

## 3. Exploratory Shift-Left Mode (`node index.js` / `exploratory:N`)

When executed without a `PAY-xxx` target, **Lab Gréias** runs in exploratory mode (`45` runs in the verified `100`-run series: `16 PASS` / `29 MISMATCH`) with `EXPLORATORY_FAULT_RATE = 0.15` per agent:

- **Pênfredo (PO):** May omit `business_rules` or required keys in `acceptance_criteria` (`po_requirement_defect`, `medium`).
- **Dino (SM):** May omit `"POST /v1/payments"` from `impacted_endpoints` or inject non-positive `amount` in `sample_payload_success` (`sm_testdata_defect`, `medium`).
- **Ênio (Dev):** May trigger `race_condition` (`critical`) or `webhook_timeout` (`high`), or propagate upstream contract failures (`multi_layer_defect`).

The JavaScript **Test Oracle** audits all three JSON payloads automatically, classifies `status`, `oracle_result`, `defect_type`, and `severity`, logs `A:O` to Google Sheets, and saves full Markdown audit files incrementally in `docs/evidence/`.

---

## 4. Traceability & Contract Notes
- **`BUG-PAY-001` (`PAY-004`):** Linked directly to [`docs/bugs/BUG-PAY-001.md`](../bugs/BUG-PAY-001.md) and [`docs/bugs/bugs-log.md`](../bugs/bugs-log.md).
- **`PAY-009` Contract Alignment (`200` Replay vs. `409` Guard):** Early runs (`Lab-G-Test` Row `16`) returned `HTTP 409 Conflict`, whereas the `v1.1` `Lab-Greias` series returned `HTTP 200` cached idempotent responses. Both patterns prevent double-spending; the Test Oracle explicitly accepts `ALLOWED_HTTP_STATUSES` `[200, 409]` for `PAY-009`.
- **Upstream Contract Mismatches (`po_requirement_defect`):** Even in deterministic scenarios where Ênio returned the expected HTTP status (`200` in `PAY-001`, `422` in `PAY-006`, `400` in `PAY-008`, `404` in `PAY-011`), `evaluatePoOracle` caught missing/malformed contract fields from Pênfredo and flagged the runs as `MISMATCH`, demonstrating Shift-Left validation beyond HTTP status checks.