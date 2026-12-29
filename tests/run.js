// 開発時の自動チェック。`node tests/run.js` で実行し、失敗があれば exit 1。
// Node 標準機能だけを使う（ゲーム本体は Node に依存しない）。

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const failures = [];
let count = 0;

const assert = (name, condition) => {
  count += 1;
  if (!condition) failures.push(name);
};

// --- ロジックテスト ---

const context = vm.createContext({ window: {} });
try {
  for (const file of ['js/pieces.js', 'js/game.js', 'tests/logic-tests.js']) {
    vm.runInContext(read(file), context, { filename: file });
  }
  context.window.DenshaShogi.runLogicTests(assert);
} catch (e) {
  assert(`ロジックテストが例外で中断: ${e.stack}`, false);
}

// --- 静的チェック（CLAUDE.md の禁止事項） ---

// 改行は残し、報告する行番号がずれないようにする
const blank = (text) => text.replace(/[^\n]/g, ' ');
const stripComments = (text) => text
  .replace(/<!--[\s\S]*?-->/g, blank)
  .replace(/\/\*[\s\S]*?\*\//g, blank)
  .replace(/(^|\s)\/\/.*$/gm, '$1');

const RULES = [
  { name: '画面に出る文字に漢字がある', pattern: /\p{Script=Han}/u },
  { name: '外部 URL への依存がある', pattern: /https?:\/\// },
  { name: 'var を使っている', pattern: /\bvar\s+[\w$]/ },
  { name: 'ES Modules を使っている', pattern: /^\s*(import|export)\b|type="module"/ },
  { name: 'console.log が残っている', pattern: /console\.log/ },
];

const jsFiles = fs.readdirSync(path.join(ROOT, 'js'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => `js/${f}`);

for (const file of ['index.html', 'css/style.css', ...jsFiles]) {
  const lines = stripComments(read(file)).split('\n');
  for (const rule of RULES) {
    const hits = lines
      .map((line, i) => (rule.pattern.test(line) ? `${file}:${i + 1}` : null))
      .filter(Boolean);
    assert(`${rule.name}: ${hits.join(', ')}`, hits.length === 0);
  }
}

assert('package.json は作らない', !fs.existsSync(path.join(ROOT, 'package.json')));

// --- 結果 ---

if (failures.length > 0) {
  console.error(`NG: ${count} 件中 ${failures.length} 件が失敗`);
  for (const name of failures) console.error(`  ✗ ${name}`);
  process.exit(1);
}
console.log(`OK: ${count} 件すべて成功`);
