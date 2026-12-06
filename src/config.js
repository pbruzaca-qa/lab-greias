const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');

const AGENT_MODELS = {
  po: process.env.PO_MODEL || process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  sm: process.env.SM_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  dev: process.env.DEV_MODEL || process.env.GEMINI_MODEL || 'gemini-3.6-flash',
};

const EVIDENCE_BASE_URL =
  process.env.EVIDENCE_BASE_URL ||
  'https://github.com/pbruzaca-qa/lab-greias/blob/main/docs/evidence';

const EXPLORATORY_FAULT_RATE = 0.15;
const ALLOWED_HTTP_STATUSES = [200, 400, 404, 409, 422, 500, 504];
const ALLOWED_BUG_TYPES = ['none', 'race_condition', 'webhook_timeout'];

const parsedMaxBatch = Number.parseInt(process.env.MAX_BATCH_RUNS || '19', 10);
const MAX_BATCH_RUNS =
  Number.isNaN(parsedMaxBatch) || parsedMaxBatch <= 0 ? 19 : parsedMaxBatch;

const SHEET_TAB = (process.env.GOOGLE_SHEETS_TAB_NAME || '').trim() || 'Lab-Greias';

const CONDITIONS = [
  {
    id: 'PAY-001',
    scenario: 'Standard payment success',
    sabotage: 'none',
    input: 'Valid Pix payment payload with CPF key.',
    expectedStatuses: [200],
  },
  {
    id: 'PAY-002',
    scenario: 'Insufficient account balance',
    sabotage: 'none',
    input: 'Account balance is insufficient for the requested payment amount.',
    expectedStatuses: [422],
  },
  {
    id: 'PAY-003',
    scenario: 'Temporary gateway unavailability',
    sabotage: 'webhook_timeout',
    input: 'Partner webhook timed out during payment notification.',
    expectedStatuses: [500, 504],
  },
  {
    id: 'PAY-004',
    scenario: 'Duplicate or concurrent transaction attempt',
    sabotage: 'race_condition',
    input: 'Simultaneous duplicate transaction attempt under high concurrency.',
    expectedStatuses: [409, 422],
  },
  {
    id: 'PAY-005',
    scenario: 'Invalid Pix key format',
    sabotage: 'none',
    input: 'Payload with malformed Pix CPF key.',
    expectedStatuses: [400, 422],
  },
  {
    id: 'PAY-006',
    scenario: 'Amount below operational minimum',
    sabotage: 'none',
    input: 'Payload with transaction amount less than or equal to zero.',
    expectedStatuses: [422],
  },
  {
    id: 'PAY-007',
    scenario: 'Amount above daily operational limit',
    sabotage: 'none',
    input: 'Payload with transaction amount exceeding the daily Pix limit.',
    expectedStatuses: [422],
  },
  {
    id: 'PAY-008',
    scenario: 'Incomplete request payload',
    sabotage: 'none',
    input: 'Payload missing mandatory request fields.',
    expectedStatuses: [400],
  },
  {
    id: 'PAY-009',
    scenario: 'Retry with the same idempotency key',
    sabotage: 'none',
    input: 'Repeated payload carrying the exact same Idempotency-Key.',
    expectedStatuses: [200, 409],
  },
  {
    id: 'PAY-010',
    scenario: 'Refund or reversal flow',
    sabotage: 'none',
    input: 'Post-settlement refund/reversal request for a processed payment.',
    expectedStatuses: [200],
  },
  {
    id: 'PAY-011',
    scenario: 'Pix key not registered in DICT',
    sabotage: 'none',
    input: 'Payload with syntactically valid CPF key not found in DICT.',
    expectedStatuses: [404, 422],
  },
];

module.exports = {
  AGENT_MODELS,
  ALLOWED_BUG_TYPES,
  ALLOWED_HTTP_STATUSES,
  CONDITIONS,
  EVIDENCE_BASE_URL,
  EXPLORATORY_FAULT_RATE,
  MAX_BATCH_RUNS,
  ROOT_DIR,
  SHEET_TAB,
};