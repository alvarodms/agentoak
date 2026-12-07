'use strict';

// The cycle being worked on now (C421): 1 + the highest N among ../journal/cycle-NNNN.md.
// Lints with expiring rows ({why, target: 'C422'}) fail once target <= this number.
// Returns null when the journal dir is unreadable (callers warn and skip the expiry rule).

const fs = require('fs');
const path = require('path');

const JOURNAL = path.join(__dirname, '../../../journal');

function currentCycle(dir = JOURNAL) {
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return null;
  }
  const ns = names.map((n) => /^cycle-(\d+)\.md$/.exec(n)).filter(Boolean).map((m) => Number(m[1]));
  return ns.length ? Math.max(...ns) + 1 : null;
}

// 'C422' / 422 / '422' -> 422, else NaN.
const cycleNumber = (target) => Number(String(target).replace(/^C/i, ''));

// True when a row's target cycle has arrived (target <= current). current null -> never.
const expired = (target, current) => current !== null && !(cycleNumber(target) > current);

module.exports = { currentCycle, cycleNumber, expired, JOURNAL };
