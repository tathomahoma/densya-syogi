// PostToolUse hook: syntax-check the JS file that was just edited.
// Exit 2 sends stderr back to Claude.

'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const file = (input.tool_input && input.tool_input.file_path) || '';

if (!file.endsWith('.js') || !fs.existsSync(file)) process.exit(0);

const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
if (result.status !== 0) {
  console.error(result.stderr || String(result.error));
  process.exit(2);
}
