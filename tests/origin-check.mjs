import { EventEmitter } from 'node:events';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// 测试绝不能碰用户真实配置：把 DSH_HOME 指到临时目录
process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'dsh-doing-alert-test-'));
import { apply } from '../index.js';

let route = null;
const ctx = {
  logger: { warn() {}, info() {} },
  inject(_deps, cb) {
    cb({
      effect(fn) { fn(); },
      webServer: { register(r) { route = r; return () => {}; } },
    });
  },
};

function mkReq(method, headers, body) {
  const req = new EventEmitter();
  req.method = method;
  req.headers = headers;
  setImmediate(() => {
    if (body) req.emit('data', Buffer.from(body));
    req.emit('end');
  });
  return req;
}
function mkRes() {
  const res = {
    statusCode: 200, headers: {}, body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(b) { this.body = b ?? ''; },
  };
  return res;
}
async function call(method, headers, body) {
  const res = mkRes();
  await route.handler(mkReq(method, headers, body), res);
  return { code: res.statusCode, body: res.body };
}

apply(ctx, {});
const host = '127.0.0.1:64425';
const rows = [];
rows.push(['同源 GET',            await call('GET',  { host })]);
rows.push(['同源 POST 改音量',    await call('POST', { host, origin: `http://${host}`, 'content-type': 'application/json' }, '{"volume":0.05}')]);
rows.push(['恶意网页 GET',        await call('GET',  { host, origin: 'https://evil.example' })]);
rows.push(['恶意网页 POST 改音量', await call('POST', { host, origin: 'https://evil.example' }, '{"volume":1}')]);
rows.push(['沙箱 iframe',         await call('GET',  { host, origin: 'null' })]);

const want = { '同源 GET': 200, '同源 POST 改音量': 200, '恶意网页 GET': 403, '恶意网页 POST 改音量': 403, '沙箱 iframe': 403 };
let bad = 0;
for (const [label, r] of rows) {
  const ok = r.code === want[label];
  if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${String(r.code).padEnd(4)} ${label.padEnd(22)} ${r.body.slice(0, 70)}`);
}
console.log(bad ? `\n失败 ${bad} 条` : '\n全部通过');
process.exit(bad ? 1 : 0);
