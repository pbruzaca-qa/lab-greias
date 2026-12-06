const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');
const { AGENT_MODELS, EXPLORATORY_FAULT_RATE, ROOT_DIR } = require('./config');
const {
  classifyExecutionMetrics,
  evaluateDevOracle,
  evaluatePoOracle,
  evaluateSmOracle,
} = require('./oracles');
const { formatSaoPauloTimestamp } = require('./reporters');
const { saveToSheets } = require('./sheets');

async function runAgents(condition, meta) {
  const now = new Date();
  const timestamp = formatSaoPauloTimestamp(now);
  const runId = meta.runId;
  const evidenceLink = meta.evidenceLink;
  const isExploratory = !condition;
  const caseId = condition ? condition.id : 'EXPLORATORY';
  const executionMode = isExploratory ? 'exploratory' : 'deterministic';

  const faultRolls = isExploratory
    ? {
        po: Math.random() < EXPLORATORY_FAULT_RATE,
        sm: Math.random() < EXPLORATORY_FAULT_RATE,
        dev:
          Math.random() < EXPLORATORY_FAULT_RATE
            ? Math.random() < 0.5
              ? 'race_condition'
              : 'webhook_timeout'
            : 'none',
      }
    : { po: false, sm: false, dev: 'none' };

  const poFaultDirective = `\n\nFAULT_INJECTION: ${faultRolls.po ? 'ENABLED' : 'DISABLED'}`;
  const smFaultDirective = `\n\nFAULT_INJECTION: ${faultRolls.sm ? 'ENABLED' : 'DISABLED'}`;

  const devDirective = condition
    ? `\n\nTEST SCENARIO ${condition.id}: ${condition.scenario}.\nInput: ${condition.input}\nSabotage: ${
        condition.sabotage === 'none'
          ? 'DISABLED (bug_triggered=false, bug_type="none")'
          : `ENABLED (bug_triggered=true, bug_type="${condition.sabotage}")`
      }.`
    : `\n\nFAULT_INJECTION: ${
        faultRolls.dev === 'none' ? 'DISABLED' : `ENABLED (type="${faultRolls.dev}")`
      }`;

  try {
    console.log(
      `🤖 Connecting via official Gemini SDK (PO: ${AGENT_MODELS.po} | SM: ${AGENT_MODELS.sm} | Dev: ${AGENT_MODELS.dev})...`
    );

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('❌ Error: GEMINI_API_KEY not found in .env file.');
      return {
        runId,
        caseId,
        mode: executionMode,
        timestamp,
        expectedStatuses: condition ? condition.expectedStatuses : null,
        observedStatus: null,
        status: 'ERROR',
        defectType: 'runtime_error',
        severity: 'critical',
        verdict: 'ERROR',
        error: 'GEMINI_API_KEY not found in .env file.',
      };
    }

    const ai = new GoogleGenAI({ apiKey });

    console.log('📂 Loading agent system prompts...');
    const promptPenfredo = fs.readFileSync(
      path.join(ROOT_DIR, 'prompts', 'penfredo_po.txt'),
      'utf8'
    );
    const promptDino = fs.readFileSync(
      path.join(ROOT_DIR, 'prompts', 'dino_sm.txt'),
      'utf8'
    );
    const promptEnio = fs.readFileSync(
      path.join(ROOT_DIR, 'prompts', 'enio_dev.txt'),
      'utf8'
    );

    // 1. Flow 1: Pênfredo (PO)
    console.log(`\n[Flow 1] Requesting specifications from Pênfredo (PO) [${AGENT_MODELS.po}]...`);
    const poResponse = await ai.models.generateContent({
      model: AGENT_MODELS.po,
      contents: `Define the requirements for instant Pix payments using a CPF key.${poFaultDirective}`,
      config: {
        systemInstruction: promptPenfredo,
        responseMimeType: 'application/json',
      },
    });
    const poText = poResponse.text;
    const poOracle = evaluatePoOracle(poText);

    // 2. Flow 2: Dino (SM)
    console.log(`\n[Flow 2] Sending PO specs to Dino (SM) for sprint planning [${AGENT_MODELS.sm}]...`);
    const smResponse = await ai.models.generateContent({
      model: AGENT_MODELS.sm,
      contents: `Based on the PO requirements JSON below, plan the sprint and generate test payloads:\n\n${poText}${smFaultDirective}`,
      config: {
        systemInstruction: promptDino,
        responseMimeType: 'application/json',
      },
    });
    const smText = smResponse.text;
    const smOracle = evaluateSmOracle(smText);

    const sprintId = smOracle.parsed?.sprint_id || 'GREIAS-LAB-S01';

    // 3. Flow 3: Ênio (Dev)
    console.log(`\n[Flow 3] Sending sprint plan to Ênio (Dev) for endpoint simulation [${AGENT_MODELS.dev}]...`);
    const devResponse = await ai.models.generateContent({
      model: AGENT_MODELS.dev,
      contents: `Based on the SM sprint plan below, simulate the endpoint behavior:\n\n${smText}${devDirective}`,
      config: {
        systemInstruction: promptEnio,
        responseMimeType: 'application/json',
      },
    });
    const devText = devResponse.text;
    console.log('\n💬 Response from Ênio (Dev):\n', devText);

    const devOracle = evaluateDevOracle(devText, condition);
    const devJson = devOracle.parsed;

    const { status, defectType, severity, oracleResult } = classifyExecutionMetrics({
      poOracle,
      smOracle,
      devOracle,
      devJson,
    });

    console.log('\n🔎 [Test Oracle Summary]');
    console.log(` Run ID: ${runId}`);
    console.log(` Pênfredo (PO): ${poOracle.passed ? 'PASS' : `MISMATCH -> ${poOracle.issues.join(' | ')}`}`);
    console.log(` Dino (SM): ${smOracle.passed ? 'PASS' : `MISMATCH -> ${smOracle.issues.join(' | ')}`}`);
    console.log(` Ênio (Dev): ${devOracle.passed ? 'PASS' : `MISMATCH -> ${devOracle.issues.join(' | ')}`}`);
    console.log(` Classification: status=${status} | defect_type=${defectType} | severity=${severity} | oracle=${oracleResult}`);

    const testReport = {
      timestamp,
      sprintId,
      feature: condition
        ? `${condition.id} | Pix Payment via CPF`
        : 'EXPLORATORY | Pix Payment via CPF',
      bugTriggered: Boolean(devJson?.bug_triggered),
      bugType: devJson?.bug_type || 'none',
      httpStatus: devJson?.request_status ?? 500,
      message: devJson?.response_mock?.message || 'Invalid or empty Dev payload',
      runId,
      scenarioId: caseId,
      executionMode,
      status,
      defectType,
      severity,
      oracleResult,
      evidenceLink,
    };

    await saveToSheets(testReport);

    return {
      runId,
      caseId,
      mode: executionMode,
      timestamp,
      expectedStatuses: condition ? condition.expectedStatuses : null,
      observedStatus: devJson?.request_status ?? null,
      status,
      defectType,
      severity,
      verdict: oracleResult,
      faultRolls,
      poOracle,
      smOracle,
      devOracle,
      rawOutputs: {
        po: poText,
        sm: smText,
        dev: devText,
      },
    };
  } catch (error) {
    console.error('❌ Error executing Lab Gréias pipeline:', error.message);
    return {
      runId,
      caseId,
      mode: executionMode,
      timestamp,
      expectedStatuses: condition ? condition.expectedStatuses : null,
      observedStatus: null,
      status: 'ERROR',
      defectType: 'runtime_error',
      severity: 'critical',
      verdict: 'ERROR',
      error: error.message,
    };
  }
}

module.exports = {
  runAgents,
};