const { CONDITIONS, EVIDENCE_BASE_URL, MAX_BATCH_RUNS } = require('./config');
const { runAgents } = require('./agents');
const { buildRunId, saveEvidenceReport } = require('./reporters');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function resolveConditions(targetArg) {
  if (!targetArg || typeof targetArg !== 'string') return null;

  const normalized = targetArg.trim().toUpperCase();
  if (normalized === 'ALL') {
    return CONDITIONS;
  }

  const selected = [];
  const seen = new Set();
  const tokens = normalized.split(',').map((t) => t.trim()).filter(Boolean);

  for (const token of tokens) {
    if (token.includes('..')) {
      const [startId, endId] = token.split('..').map((s) => s.trim());
      const startIndex = CONDITIONS.findIndex((c) => c.id === startId);
      const endIndex = CONDITIONS.findIndex((c) => c.id === endId);

      if (startIndex === -1 || endIndex === -1 || startIndex > endIndex) {
        return null;
      }

      for (let i = startIndex; i <= endIndex; i++) {
        if (!seen.has(CONDITIONS[i].id)) {
          seen.add(CONDITIONS[i].id);
          selected.push(CONDITIONS[i]);
        }
      }
    } else {
      const match = CONDITIONS.find((c) => c.id === token);
      if (!match) {
        return null;
      }
      if (!seen.has(match.id)) {
        seen.add(match.id);
        selected.push(match);
      }
    }
  }

  return selected.length > 0 ? selected : null;
}

function parseExploratoryTarget(targetArg) {
  if (!targetArg || typeof targetArg !== 'string') return null;

  const normalized = targetArg.trim().toLowerCase();
  if (normalized === 'exploratory') return 1;
  const match = normalized.match(/^exploratory:(\d+)$/);
  if (!match) return null;
  const count = Number.parseInt(match[1], 10);
  return count > 0 ? count : null;
}

function parseCliArgs(argv = process.argv.slice(2)) {
  const force = argv.includes('--force');
  const positional = argv.filter((arg) => arg !== '--force');
  const target = positional[0];
  const parsedInterval = Number.parseInt(positional[1], 10);
  const intervalSec =
    Number.isNaN(parsedInterval) || parsedInterval < 0 ? 60 : parsedInterval;

  return { target, intervalSec, force };
}

async function runSuite() {
  const { target, intervalSec, force } = parseCliArgs();
  const fileTimestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');

  const exploratoryCount = !target ? 1 : parseExploratoryTarget(target);
  if (exploratoryCount !== null) {
    if (exploratoryCount > MAX_BATCH_RUNS && !force) {
      console.error(
        `❌ Batch size (${exploratoryCount}) exceeds MAX_BATCH_RUNS (${MAX_BATCH_RUNS}). Pass "--force" to override or configure MAX_BATCH_RUNS in .env.`
      );
      process.exitCode = 1;
      return;
    }

    const targetLabel =
      exploratoryCount > 1 ? `exploratory_x${exploratoryCount}` : 'exploratory';
    const evidenceFilename = `run-${fileTimestamp}_${targetLabel}.md`;
    const evidenceLink = `${EVIDENCE_BASE_URL}/${evidenceFilename}`;

    const results = [];
    for (let i = 0; i < exploratoryCount; i++) {
      console.log(
        `\n========== [EXPLORATORY MODE] run ${i + 1}/${exploratoryCount} ==========`
      );
      const runId = buildRunId(i);
      const result = await runAgents(null, { runId, evidenceLink });
      results.push(result);
      saveEvidenceReport(results, targetLabel, evidenceFilename);

      if (i < exploratoryCount - 1) {
        console.log(`⏳ Waiting ${intervalSec}s before next exploratory run...`);
        await sleep(intervalSec * 1000);
      }
    }

    console.log('\n✅ Exploratory run(s) finished.');
    return;
  }

  const list = resolveConditions(target);

  if (!list) {
    console.error(
      `❌ Invalid target "${target}". Use a single ID (PAY-005), a range (PAY-006..PAY-011), a list (PAY-004,PAY-006), "all", or "exploratory:N".`
    );
    process.exitCode = 1;
    return;
  }

  if (list.length > MAX_BATCH_RUNS && !force) {
    console.error(
      `❌ Batch size (${list.length}) exceeds MAX_BATCH_RUNS (${MAX_BATCH_RUNS}). Pass "--force" to override or configure MAX_BATCH_RUNS in .env.`
    );
    process.exitCode = 1;
    return;
  }

  const safeTarget = target.replace(/[^a-zA-Z0-9._-]/g, '_');
  const evidenceFilename = `run-${fileTimestamp}_${safeTarget}.md`;
  const evidenceLink = `${EVIDENCE_BASE_URL}/${evidenceFilename}`;

  const results = [];
  for (let i = 0; i < list.length; i++) {
    console.log(`\n========== [${list[i].id}] run ${i + 1}/${list.length} ==========`);
    const runId = buildRunId(i);
    const result = await runAgents(list[i], { runId, evidenceLink });
    results.push(result);
    saveEvidenceReport(results, target, evidenceFilename);

    if (i < list.length - 1) {
      console.log(`⏳ Waiting ${intervalSec}s before next scenario...`);
      await sleep(intervalSec * 1000);
    }
  }

  console.log('\n✅ Suite execution finished.');
}

module.exports = {
  parseCliArgs,
  parseExploratoryTarget,
  resolveConditions,
  runSuite,
};