# Lab Gréias — Multi-Agent QA Simulation Orchestrator

🌐 **Language:** English | [Português (Brasil)](./README.pt-BR.md)

[![CI](https://github.com/pbruzaca-qa/lab-greias/actions/workflows/ci.yml/badge.svg)](https://github.com/pbruzaca-qa/lab-greias/actions/workflows/ci.yml)

> Educational QA laboratory. All personas, payment flows, payloads, and defect simulations are 100% fictional.

A Node.js CLI orchestrator (`v1.3.0`) that simulates a multi-role fintech software delivery loop using three AI agents (**Pênfredo**, **Dino**, and **Ênio**), an automated JavaScript **Test Oracle**, Shift-Left fault injection, Google Sheets telemetry logging (`A:O`), incremental Markdown evidence generation, native `node:test` unit tests, GitHub Actions CI, and an interactive **Looker Studio** observability dashboard.

**Live Telemetry Dashboard:** [Lab Gréias — Multi-Agent QA & Test Oracle (Looker Studio)](https://datastudio.google.com/s/tE15i_iLrFY)

[![Lab Gréias — Multi-Agent QA & Test Oracle Dashboard](docs/assets/looker-studio-dashboard.png)](https://datastudio.google.com/s/tE15i_iLrFY)

*Click the dashboard preview above to open the interactive Looker Studio report (filters, cross-filtering, and clickable GitHub evidence links).*

---

## Context & Portfolio Narrative (Lab Gréias → GRÉIAS Fintech)

**Lab Gréias** (originally bootstrapped on Android/Termux as *Kinetic Orchestrator* before moving to Windows/Node.js) serves as **Phase 1** of a structured QA engineering practice environment:

1. **Phase 1 — `lab-greias` (This Repository):** Focuses on SDLC process modeling, requirement and test-data validation, Shift-Left defect injection, automated JSON/HTTP contract assertions (Test Oracle), telemetry visualization, and strict QA triage separating controlled fault injections from unintended defects (`BUG-PAY-001` and upstream PO/SM contract mismatches).
2. **Phase 2 — [`greias-fintech-qa`](https://github.com/pbruzaca-qa/greias-fintech-qa) ([Live App](https://greias-fintech-qa.vercel.app)):** Instead of building a minimal local Express mock, the simulated fintech SUT evolved into a full-stack digital bank (Next.js, 13 REST endpoints, integer-cents ledger, Chaos Monkey, and Newman/Playwright/k6 CI pipelines).

Both repositories share the same mythological universe (the three Graeae — **Pênfredo**, **Dino**, and **Ênio** — and **Perseu**), while remaining **100% independent** in code and runtime execution.

---

## Verified Campaign Telemetry (`GREIAS-LAB-S01`, Executed on `v1.1.0`, `2026-11-27` to `2026-12-05`)

> **Version Transparency Note:** The official telemetry dataset below refers to the **`GREIAS-LAB-S01`** campaign executed on `v1.1.0`. The orchestrator engine is now on **`v1.3.0`** (internal modularization, environment-configured sheet tabs, CI/CD, and bilingual documentation) with **100% compatibility** with the `A:O` schema and Looker Studio dashboard.

Across the standardized `GREIAS-LAB-S01` campaign (`Lab-Greias` sheet, `100` verified runs: `55` deterministic across `PAY-001`–`PAY-011` and `45` exploratory Shift-Left runs), the **Test Oracle** and **Looker Studio** dashboard recorded:

| Metric | Value | Notes |
| --- | --- | --- |
| **Total Verified Runs** | `100` | `55` deterministic (`5` runs × `11` scenarios) + `45` exploratory |
| **Oracle Pass Rate** | `59%` | `59 PASS` (`43` deterministic + `16` exploratory) |
| **Oracle Mismatches** | `41` | `12` deterministic + `29` exploratory |
| **Injected Faults (`Bug Triggered? = Yes`)** | `23` | Controlled `PAY-003`/`PAY-004` + exploratory fault injections |
| **Critical Defects** | `10` | Unhandled concurrency / multi-layer failures (`race_condition`) |

### Key QA Findings from the Campaign
- **HTTP `200` ≠ Valid Behavior:** Nearly half of all `HTTP 200` responses in the campaign were flagged as `MISMATCH` by the independent Test Oracle (e.g., `PAY-004` returning `200` without concurrency/idempotency locking, or upstream PO/SM contract omissions that still produced a `200` from the simulated Dev).
- **Controlled Fault vs. Real Defect:** `PAY-003` (`webhook_timeout`) returned `HTTP 504` and scored `5/5 PASS` because the failure was gracefully handled according to contract, whereas `PAY-004` (`race_condition`) failed `5/5 MISMATCH` (`HTTP 200` false success, `severity: critical`).
- **Defect Type Distribution (across `46` defect-classified runs: `41` `MISMATCH` + `5` handled `PAY-003` timeouts):** `po_requirement_defect` (`41.3%`), `webhook_timeout` (`21.7%`), `multi_layer_defect` (`17.4%`), `race_condition` (`10.9%`), and `sm_testdata_defect` (`8.7%`).

### Evidence & Audit Structure (`100` Runs vs. `32` Markdown Files)
For audit clarity, note the distinction between **individual executions** and **evidence files** in [`docs/evidence/`](./docs/evidence):
- **CLI Batch Grouping:** `saveEvidenceReport` writes **one Markdown file per CLI invocation** (`run-<timestamp>_<target>.md`). Batch runs such as `all`, `PAY-006..PAY-011`, `exploratory_x16`, and `exploratory_x17` group multiple individual `run_id` entries inside a single `.md` report.
- **Sheets vs. Evidence Files:** The `100` verified runs in Google Sheets and Looker Studio link directly to `23` single/batch `.md` files covering the `2026-11-27`–`2026-12-05` campaign (including `run-2026-11-30T22-57-49_exploratory_x9.md`, transparently reconstructed from Sheets telemetry after batch interruption prior to `saveEvidenceReport`). Across [`docs/evidence/`](./docs/evidence) (`32` `.md` files total, plus `.gitkeep`), the repository also preserves pre-`v1.1` / supplementary runs and runtime/quota `ERROR` entries that `runAgents` intentionally keeps out of `saveToSheets`.

---

## Multi-Agent & Test Oracle Architecture (`v1.3.0`)

Each execution (`index.js` + `src/` modules, `v1.3.0`) coordinates three sequential agent turns using dedicated **Gemini 3** models via the official `@google/genai` SDK:

| Agent | Role | System Prompt | Default Model | Exploratory Fault Margin |
| --- | --- | --- | --- | --- |
| **Pênfredo** | Product Owner (PO) | `prompts/penfredo_po.txt` | `gemini-3.1-flash-lite` | `15%` (omits business rules or required acceptance criteria) |
| **Dino** | Scrum Master & Test Data (SM) | `prompts/dino_sm.txt` | `gemini-3.5-flash-lite` | `15%` (wrong impacted endpoint or invalid success payload) |
| **Ênio** | Simulated Backend Developer | `prompts/enio_dev.txt` | `gemini-3.6-flash` | `15%` (`race_condition` or `webhook_timeout` injection) |

### Key Capabilities
- **Deterministic Suite Mode (`PAY-001` to `PAY-011`):** Disables intentional fault injection for Pênfredo and Dino (`FAULT_INJECTION: DISABLED`) and directs Ênio to simulate exact Pix payment scenarios (`200`, `400`, `404`, `409`, `422`, `500`, `504`), while relying on the independent Test Oracles to catch spontaneous LLM contract deviations (such as deterministic `po_requirement_defect` mismatches).
- **Exploratory Shift-Left Mode (`node index.js` / `exploratory:N`):** Independently rolls `EXPLORATORY_FAULT_RATE = 0.15` across Pênfredo, Dino, and Ênio so QA can detect requirement, test-data, and code defects.
- **Hardened JS Test Oracles (`evaluatePoOracle`, `evaluateSmOracle`, `evaluateDevOracle`):** Run deterministic local assertions (zero extra LLM tokens) validating JSON syntax, mandatory keys, field types, `ALLOWED_HTTP_STATUSES`, `ALLOWED_BUG_TYPES`, `bug_triggered`/`bug_type` consistency, `response_mock.message`, deterministic `condition.sabotage` matching, and strict `HTTP 200` verification when `bug_triggered === false` in exploratory mode.
- **CLI Batching, Pacing & Batch Guard (`parseExploratoryTarget`, `resolveConditions`, `parseCliArgs`):** `parseExploratoryTarget` accepts `exploratory` and `exploratory:N` (`N > 0`), while `resolveConditions` resolves single IDs, ranges (`PAY-006..PAY-011`), comma-separated lists (`PAY-004,PAY-009`), and `all`. Runs are spaced by `intervalSec` (default `60s`; `65s` used operationally), and `MAX_BATCH_RUNS` (default `19` — keeping a `1`-call safety margin below the `20 RPD` Free Tier ceiling, configurable via `.env`) blocks oversized batches unless `--force` is passed.
- **Incremental Evidence Persistence & Environment-Safe Sheets Logging (`A:O`):** Uses `America/Sao_Paulo` timestamps (`YYYY-MM-DD HH:mm:ss`), deterministic `run_id` (`RUN-YYYYMMDD-HHmmss-XX`), metric classification (`status`, `oracle_result`, `defect_type`, `severity`), and precomputed `evidence_link` URLs. `saveEvidenceReport` updates the `.md` file incrementally after every run in the loop so interrupted batches never orphan Sheets links, `runAgents` skips `saveToSheets` on API runtime/quota errors, and `GOOGLE_SHEETS_TAB_NAME` isolates staging/test runs from the production `Lab-Greias` tab.

### What Improved in `v1.3.0`
- **Clean `src/` Modularization:** Split the monolithic `index.js` into focused modules (`src/config.js`, `src/oracles.js`, `src/reporters.js`, `src/sheets.js`, `src/agents.js`, `src/cli.js`) while keeping `index.js` backwards-compatible for CLI and unit tests.
- **Twelve-Factor Sheet Tab Configuration (`GOOGLE_SHEETS_TAB_NAME`):** Added `GOOGLE_SHEETS_TAB_NAME` with safe fallback to `'Lab-Greias'` (`src/sheets.js`), enabling isolated validation runs (e.g., `Testes-v1.3`) without polluting the Looker Studio production tab.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Automated `npm run check` (covering `index.js`, `src/*.js`, and `tests/oracle.test.js`) and offline `npm test` on every push and pull request.
- **Bilingual Documentation (`README.pt-BR.md`):** Added a full Portuguese (Brazil) README linked from the top of the repository.

<details>
<summary>Previous Release Highlights (<code>v1.2.0</code>)</summary>

- **Stronger `evaluateDevOracle`:** Added deterministic `condition.sabotage` cross-checking (`bug_triggered` + `bug_type`) and exploratory nominal `HTTP 200` enforcement when `bug_triggered === false`.
- **Crash-Safe Evidence Writing:** Moved `saveEvidenceReport` inside the execution loop so every persisted run is immediately written to disk.
- **Programmatic Batch Guard:** Added `MAX_BATCH_RUNS` (`19` default) and `--force` CLI flag via `parseCliArgs`.
- **Zero-Token Unit Test Suite (`tests/oracle.test.js`):** Added `8` offline unit tests using Node's native `node:test` runner and reinforced string-type rules in `prompts/penfredo_po.txt`.

</details>

---

## Prerequisites

- **Node.js** (tested on `v24.21.0` LTS)
- **Google AI Studio API Key** (`GEMINI_API_KEY`)
- **Google Cloud Service Account** (`credentials.json` in project root) + target Spreadsheet ID (`GOOGLE_SHEETS_SPREADSHEET_ID`) for Google Sheets persistence *(optional: if omitted, local execution, unit tests, and `docs/evidence/` reports still work)*

---

## Quick Start

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/pbruzaca-qa/lab-greias.git
   cd lab-greias
   npm install
   ```
   *(On Windows PowerShell, use `npm.cmd install`.)*

2. **Configure environment variables (`.env`):**
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GOOGLE_SHEETS_SPREADSHEET_ID=your_google_sheet_id_here

   # Optional target sheet tab override (defaults to 'Lab-Greias'):
   # Use a staging tab (e.g., Testes-v1.3) when validating locally so Looker Studio data stays clean.
   # GOOGLE_SHEETS_TAB_NAME=Lab-Greias

   # Optional per-agent, model, batch-guard, or evidence overrides:
   # PO_MODEL=gemini-3.1-flash-lite
   # SM_MODEL=gemini-3.5-flash-lite
   # DEV_MODEL=gemini-3.6-flash
   # GEMINI_MODEL=gemini-3-flash-preview
   # MAX_BATCH_RUNS=19
   # EVIDENCE_BASE_URL=https://github.com/pbruzaca-qa/lab-greias/blob/main/docs/evidence
   ```

3. **Place your Google Service Account key** as `credentials.json` in the project root (both `.env` and `credentials.json` are excluded by `.gitignore`).

4. **Verify syntax and run offline Oracle unit tests (zero API quota spent):**
   ```bash
   npm run check
   npm test
   ```
   *(On Windows PowerShell, use `npm.cmd run check` and `npm.cmd test`.)*

---

## Usage Examples

- **Single exploratory Shift-Left run (`15%` fault margin per agent):**
  ```bash
  node index.js
  ```
- **Batch exploratory runs (`8` runs with `65s` pacing):**
  ```bash
  node index.js exploratory:8 65
  ```
- **Override `MAX_BATCH_RUNS` guard intentionally (`--force`):**
  ```bash
  node index.js exploratory:25 65 --force
  ```
- **Single deterministic scenario (`PAY-001` to `PAY-011`):**
  ```bash
  node index.js PAY-004
  ```
- **Range batch with `65s` pacing between runs:**
  ```bash
  node index.js PAY-006..PAY-011 65
  ```
- **Custom list of scenarios:**
  ```bash
  node index.js PAY-004,PAY-009 65
  ```
- **Full deterministic suite (`PAY-001` through `PAY-011`):**
  ```bash
  node index.js all 65
  ```

---

## Repository Structure & QA Artifacts

- [`index.js`](./index.js) — Thin CLI entrypoint and backwards-compatible public module exports (`v1.3.0`)
- [`src/`](./src) — Modular orchestrator core:
  - [`src/config.js`](./src/config.js) — Project root path, Gemini model mapping, `CONDITIONS` matrix, and runtime constants
  - [`src/oracles.js`](./src/oracles.js) — Deterministic JS Test Oracles and `classifyExecutionMetrics`
  - [`src/reporters.js`](./src/reporters.js) — São Paulo timestamping, `run_id` builder, and incremental Markdown evidence writer
  - [`src/sheets.js`](./src/sheets.js) — Google Sheets `A:O` append client with `GOOGLE_SHEETS_TAB_NAME` isolation
  - [`src/agents.js`](./src/agents.js) — Multi-agent sequential pipeline (`Pênfredo → Dino → Ênio`)
  - [`src/cli.js`](./src/cli.js) — CLI argument parsers, batch guard, and suite loop
- [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) — GitHub Actions CI running syntax checks and offline tests
- [`tests/oracle.test.js`](./tests/oracle.test.js) — Offline unit tests (`node:test`) covering all Oracles, metric classification, CLI parsers, incremental evidence persistence, and Sheets tab configuration
- [`prompts/`](./prompts) — Agent system prompts (`penfredo_po.txt`, `dino_sm.txt`, `enio_dev.txt`)
- [`docs/test-cases/test-cases-catalog.md`](./docs/test-cases/test-cases-catalog.md) — Traceable matrix (`PAY-001`–`PAY-011`), exploratory rules, and `v1.1.0` `100`-run campaign results
- [`docs/bugs/bugs-log.md`](./docs/bugs/bugs-log.md) — Central QA audit log separating controlled faults from `BUG-PAY-001` and Test Oracle catches
- [`docs/bugs/BUG-PAY-001.md`](./docs/bugs/BUG-PAY-001.md) — Detailed defect report for concurrency failure under `race_condition`
- [`docs/evidence/`](./docs/evidence) — Generated Markdown execution & Test Oracle evidence reports (`32` `.md` files) linked directly from the Looker Studio dashboard
- [`docs/assets/looker-studio-dashboard.png`](./docs/assets/looker-studio-dashboard.png) — Preview snapshot of the live [Looker Studio Telemetry Dashboard](https://datastudio.google.com/s/tE15i_iLrFY)

---

## License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)** — see [`LICENSE`](./LICENSE) for details.