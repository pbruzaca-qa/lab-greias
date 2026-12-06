# Lab Gréias — Execution & Oracle Evidence Report

- **Reconstructed at:** 2026-12-06T00:00:00Z *(original batch timestamp: `2026-11-30T22:57:49Z`)*
- **Models:** Pênfredo=`gemini-3.1-flash-lite` | Dino=`gemini-3.5-flash-lite` | Ênio=`gemini-3.6-flash`
- **Target:** `exploratory_x9`
- **Total runs:** 2 persisted *(batch interrupted after Run 2 before `saveEvidenceReport` executed at the end of `runSuite()`)*

> **Audit Transparency Note:** During the `node index.js exploratory:9` batch started on `2026-11-30 19:57:49` (`America/Sao_Paulo`), Runs 1 and 2 completed and were persisted to Google Sheets (`Lab-Greias` tab, `A:O`) via `saveToSheets`, but the CLI batch was interrupted before reaching `saveEvidenceReport` at the end of the loop. This Markdown report was reconstructed exclusively from the verified Google Sheets telemetry records so all `100` `evidence_link` references resolve cleanly without fabricating raw JSON payloads.

## Summary

| Run | Run ID | Case / Mode | Expected HTTP | Observed HTTP | Pênfredo (PO) | Dino (SM) | Ênio (Dev) | Defect Type | Severity | Oracle Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `RUN-20261130-195749-01` | `EXPLORATORY` | 200 (free) | 200 | PASS | PASS | PASS | `none` | `none` | **PASS** |
| 2 | `RUN-20261130-195902-02` | `EXPLORATORY` | 200 (free) | 200 | PASS | PASS | PASS | `none` | `none` | **PASS** |

---

## Run 1: `EXPLORATORY` (exploratory) — `RUN-20261130-195749-01`

- **Timestamp:** `2026-11-30 19:57:49`
- **Sprint ID:** `GREIAS-LAB-S01`
- **Feature / Test Case:** `EXPLORATORY | Pix Payment via CPF`
- **Bug Triggered?:** `No` (`bug_type: none`)
- **HTTP Status:** `200`
- **Response / Error Message:** `Payment processed successfully.`
- **Status:** `PASS`
- **Defect Type:** `none`
- **Severity:** `none`
- **Oracle Verdict:** **PASS**
- **Agent Payloads:** *Raw JSON payloads were not saved to disk due to batch interruption prior to `saveEvidenceReport`.*

---

## Run 2: `EXPLORATORY` (exploratory) — `RUN-20261130-195902-02`

- **Timestamp:** `2026-11-30 19:59:02`
- **Sprint ID:** `GREIAS-LAB-S01`
- **Feature / Test Case:** `EXPLORATORY | Pix Payment via CPF`
- **Bug Triggered?:** `No` (`bug_type: none`)
- **HTTP Status:** `200`
- **Response / Error Message:** `Payment processed successfully.`
- **Status:** `PASS`
- **Defect Type:** `none`
- **Severity:** `none`
- **Oracle Verdict:** **PASS**
- **Agent Payloads:** *Raw JSON payloads were not saved to disk due to batch interruption prior to `saveEvidenceReport`.*