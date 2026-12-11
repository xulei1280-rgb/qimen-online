'use strict';
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
const suites = ['backend', 'frontend', 'migration'].map(name => 'worker/test/' + name + '.test.js');
const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...suites], { encoding: 'utf8' });
assert.equal(result.status, 0, result.stdout + result.stderr);
assert.match(result.stdout, /^# skipped 0\r?$/m);
console.log(result.stdout.split('\n').filter(line => /^# (tests|pass|fail|skipped) /.test(line)).join(' '));
