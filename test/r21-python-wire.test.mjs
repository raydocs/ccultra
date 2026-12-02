import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import { pythonExample } from '../src/assets/examples.mjs';

const python = 'python3';
const skip = spawnSync(python, ['--version'], { timeout: 3000 }).status === 0
  ? false : 'Python 3 unavailable; loopback execution not checked';
const run = promisify(execFile);
const key = 'sk-ccso-fixture-not-a-real-key';
const hans = '用一句话解释什么是缓存。';
const hant = '用一句話解釋什麼是快取。';
const message = (content) => [{ role: 'user', content }];

async function fixture(t, reply) {
  const requests = [];
  const server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.once('end', () => {
      requests.push({ method: req.method, path: req.url, headers: req.headers, body: Buffer.concat(chunks).toString('utf8') });
      const { status = 200, headers = {}, body } = reply(requests.length);
      res.writeHead(status, { 'Content-Type': 'application/json', ...headers }).end(JSON.stringify(body));
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return { origin: `http://127.0.0.1:${server.address().port}`, requests };
}

function execute(source, credential) {
  assert.ok(source, 'expected an executable Python example');
  const env = { PATH: process.env.PATH, PYTHONIOENCODING: 'utf-8' };
  if (credential !== undefined) env.CCSO_API_KEY = credential;
  return run(python, ['-c', source], { env, encoding: 'utf8', timeout: 5000 });
}

const cases = [
  {
    format: 'anthropic-messages', id: 'claude-opus-5-5', useHans: true, path: '/v1/messages',
    credential: { 'x-api-key': key }, version: '2023-06-01', requestId: 'req-local-fixture',
    request: { model: 'claude-opus-5-5', max_tokens: 512, messages: message(hans) },
    reply: { content: [{ type: 'thinking', thinking: '本地示例' }, { type: 'text', text: '仅本地测试。' }] },
  },
  {
    format: 'openai-responses', id: 'gpt-6.2-astra', useHans: false, path: '/v1/responses',
    credential: { authorization: `Bearer ${key}` },
    request: { model: 'gpt-6.2-astra', input: hant },
    reply: { output: [{ type: 'reasoning', summary: [] }, { type: 'message', content: [{ type: 'output_text', text: '僅本機測試。' }] }] },
  },
  {
    format: 'openai-completions', id: 'gpt-6.2-astra', useHans: true, path: '/v1/chat/completions',
    credential: { authorization: `Bearer ${key}` },
    request: { model: 'gpt-6.2-astra', messages: message(hans) },
    reply: { choices: [{ message: { role: 'assistant', content: '仅本地测试。' } }] },
  },
  {
    format: 'gemini-generatecontent', id: 'gemini-4-argon', useHans: false, path: '/v1beta/models/gemini-4-argon:generateContent',
    credential: { 'x-goog-api-key': key },
    request: { contents: [{ parts: [{ text: hant }] }] },
    reply: { promptFeedback: { blockReason: 'SAFETY' } },
  },
];

for (const row of cases) {
  test(`Python wire: ${row.format}`, { skip }, async (t) => {
    const { origin, requests } = await fixture(t, () => ({
      headers: row.requestId ? { 'X-Request-Id': row.requestId } : {}, body: row.reply,
    }));
    const source = pythonExample({ id: row.id, formats: [row.format] }, origin, row.useHans, row.format);
    assert.ok(!source.includes(key));
    const { stdout, stderr } = await execute(source, key);

    assert.equal(requests.length, 1);
    const [sent] = requests;
    assert.equal(sent.method, 'POST');
    assert.equal(sent.path, row.path);
    assert.equal(sent.headers['content-type']?.split(';')[0], 'application/json');
    assert.equal(sent.headers['anthropic-version'], row.version);
    for (const name of ['x-api-key', 'authorization', 'x-goog-api-key']) {
      assert.equal(sent.headers[name], row.credential[name]);
    }
    assert.deepEqual(JSON.parse(sent.body), row.request);
    assert.ok(!(stdout + stderr).includes(key));
    const [statusLine, ...bodyLines] = stdout.trim().split(/\r?\n/);
    assert.equal(statusLine, 'HTTP 200');
    if (row.requestId) assert.equal(bodyLines.shift(), `X-Request-Id: ${row.requestId}`);
    assert.deepEqual(JSON.parse(bodyLines.join('\n')), row.reply);
  });
}

test('Python wire: HTTP failures exit nonzero without following a redirect', { skip }, async (t) => {
  const sink = await fixture(t, () => ({ body: { unexpected: true } }));
  const rejected = await fixture(t, (requestNumber) => requestNumber === 1
    ? { status: 302, headers: { Location: `${sink.origin}/must-not-follow` }, body: { error: 'redirect' } }
    : { status: 401, body: { error: { message: 'invalid key' } } });
  const row = cases[0];
  const source = pythonExample({ id: row.id, formats: [row.format] }, rejected.origin, row.useHans, row.format);

  for (const status of [302, 401]) {
    await assert.rejects(execute(source, key), (error) => {
      assert.ok(Number.isInteger(error.code) && error.code !== 0);
      assert.match(error.stdout + error.stderr, new RegExp(`\\b${status}\\b`));
      assert.ok(!(error.stdout + error.stderr).includes(key));
      return true;
    });
  }
  assert.equal(rejected.requests.length, 2);
  assert.equal(sink.requests.length, 0);
});

test('Python wire: only safe diagnostic headers are shown on unsuccessful HTTP replies', { skip }, async (t) => {
  const rows = [
    {status:401, headers:{ 'X-Fells-Deny':'key','X-Should-Retry':'false' }, lines:['X-Fells-Deny: key','X-Should-Retry: false']},
    {status:429, headers:{ 'Retry-After':'7' }, lines:['Retry-After: 7']},
    {status:403, headers:{ 'X-Fells-Deny':`echo ${key}`,'Retry-After':'wait\t7','X-Should-Retry':'x'.repeat(121) }, lines:[]},
    {status:200, headers:{ 'X-Fells-Deny':'upstream','Retry-After':'7','X-Should-Retry':'false' }, lines:[]},
  ];
  const body = { local:true };
  const { origin, requests } = await fixture(t, (turn) => ({
    status:rows[turn-1].status,
    headers:{ ...rows[turn-1].headers, 'X-Request-Id':'req-local-diagnostics',
      Authorization:`Bearer ${key}`, 'Set-Cookie':'session=fixture-no-output' },
    body,
  }));
  const row = cases[1];
  const source = pythonExample({ id:row.id, formats:[row.format] }, origin, row.useHans, row.format);
  const checkOutput = ({stdout,stderr}, status, lines) => {
    assert.equal(stderr,'');
    assert.deepEqual(stdout.trim().split(/\r?\n/), [`HTTP ${status}`, 'X-Request-Id: req-local-diagnostics', ...lines, JSON.stringify(body)]);
  };
  for (const {status,lines} of rows) {
    if (status === 200) checkOutput(await execute(source,key),status,lines);
    else await assert.rejects(execute(source,key),(error) => {
      assert.equal(error.code,1);
      checkOutput(error,status,lines);
      return true;
    });
  }
  assert.equal(requests.length,rows.length);
});

test('Python wire: missing, empty and invalid credentials send no HTTP requests', { skip }, async (t) => {
  const { origin, requests } = await fixture(t, () => ({ body: { unexpected: true } }));
  const row = cases[0];
  const source = pythonExample({ id: row.id, formats: [row.format] }, origin, row.useHans, row.format);

  for (const invalid of [undefined, '', 'invalid-key\n', 'invalid-key-测试']) {
    await assert.rejects(execute(source, invalid), (error) => {
      assert.ok(Number.isInteger(error.code) && error.code !== 0);
      assert.match(error.stdout + error.stderr, /CCSO_API_KEY/);
      assert.ok(!(error.stdout + error.stderr).includes('invalid-key'));
      return true;
    });
  }
  assert.equal(requests.length, 0);
});
