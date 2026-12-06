const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  CONDITIONS,
  MAX_BATCH_RUNS,
  buildRunId,
  buildSheetRange,
  classifyExecutionMetrics,
  evaluateDevOracle,
  evaluatePoOracle,
  evaluateSmOracle,
  formatSaoPauloTimestamp,
  getSheetTabName,
  parseCliArgs,
  parseExploratoryTarget,
  resolveConditions,
  saveEvidenceReport,
} = require('../index.js');

const VALID_PO_JSON = JSON.stringify({
  feature: 'Pix Payment via CPF',
  business_rules: ['CPF key must contain 11 numeric digits', 'Idempotency key is mandatory'],
  acceptance_criteria: {
    success: 'Return HTTP 200 on valid Pix settlement.',
    insufficient_funds: 'Return HTTP 422 when balance is insufficient.',
    gateway_timeout: 'Return HTTP 504 on partner webhook timeout.',
    duplicate_transaction: 'Return HTTP 409 or 422 on concurrent duplicate attempt.',
  },
});

const VALID_SM_JSON = JSON.stringify({
  sprint_id: 'GREIAS-LAB-S01',
  impacted_endpoints: ['POST /v1/payments'],
  sample_payload_success: { payment_method: 'pix', amount: 100.5 },
  sample_payload_error: { payment_method: 'pix', amount: -10 },
});

test('evaluatePoOracle accepts valid PO contract and rejects missing criteria', () => {
  const ok = evaluatePoOracle(VALID_PO_JSON);
  assert.equal(ok.passed, true);
  assert.deepEqual(ok.issues, []);

  const missingKey = evaluatePoOracle(
    JSON.stringify({
      feature: 'Pix',
      business_rules: ['Rule 1'],
      acceptance_criteria: {
        success: '200',
        insufficient_funds: '422',
        gateway_timeout: '504',
      },
    })
  );
  assert.equal(missingKey.passed, false);
  assert.match(missingKey.issues[0], /duplicate_transaction/);

  const badJson = evaluatePoOracle('{not-json');
  assert.equal(badJson.passed, false);
});

test('evaluateSmOracle validates endpoint and positive success amount', () => {
  const ok = evaluateSmOracle(VALID_SM_JSON);
  assert.equal(ok.passed, true);

  const wrongEndpoint = evaluateSmOracle(
    JSON.stringify({
      sprint_id: 'GREIAS-LAB-S01',
      impacted_endpoints: ['GET /v1/wrong-endpoint'],
      sample_payload_success: { payment_method: 'pix', amount: 50 },
      sample_payload_error: {},
    })
  );
  assert.equal(wrongEndpoint.passed, false);

  const negativeAmount = evaluateSmOracle(
    JSON.stringify({
      sprint_id: 'GREIAS-LAB-S01',
      impacted_endpoints: ['POST /v1/payments'],
      sample_payload_success: { payment_method: 'pix', amount: 0 },
      sample_payload_error: {},
    })
  );
  assert.equal(negativeAmount.passed, false);
});

test('evaluateDevOracle enforces deterministic status AND sabotage flags', () => {
  const pay001 = CONDITIONS.find((c) => c.id === 'PAY-001');
  const pay003 = CONDITIONS.find((c) => c.id === 'PAY-003');
  const pay004 = CONDITIONS.find((c) => c.id === 'PAY-004');

  const ok001 = evaluateDevOracle(
    JSON.stringify({
      request_status: 200,
      bug_triggered: false,
      bug_type: 'none',
      response_mock: { transaction_id: 'tx-1', message: 'Payment processed.' },
    }),
    pay001
  );
  assert.equal(ok001.passed, true);

  const ok003 = evaluateDevOracle(
    JSON.stringify({
      request_status: 504,
      bug_triggered: true,
      bug_type: 'webhook_timeout',
      response_mock: { transaction_id: 'tx-3', message: 'Webhook timed out.' },
    }),
    pay003
  );
  assert.equal(ok003.passed, true);

  const ignoredSabotage003 = evaluateDevOracle(
    JSON.stringify({
      request_status: 504,
      bug_triggered: false,
      bug_type: 'none',
      response_mock: { transaction_id: 'tx-3b', message: 'Timeout.' },
    }),
    pay003
  );
  assert.equal(ignoredSabotage003.passed, false);
  assert.ok(ignoredSabotage003.issues.some((i) => i.includes('Sabotage mismatch')));
  assert.ok(ignoredSabotage003.issues.some((i) => i.includes('Sabotage type mismatch')));

  const falseSuccess004 = evaluateDevOracle(
    JSON.stringify({
      request_status: 200,
      bug_triggered: true,
      bug_type: 'race_condition',
      response_mock: { transaction_id: 'tx-4', message: 'Processed without lock.' },
    }),
    pay004
  );
  assert.equal(falseSuccess004.passed, false);
  assert.ok(falseSuccess004.issues.some((i) => i.includes('Status mismatch')));
});

test('evaluateDevOracle exploratory mode requires HTTP 200 when bug_triggered is false', () => {
  const okExploratory = evaluateDevOracle(
    JSON.stringify({
      request_status: 200,
      bug_triggered: false,
      bug_type: 'none',
      response_mock: { transaction_id: 'tx-exp-1', message: 'OK' },
    }),
    null
  );
  assert.equal(okExploratory.passed, true);

  const unflagged500 = evaluateDevOracle(
    JSON.stringify({
      request_status: 500,
      bug_triggered: false,
      bug_type: 'none',
      response_mock: { transaction_id: 'tx-exp-2', message: 'Internal error' },
    }),
    null
  );
  assert.equal(unflagged500.passed, false);
  assert.match(unflagged500.issues[0], /expected HTTP 200 when bug_triggered is false/);

  const flaggedFault = evaluateDevOracle(
    JSON.stringify({
      request_status: 200,
      bug_triggered: true,
      bug_type: 'race_condition',
      response_mock: { transaction_id: 'tx-exp-3', message: 'Race condition.' },
    }),
    null
  );
  assert.equal(flaggedFault.passed, false);
});

test('classifyExecutionMetrics separates controlled faults from defects across layers', () => {
  const pass = { passed: true, issues: [] };
  const fail = { passed: false, issues: ['err'] };

  assert.deepEqual(
    classifyExecutionMetrics({
      poOracle: pass,
      smOracle: pass,
      devOracle: pass,
      devJson: { bug_triggered: true, bug_type: 'webhook_timeout' },
    }),
    { status: 'PASS', defectType: 'webhook_timeout', severity: 'high', oracleResult: 'PASS' }
  );

  assert.deepEqual(
    classifyExecutionMetrics({
      poOracle: fail,
      smOracle: pass,
      devOracle: pass,
      devJson: { bug_triggered: false, bug_type: 'none' },
    }),
    {
      status: 'FAIL',
      defectType: 'po_requirement_defect',
      severity: 'medium',
      oracleResult: 'MISMATCH',
    }
  );

  assert.deepEqual(
    classifyExecutionMetrics({
      poOracle: pass,
      smOracle: pass,
      devOracle: fail,
      devJson: { bug_triggered: false, bug_type: 'none' },
    }),
    {
      status: 'FAIL',
      defectType: 'dev_contract_mismatch',
      severity: 'high',
      oracleResult: 'MISMATCH',
    }
  );

  assert.deepEqual(
    classifyExecutionMetrics({
      poOracle: fail,
      smOracle: pass,
      devOracle: fail,
      devJson: { bug_triggered: true, bug_type: 'race_condition' },
    }),
    {
      status: 'FAIL',
      defectType: 'multi_layer_defect',
      severity: 'critical',
      oracleResult: 'MISMATCH',
    }
  );
});

test('CLI helpers parse exploratory, deterministic ranges, and --force flag', () => {
  assert.equal(parseExploratoryTarget('exploratory'), 1);
  assert.equal(parseExploratoryTarget('exploratory:8'), 8);
  assert.equal(parseExploratoryTarget('exploratory:0'), null);
  assert.equal(parseExploratoryTarget('PAY-001'), null);

  assert.equal(resolveConditions('all').length, 11);
  assert.deepEqual(
    resolveConditions('PAY-006..PAY-008').map((c) => c.id),
    ['PAY-006', 'PAY-007', 'PAY-008']
  );
  assert.deepEqual(
    resolveConditions('PAY-004,PAY-009').map((c) => c.id),
    ['PAY-004', 'PAY-009']
  );
  assert.equal(resolveConditions('PAY-008..PAY-006'), null);
  assert.equal(resolveConditions('PAY-999'), null);

  assert.deepEqual(parseCliArgs([]), { target: undefined, intervalSec: 60, force: false });
  assert.deepEqual(parseCliArgs(['exploratory:25', '65', '--force']), {
    target: 'exploratory:25',
    intervalSec: 65,
    force: true,
  });
  assert.deepEqual(parseCliArgs(['--force', 'PAY-004']), {
    target: 'PAY-004',
    intervalSec: 60,
    force: true,
  });
  assert.ok(MAX_BATCH_RUNS >= 1);
});

test('formatSaoPauloTimestamp and buildRunId follow expected formats', () => {
  const sampleDate = new Date('2026-12-05T14:32:48Z');
  assert.equal(formatSaoPauloTimestamp(sampleDate), '2026-12-05 11:32:48');
  assert.equal(buildRunId(0, sampleDate), 'RUN-20261205-113248-01');
});

test('saveEvidenceReport persists incrementally to disk', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-greias-test-'));
  try {
    const filename = 'run-test_exploratory_x2.md';
    const run1 = {
      runId: 'RUN-20261206-100000-01',
      caseId: 'EXPLORATORY',
      mode: 'exploratory',
      timestamp: '2026-12-06 10:00:00',
      expectedStatuses: null,
      observedStatus: 200,
      status: 'PASS',
      defectType: 'none',
      severity: 'none',
      verdict: 'PASS',
      faultRolls: { po: false, sm: false, dev: 'none' },
      poOracle: { passed: true, issues: [] },
      smOracle: { passed: true, issues: [] },
      devOracle: { passed: true, issues: [] },
      rawOutputs: { po: VALID_PO_JSON, sm: VALID_SM_JSON, dev: '{"request_status":200}' },
    };

    const outPath = saveEvidenceReport([run1], 'exploratory_x2', filename, tmpDir);
    assert.ok(fs.existsSync(outPath));
    const firstContent = fs.readFileSync(outPath, 'utf8');
    assert.match(firstContent, /\*\*Total runs:\*\* 1/);

    const run2 = { ...run1, runId: 'RUN-20261206-100105-02' };
    saveEvidenceReport([run1, run2], 'exploratory_x2', filename, tmpDir);
    const secondContent = fs.readFileSync(outPath, 'utf8');
    assert.match(secondContent, /\*\*Total runs:\*\* 2/);
    assert.match(secondContent, /RUN-20261206-100105-02/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('getSheetTabName and buildSheetRange use GOOGLE_SHEETS_TAB_NAME with safe fallback', () => {
  const prev = process.env.GOOGLE_SHEETS_TAB_NAME;
  try {
    delete process.env.GOOGLE_SHEETS_TAB_NAME;
    assert.equal(getSheetTabName(), 'Lab-Greias');
    assert.equal(buildSheetRange(), "'Lab-Greias'!A:O");

    process.env.GOOGLE_SHEETS_TAB_NAME = 'Testes-v1.3';
    assert.equal(getSheetTabName(), 'Testes-v1.3');
    assert.equal(buildSheetRange(), "'Testes-v1.3'!A:O");

    assert.equal(buildSheetRange("QA'Staging"), "'QA''Staging'!A:O");
  } finally {
    if (prev === undefined) {
      delete process.env.GOOGLE_SHEETS_TAB_NAME;
    } else {
      process.env.GOOGLE_SHEETS_TAB_NAME = prev;
    }
  }
});