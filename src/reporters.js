const fs = require('fs');
const path = require('path');
const { AGENT_MODELS, ROOT_DIR } = require('./config');

function formatSaoPauloTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

function buildRunId(index, date = new Date()) {
  const compact = formatSaoPauloTimestamp(date)
    .replace(/[-:]/g, '')
    .replace(' ', '-');
  const seq = String(index + 1).padStart(2, '0');
  return `RUN-${compact}-${seq}`;
}

function saveEvidenceReport(runResults, targetLabel, filename, evidenceDirOverride) {
  if (runResults.length === 0) return null;

  const evidenceDir = evidenceDirOverride || path.join(ROOT_DIR, 'docs', 'evidence');
  fs.mkdirSync(evidenceDir, { recursive: true });

  const filePath = path.join(evidenceDir, filename);

  const lines = [];
  lines.push(`# Lab Gréias — Execution & Oracle Evidence Report`);
  lines.push('');
  lines.push(`- **Generated at:** ${new Date().toISOString()}`);
  lines.push(
    `- **Models:** Pênfredo=\`${AGENT_MODELS.po}\` | Dino=\`${AGENT_MODELS.sm}\` | Ênio=\`${AGENT_MODELS.dev}\``
  );
  lines.push(`- **Target:** \`${targetLabel}\``);
  lines.push(`- **Total runs:** ${runResults.length}`);
  lines.push('');
  lines.push('## Summary');
  lines.push('');
  lines.push(
    '| Run | Run ID | Case / Mode | Expected HTTP | Observed HTTP | Pênfredo (PO) | Dino (SM) | Ênio (Dev) | Defect Type | Severity | Oracle Verdict |'
  );
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');

  runResults.forEach((item, idx) => {
    const expected = item.expectedStatuses ? item.expectedStatuses.join(' / ') : '200 (free)';
    const observed = item.observedStatus ?? 'ERR';
    const poStatus = item.poOracle?.passed ? 'PASS' : 'MISMATCH';
    const smStatus = item.smOracle?.passed ? 'PASS' : 'MISMATCH';
    const devStatus = item.devOracle?.passed ? 'PASS' : 'MISMATCH';
    const defectType = item.defectType || 'none';
    const severity = item.severity || 'none';
    lines.push(
      `| ${idx + 1} | \`${item.runId}\` | \`${item.caseId}\` | ${expected} | ${observed} | ${poStatus} | ${smStatus} | ${devStatus} | \`${defectType}\` | \`${severity}\` | **${item.verdict}** |`
    );
  });

  lines.push('');

  runResults.forEach((item, idx) => {
    lines.push(`---`);
    lines.push('');
    lines.push(`## Run ${idx + 1}: \`${item.caseId}\` (${item.mode}) — \`${item.runId}\``);
    lines.push('');
    lines.push(`- **Timestamp:** ${item.timestamp}`);
    lines.push(`- **Status:** ${item.status || item.verdict}`);
    lines.push(`- **Defect Type:** \`${item.defectType || 'none'}\``);
    lines.push(`- **Severity:** \`${item.severity || 'none'}\``);
    lines.push(`- **Oracle Verdict:** **${item.verdict}**`);

    if (item.error) {
      lines.push(`- **Runtime Error:** \`${item.error}\``);
      lines.push('');
      return;
    }

    lines.push(
      `- **Exploratory Fault Rolls:** PO=${item.faultRolls.po ? 'ENABLED' : 'DISABLED'}, SM=${item.faultRolls.sm ? 'ENABLED' : 'DISABLED'}, Dev=${item.faultRolls.dev}`
    );
    lines.push('');

    const allIssues = [
      ...(item.poOracle?.issues || []).map((i) => `[Pênfredo PO] ${i}`),
      ...(item.smOracle?.issues || []).map((i) => `[Dino SM] ${i}`),
      ...(item.devOracle?.issues || []).map((i) => `[Ênio Dev] ${i}`),
    ];

    if (allIssues.length > 0) {
      lines.push('### Oracle Findings');
      lines.push('');
      allIssues.forEach((issue) => lines.push(`- ${issue}`));
      lines.push('');
    }

    lines.push('### Agent Payloads');
    lines.push('');
    lines.push('**Pênfredo (PO):**');
    lines.push('```json');
    lines.push(item.rawOutputs.po || '');
    lines.push('```');
    lines.push('');
    lines.push('**Dino (SM):**');
    lines.push('```json');
    lines.push(item.rawOutputs.sm || '');
    lines.push('```');
    lines.push('');
    lines.push('**Ênio (Dev):**');
    lines.push('```json');
    lines.push(item.rawOutputs.dev || '');
    lines.push('```');
    lines.push('');
  });

  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  console.log(`📝 [Evidence] Report saved to docs/evidence/${filename} (${runResults.length} run(s))`);
  return filePath;
}

module.exports = {
  buildRunId,
  formatSaoPauloTimestamp,
  saveEvidenceReport,
};