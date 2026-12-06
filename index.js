require('dotenv').config();

const config = require('./src/config');
const oracles = require('./src/oracles');
const reporters = require('./src/reporters');
const sheets = require('./src/sheets');
const agents = require('./src/agents');
const cli = require('./src/cli');

if (require.main === module) {
  cli.runSuite();
}

module.exports = {
  AGENT_MODELS: config.AGENT_MODELS,
  ALLOWED_BUG_TYPES: config.ALLOWED_BUG_TYPES,
  ALLOWED_HTTP_STATUSES: config.ALLOWED_HTTP_STATUSES,
  CONDITIONS: config.CONDITIONS,
  EXPLORATORY_FAULT_RATE: config.EXPLORATORY_FAULT_RATE,
  MAX_BATCH_RUNS: config.MAX_BATCH_RUNS,
  SHEET_TAB: config.SHEET_TAB,
  buildRunId: reporters.buildRunId,
  buildSheetRange: sheets.buildSheetRange,
  classifyExecutionMetrics: oracles.classifyExecutionMetrics,
  evaluateDevOracle: oracles.evaluateDevOracle,
  evaluatePoOracle: oracles.evaluatePoOracle,
  evaluateSmOracle: oracles.evaluateSmOracle,
  formatSaoPauloTimestamp: reporters.formatSaoPauloTimestamp,
  getSheetTabName: sheets.getSheetTabName,
  parseCliArgs: cli.parseCliArgs,
  parseExploratoryTarget: cli.parseExploratoryTarget,
  resolveConditions: cli.resolveConditions,
  runAgents: agents.runAgents,
  runSuite: cli.runSuite,
  saveEvidenceReport: reporters.saveEvidenceReport,
  saveToSheets: sheets.saveToSheets,
};
