// Stop hook: run the automatic checks before Claude finishes a turn.
// Exit 2 sends Claude back to work with stderr as the reason.

'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const input = JSON.parse(fs.readFileSync(0, 'utf8'));

// Already sent back once: let the turn end instead of looping
if (input.stop_hook_active) process.exit(0);

const runner = path.join(__dirname, '..', '..', 'tests', 'run.js');
const result = spawnSync(process.execPath, [runner], { encoding: 'utf8' });
if (result.status !== 0) {
  console.error(result.stderr || String(result.error));
  process.exit(2);
}
