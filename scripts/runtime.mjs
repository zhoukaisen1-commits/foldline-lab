import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const read = file => readFileSync(file, 'utf8');
export const json = file => JSON.parse(read(file));
export const names = ['frame', 'handoff', 'ink', 'motion', 'repair', 'seal'];
export const sources = name => join(root, 'knowledge', name, 'SKILL.md');
export const release = join(root, 'pack');

const binary = (pkg, bin) => join(root, 'node_modules', '@knolo', pkg, 'bin', bin + '.mjs');
const box = binary('box', 'knolo-box');
const cli = binary('cli', 'knolo');
const mcp = binary('mcp', 'knolo-mcp');

export function sandbox() {
  const work = mkdtempSync(join(tmpdir(), 'foldline-'));
  const here = (...parts) => join(work, ...parts);
  // Start with a clean synthetic home. Never pass a real host config or session.
  const env = { HOME: work, USERPROFILE: work, GROK_HOME: here('empty'),
    TMP: work, TEMP: work, TMPDIR: work, TZ: 'UTC', NO_COLOR: '1' };
  if (process.platform === 'win32') env.SystemRoot = process.env.SystemRoot;
  const options = { cwd: work, env, windowsHide: true };
  function call(tool, ...args) {
    const r = spawnSync(process.execPath, [tool, ...args], {
      ...options, encoding: 'utf8', timeout: 45000, maxBuffer: 4 * 1024 * 1024,
    });
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error([args[0], r.stderr, r.stdout].join('\n'));
    return r.stdout.trim();
  }
  function build() {
    for (const dir of ['empty', 'skills', 'managed', 'export']) mkdirSync(here(dir));
    // Copy a fixed manifest. Git autocrlf cannot change the published text.
    for (const name of names) {
      mkdirSync(here('skills', name));
      writeFileSync(here('skills', name, 'SKILL.md'), read(sources(name)).replaceAll('\r\n', '\n'));
    }
    const file = here('box.json');
    call(box, 'init', '--config', file, '--skills', here('skills'),
      '--managed-skills', here('managed'), '--agent', 'foldline-press');
    const config = json(file);
    assert.ok(config.output.startsWith(work));
    call(box, 'build', '--config', file);
    const pins = json(join(config.output, 'pins.json')).scopes;
    assert.deepEqual(Object.keys(pins), ['skills']);
    call(box, 'export', '--config', file, '--out', here('export'), '--license', 'Apache-2.0');
    const {sha256, stateRoot} = pins.skills;
    const policy = join(config.output, 'policy.json');
    const image = here('export', 'skills.v5');
    assert.deepEqual(readFileSync(image), readFileSync(join(config.output, 'skills.v5')));
    return { image, policy, pin: { sha256, stateRoot } };
  }
  function mount({ image, policy, pin }) {
    const config = here('receiver.json');
    mkdirSync(here('audit'));
    call(cli, 'verify', image);
    call(cli, 'mount', 'add', 'sha256:' + pin.sha256, '--path', image, '--policy', policy,
      '--config', config, '--id', 'sleeve', '--agent', 'foldline-review', '--audit-dir', here('audit'));
    return config;
  }
  // One serialized stdio session. Ignore server notifications, bound every request.
  async function session(config, run) {
    const child = spawn(process.execPath, [mcp, '--config', config], {
      ...options, stdio: ['pipe','pipe','pipe'],
    });
    const exited = once(child, 'close');
    const stream = createInterface({ input: child.stdout, crlfDelay: Infinity });
    const lines = stream[Symbol.asyncIterator]();
    let id = 0;
    let err = '';
    child.stderr.on('data', data => { err = (err + data).slice(-1000); });
    const send = message => child.stdin.write(JSON.stringify({jsonrpc:'2.0', ...message}) + '\n');
    async function request(method, params) {
      const timer = setTimeout(() => child.kill(), 30000);
      try {
        send({id: ++id, method, params});
        for (;;) {
          const line = await lines.next();
          if (line.done) throw new Error('MCP exited during ' + method + ': ' + err);
          const message = JSON.parse(line.value);
          if (message.id === undefined) continue;
          assert.equal(message.id, id);
          if (message.error) throw new Error(JSON.stringify(message.error));
          return message.result;
        }
      } finally { clearTimeout(timer); }
    }
    try {
      await request('initialize', {protocolVersion:'2025-11-25', capabilities:{},
        clientInfo:{name:'foldline-lab',version:'1.0.0'}});
      send({method:'notifications/initialized'});
      return await run(async (name, args = {}) => {
        const reply = await request('tools/call', {name, arguments: args});
        if (reply.isError) throw new Error(reply.content[0].text);
        return reply.structuredContent ?? JSON.parse(reply.content[0].text);
      });
    } finally {
      child.stdin.end();
      const stop = setTimeout(() => child.kill(), 1800);
      try { await exited; } finally { clearTimeout(stop); stream.close(); }
    }
  }
  return { work, here, build, mount, session, cli: (...args) => call(cli, ...args),
    close: () => rmSync(work, { recursive:true, force:true, maxRetries:3 }) };
}
