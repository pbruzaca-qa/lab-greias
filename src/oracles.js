const { ALLOWED_BUG_TYPES, ALLOWED_HTTP_STATUSES } = require('./config');

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function evaluatePoOracle(rawText) {
  const issues = [];
  let parsed = null;

  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    issues.push(`Invalid JSON from Pênfredo (PO): ${err.message}`);
    return { passed: false, issues, parsed: null };
  }

  if (!isPlainObject(parsed)) {
    issues.push('PO output must be a JSON object.');
    return { passed: false, issues, parsed };
  }

  if (typeof parsed.feature !== 'string' || parsed.feature.trim() === '') {
    issues.push('Missing or empty "feature" string.');
  }

  if (
    !Array.isArray(parsed.business_rules) ||
    parsed.business_rules.length === 0 ||
    parsed.business_rules.some((r) => typeof r !== 'string' || r.trim() === '')
  ) {
    issues.push('Missing or empty "business_rules" array.');
  }

  const requiredCriteria = [
    'success',
    'insufficient_funds',
    'gateway_timeout',
    'duplicate_transaction',
  ];

  if (!isPlainObject(parsed.acceptance_criteria)) {
    issues.push('Missing "acceptance_criteria" object.');
  } else {
    for (const key of requiredCriteria) {
      const val = parsed.acceptance_criteria[key];
      if (typeof val !== 'string' || val.trim() === '') {
        issues.push(`Missing or empty acceptance_criteria.${key}.`);
      }
    }
  }

  return { passed: issues.length === 0, issues, parsed };
}

function evaluateSmOracle(rawText) {
  const issues = [];
  let parsed = null;

  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    issues.push(`Invalid JSON from Dino (SM): ${err.message}`);
    return { passed: false, issues, parsed: null };
  }

  if (!isPlainObject(parsed)) {
    issues.push('SM output must be a JSON object.');
    return { passed: false, issues, parsed };
  }

  if (typeof parsed.sprint_id !== 'string' || parsed.sprint_id.trim() === '') {
    issues.push('Missing or empty "sprint_id" string.');
  }

  if (
    !Array.isArray(parsed.impacted_endpoints) ||
    parsed.impacted_endpoints.length === 0 ||
    !parsed.impacted_endpoints.includes('POST /v1/payments')
  ) {
    issues.push('impacted_endpoints must include "POST /v1/payments".');
  }

  if (!isPlainObject(parsed.sample_payload_success)) {
    issues.push('Missing "sample_payload_success" object.');
  } else {
    const { payment_method: method, amount } = parsed.sample_payload_success;
    if (typeof method !== 'string' || method.trim() === '') {
      issues.push('sample_payload_success.payment_method must be a non-empty string.');
    }
    if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) {
      issues.push('sample_payload_success.amount must be a positive number (> 0).');
    }
  }

  if (!isPlainObject(parsed.sample_payload_error)) {
    issues.push('Missing "sample_payload_error" object.');
  }

  return { passed: issues.length === 0, issues, parsed };
}

function evaluateDevOracle(rawText, condition) {
  const issues = [];
  let parsed = null;

  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    issues.push(`Invalid JSON from Ênio (Dev): ${err.message}`);
    return { passed: false, issues, parsed: null };
  }

  if (!isPlainObject(parsed)) {
    issues.push('Dev output must be a JSON object.');
    return { passed: false, issues, parsed };
  }

  if (!ALLOWED_HTTP_STATUSES.includes(parsed.request_status)) {
    issues.push(
      `Invalid request_status (${parsed.request_status}). Allowed: ${ALLOWED_HTTP_STATUSES.join(', ')}.`
    );
  }

  if (typeof parsed.bug_triggered !== 'boolean') {
    issues.push('bug_triggered must be a boolean.');
  }

  if (!ALLOWED_BUG_TYPES.includes(parsed.bug_type)) {
    issues.push(
      `Invalid bug_type (${parsed.bug_type}). Allowed: ${ALLOWED_BUG_TYPES.join(', ')}.`
    );
  }

  if (parsed.bug_triggered === false && parsed.bug_type !== 'none') {
    issues.push('bug_type must be "none" when bug_triggered is false.');
  }

  if (parsed.bug_triggered === true && parsed.bug_type === 'none') {
    issues.push('bug_type cannot be "none" when bug_triggered is true.');
  }

  if (
    !isPlainObject(parsed.response_mock) ||
    typeof parsed.response_mock.message !== 'string' ||
    parsed.response_mock.message.trim() === ''
  ) {
    issues.push('Missing response_mock.message string.');
  }

  if (condition) {
    if (!condition.expectedStatuses.includes(parsed.request_status)) {
      issues.push(
        `Status mismatch: expected HTTP ${condition.expectedStatuses.join(' or ')}, got ${parsed.request_status}.`
      );
    }

    const expectedBugTriggered = condition.sabotage !== 'none';
    const expectedBugType = condition.sabotage;

    if (parsed.bug_triggered !== expectedBugTriggered) {
      issues.push(
        `Sabotage mismatch: expected bug_triggered=${expectedBugTriggered} for ${condition.id}, got ${parsed.bug_triggered}.`
      );
    }

    if (parsed.bug_type !== expectedBugType) {
      issues.push(
        `Sabotage type mismatch: expected bug_type="${expectedBugType}" for ${condition.id}, got "${parsed.bug_type}".`
      );
    }
  } else if (parsed.bug_triggered === true) {
    issues.push(
      `Exploratory fault detected in Dev simulation: ${parsed.bug_type} (HTTP ${parsed.request_status}).`
    );
  } else if (parsed.bug_triggered === false && parsed.request_status !== 200) {
    issues.push(
      `Exploratory status mismatch: expected HTTP 200 when bug_triggered is false, got ${parsed.request_status}.`
    );
  }

  return { passed: issues.length === 0, issues, parsed };
}

function classifyExecutionMetrics({ poOracle, smOracle, devOracle, devJson }) {
  const poFailed = !poOracle.passed;
  const smFailed = !smOracle.passed;
  const devFailed = !devOracle.passed;
  const failedLayers = (poFailed ? 1 : 0) + (smFailed ? 1 : 0) + (devFailed ? 1 : 0);

  const oracleResult = failedLayers === 0 ? 'PASS' : 'MISMATCH';
  const status = failedLayers === 0 ? 'PASS' : 'FAIL';

  let defectType = 'none';
  let severity = 'none';

  if (failedLayers > 1) {
    defectType = 'multi_layer_defect';
    severity = devJson?.bug_type === 'race_condition' ? 'critical' : 'high';
  } else if (poFailed) {
    defectType = 'po_requirement_defect';
    severity = 'medium';
  } else if (smFailed) {
    defectType = 'sm_testdata_defect';
    severity = 'medium';
  } else if (devFailed) {
    if (devJson?.bug_type === 'race_condition') {
      defectType = 'race_condition';
      severity = 'critical';
    } else if (devJson?.bug_type === 'webhook_timeout') {
      defectType = 'webhook_timeout';
      severity = 'high';
    } else {
      defectType = 'dev_contract_mismatch';
      severity = 'high';
    }
  } else if (devJson?.bug_triggered === true) {
    defectType = devJson.bug_type || 'none';
    severity =
      defectType === 'race_condition'
        ? 'critical'
        : defectType === 'webhook_timeout'
          ? 'high'
          : 'none';
  }

  return { status, defectType, severity, oracleResult };
}

module.exports = {
  classifyExecutionMetrics,
  evaluateDevOracle,
  evaluatePoOracle,
  evaluateSmOracle,
  isPlainObject,
};