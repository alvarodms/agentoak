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
// Optional fields (C455, tech-debt 453), for what a trim leaves behind besides its box count:
//   playtests     names; each must exist as playtests/<name>.json
//   retiredWords  phrases the trim removed; none may appear in the text of `files`
//   files         paths relative to pokeemerald/, required with retiredWords; each must exist
// A phrase is looked for in the joined .string text, with \n, \l and \p read as spaces and @ comments
// ignored, so it is found even when it is split across lines. Case matters.
//
// A failure means: cut the text again. Raise a limit only when the scene was redesigned on purpose.
//
// Usage: node scripts/check_box_budget.cjs [--selftest]   (run by `make check_box_budget`)

const fs = require('fs');
const path = require('path');
const { load, countScene, readRepo, stripComment } = require('./report_scene_boxes.cjs');

const ROOT = path.join(__dirname, '..');
const BUDGETS = path.join(__dirname, 'data/box_budgets.json');

// path relative to pokeemerald/ -> its text, or null when there is no such file
const readFile = (rel) => {
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
};

const isLimit = (n) => Number.isInteger(n) && n >= 0;

// What a script file says, one line per text: .string lines joined, line and page breaks as spaces.
function spokenText(source) {
  let out = '';
  for (const raw of source.split('\n')) {
    const str = stripComment(raw).match(/^\s*\.string\s+"(.*)"\s*$/);
    if (str) out += str[1].replace(/\\[nlp]/g, ' ').replace(/\$/g, '\n');
  }
  return out.replace(/ +/g, ' ');
}

// The optional fields of one row -> [failure message]
function checkLeftovers({ label, playtests = [], retiredWords, files = [] }, read) {
  const failures = [];
  for (const name of playtests) {
    const file = `playtests/${name}.json`;
    if (read(file) === null) failures.push(`${label}: playtest "${name}" is missing (${file})`);
  }
  if (retiredWords && !files.length) failures.push(`${label}: retiredWords needs files (which scripts to search) in box_budgets.json`);
  for (const file of files) {
    const source = read(file);
    if (source === null) {
      failures.push(`${label}: no such file ${file}`);
      continue;
    }
    const text = spokenText(source);
    for (const phrase of retiredWords || []) {
      if (text.includes(phrase)) failures.push(`${label}: retired phrase "${phrase}" is back in ${file}`);
    }
  }
  return failures;
}

// (db, rows, read) -> [failure message]
function check(db, rows, read = readFile) {
  const failures = [];
  for (const row of rows) {
    const { label, pages, presses } = row;
    failures.push(...checkLeftovers(row, read));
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
  const fakeFiles = {
    'playtests/scene-plays.json': '{}',
    'split.inc': 'T:\n\t.string "Go take a\\n"\n\t.string "closer look.$"\n',
    'comment.inc': '@ Go take a closer look\nT:\n\t.string "Shh!$" @ was: Go take a closer look\n',
  };
  const read = (rel) => (rel in fakeFiles ? fakeFiles[rel] : null);
  const scene = { label: 'Scene', pages: 2, presses: 3 };
  const retiredWords = ['take a closer look'];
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
    ['its playtest exists', { ...scene, playtests: ['scene-plays'] }, []],
    ['its playtest is missing', { ...scene, playtests: ['scene-gone'] }, [/^Scene: playtest "scene-gone" is missing \(playtests\/scene-gone\.json\)$/]],
    ['a retired phrase split across a line break', { ...scene, retiredWords, files: ['split.inc'] }, [/^Scene: retired phrase "take a closer look" is back in split\.inc$/]],
    ['a retired phrase only in comments passes', { ...scene, retiredWords, files: ['comment.inc'] }, []],
    ['retiredWords without files', { ...scene, retiredWords }, [/^Scene: retiredWords needs files/]],
    ['a missing file', { ...scene, retiredWords, files: ['gone.inc'] }, [/^Scene: no such file gone\.inc$/]],
  ];
  let failed = 0;
  for (const [name, row, want] of cases) {
    const got = check(db, [row], read);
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
