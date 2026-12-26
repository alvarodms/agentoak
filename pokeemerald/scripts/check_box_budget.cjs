#!/usr/bin/env node
'use strict';

// Box-budget lint (C451, tech-debt 435-450): scenes we trimmed on purpose can't quietly grow back.
//
// Each row of scripts/data/box_budgets.json is { label, pages, presses }: the most text pages and
// A-presses that script may show on its wordiest path, counted by countScene in
// report_scene_boxes.cjs (its header says what is and isn't counted).
// Fails when a scene is over either limit, when a label doesn't exist, or when the scene has labels
// that don't resolve (its count would be too low). Being under a limit is fine.
//
// A failure means: cut the text again. Raise a limit only when the scene was redesigned on purpose.
//
// Usage: node scripts/check_box_budget.cjs [--selftest]   (run by `make check_box_budget`)

const fs = require('fs');
const path = require('path');
const { load, countScene, readRepo } = require('./report_scene_boxes.cjs');

const BUDGETS = path.join(__dirname, 'data/box_budgets.json');

const isLimit = (n) => Number.isInteger(n) && n >= 0;

// (db, rows) -> [failure message]
function check(db, rows) {
  const failures = [];
  for (const { label, pages, presses } of rows) {
    if (!isLimit(pages) || !isLimit(presses)) {
      failures.push(`${label}: pages and presses must be whole numbers, 0 or more, in box_budgets.json`);
      continue;
    }
    const count = countScene(db, label);
    if (!count) {
      failures.push(`${label}: no such script label (renamed? update box_budgets.json)`);
      continue;
    }
    if (count.unresolved.length) failures.push(`${label}: can't be counted, unresolved labels: ${count.unresolved.join(', ')}`);
    if (count.pages > pages) failures.push(`${label}: ${count.pages} pages, limit ${pages}`);
    if (count.presses > presses) failures.push(`${label}: ${count.presses} A-presses, limit ${presses}`);
  }
  return failures;
}

function selftest() {
  const db = load([`
Scene::
	msgbox T_TwoPages, MSGBOX_DEFAULT
	end
Silent::
	playse SE_SHINY
	end
Lost::
	msgbox T_Missing
	end
T_TwoPages:
	.string "One.\\n"
	.string "Two.\\l"
	.string "Three.\\p"
	.string "Next page.$"
`]);
  // Scene: 2 pages, 3 presses.
  const cases = [
    ['at budget passes', { label: 'Scene', pages: 2, presses: 3 }, []],
    ['under budget passes', { label: 'Scene', pages: 5, presses: 9 }, []],
    ['a silent scene at 0 / 0 passes', { label: 'Silent', pages: 0, presses: 0 }, []],
    ['over on pages', { label: 'Scene', pages: 1, presses: 3 }, [/^Scene: 2 pages, limit 1$/]],
    ['over on presses only', { label: 'Scene', pages: 2, presses: 2 }, [/^Scene: 3 A-presses, limit 2$/]],
    ['missing label', { label: 'Nowhere', pages: 1, presses: 1 }, [/^Nowhere: no such script label/]],
    ['unresolved text', { label: 'Lost', pages: 1, presses: 1 }, [/^Lost: .*unresolved labels: T_Missing$/]],
    ['a row without a limit', { label: 'Scene', pages: 2 }, [/^Scene: pages and presses must be whole numbers/]],
  ];
  let failed = 0;
  for (const [name, row, want] of cases) {
    const got = check(db, [row]);
    if (got.length !== want.length || !want.every((re, i) => re.test(got[i]))) {
      failed++;
      console.error(`FAIL ${name}: got ${JSON.stringify(got)}`);
    }
  }
  console.log(`check_box_budget selftest: ${cases.length - failed}/${cases.length}`);
  return failed ? 1 : 0;
}

function main() {
  if (process.argv.includes('--selftest')) return selftest();
  const rows = JSON.parse(fs.readFileSync(BUDGETS, 'utf8'));
  const failures = check(readRepo(), rows);
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`check_box_budget: ${rows.length} scenes, ${failures.length} failures`);
  return failures.length ? 1 : 0;
}

if (require.main === module) process.exit(main());

module.exports = { check };
