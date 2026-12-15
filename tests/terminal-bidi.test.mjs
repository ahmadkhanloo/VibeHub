import test from 'node:test';
import assert from 'node:assert/strict';
import { Relay } from '../apps/desktop/src/features/terminal/rtlfix/relay.mjs';

test('terminal relay preserves ordinary commands and control input', () => {
  const relay = new Relay({ cols: 40, rows: 5, cursor: [0, 0] });
  assert.equal(relay.push(Buffer.from('echo hello')).toString(), 'echo hello');
  assert.equal(relay.input(Buffer.from('\x1b[D')).toString(), '\x1b[D');
  assert.equal(relay.input(Buffer.from('سلام')).toString(), 'سلام');
});

test('terminal relay shapes streamed Persian and maps arrow keys', () => {
  const relay = new Relay({ cols: 40, rows: 5, cursor: [0, 0] });
  const input = Buffer.from('سلام دنیا');
  const output = Buffer.concat([relay.push(input.subarray(0, 1)), relay.push(input.subarray(1)), relay.tick()]).toString();
  assert.match(output, /[\uFB50-\uFDFF\uFE70-\uFEFF]/u);
  assert.equal(relay.input(Buffer.from('\x1b[D')).toString(), '\x1b[C');
  assert.equal(relay.input(Buffer.from('\x1b[C')).toString(), '\x1b[D');
});

test('terminal relay maps arrow keys within a Persian run after a PowerShell command', () => {
  const relay = new Relay({ cols: 80, rows: 5, cursor: [0, 0] });
  const map = (sequence) => relay.input(Buffer.from(sequence)).toString();
  relay.push(Buffer.from("PS C:\\> Write-Output 'سلام دنیا"));
  relay.tick();
  assert.equal(map('\x1b[C'), '\x1b[D');
  assert.equal(map('\x1b[D'), '\x1b[C');

  relay.push(Buffer.from("' # comment"));
  relay.tick();
  assert.equal(map('\x1b[C'), '\x1b[C');
  assert.equal(map('\x1b[D'), '\x1b[D');
});
