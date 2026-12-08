// Bản 43: gọi Google Drive có giới hạn thời gian + thử lại; lỗi bằng tiếng Việt (store.js, đoạn DRIVE_CALL)
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../store.js'), 'utf8');
const a = src.indexOf('/* DRIVE_CALL_BEGIN'), b = src.indexOf('/* DRIVE_CALL_END */');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 300)); } };
if (a < 0 || b < 0) { console.log('  ✗ FAIL: store.js chưa có đoạn DRIVE_CALL'); console.log('0 đạt, 1 lỗi'); process.exit(0); }
const naps = []; const ctx = { window: {}, setTimeout, clearTimeout, Promise, Object, Math, String, Error, AbortController, sleep: ms => { naps.push(ms); return Promise.resolve(); } };
vm.createContext(ctx); vm.runInContext(src.slice(a, b), ctx);
const call = ctx.window.__hatoDriveCall;
const R = (status, body) => ({ ok: status >= 200 && status < 300, status, text: () => Promise.resolve(body || ''), json: () => Promise.resolve(JSON.parse(body || '{}')) });
const seq = (...list) => { const f = (u, o) => { f.n++; f.sig.push(o && o.signal); const x = list[Math.min(f.n - 1, list.length - 1)]; return typeof x === 'function' ? x(o) : Promise.resolve(x); }; f.n = 0; f.sig = []; return f; };
const hang = o => new Promise((_, rej) => { if (o && o.signal) o.signal.addEventListener('abort', () => rej(new Error('aborted'))); });
const settle = p => p.then(v => ({ v }), e => ({ e }));
(async () => {
  console.log('— 1. Drive không trả lời');
  let f = seq(hang, hang, hang), t0 = Date.now();
  let r = await settle(call(f, 'u', {}, { timeout: 150 }));
  T('không treo: báo lỗi sau giới hạn thời gian', r.e && Date.now() - t0 < 2000, r);
  T('GET quá giờ → thử 3 lần', f.n === 3, f.n);
  T('báo tiếng Việt, không có chữ kỹ thuật', r.e && /Không kết nối được Google Drive/.test(r.e.message) && !/\{|Drive 0/.test(r.e.message), r.e && r.e.message);
  T('chi tiết gốc giữ cho Nhật ký', r.e && /quá 0 giây|giây không trả lời/.test(r.e.detail), r.e && r.e.detail);
  T('hủy hẳn lần gọi treo (AbortController)', f.sig.every(s => s && s.aborted));
  f = seq(o => new Promise(res => res({ ok: true, status: 200, json: () => hang(o) })));
  r = await settle(call(f, 'u', {}, { timeout: 150, tries: 1, read: x => x.json() }));
  T('đọc nội dung bị treo giữa chừng cũng có giới hạn', r.e && r.e.status === 0, r);

  console.log('— 2. Lỗi tạm thời rồi được');
  naps.length = 0; f = seq(R(503, '{"error":{"code":503,"message":"Backend Error"}}'), R(200, '{"files":[1]}'));
  r = await settle(call(f, 'u', {}, { read: x => x.json() }));
  T('503 rồi 200 → thành công, gọi 2 lần', r.v && r.v.files && f.n === 2, r);
  T('có chờ trước khi thử lại', naps.length === 1 && naps[0] >= 1000, naps);
  f = seq(R(403, '{"error":{"errors":[{"reason":"userRateLimitExceeded"}]}}'), R(200, '{}')); r = await settle(call(f, 'u', {}));
  T('403 giới hạn số lần gọi → thử lại', !r.e && f.n === 2, f.n);
  f = seq(R(429), R(429), R(429)); r = await settle(call(f, 'u', {}));
  T('429 mãi → dừng sau 3 lần, báo tiếng Việt', f.n === 3 && /giới hạn số lần gọi/.test(r.e.message), [f.n, r.e && r.e.message]);

  console.log('— 3. Lỗi không thử lại');
  f = seq(R(404, 'not found')); r = await settle(call(f, 'u', {}));
  T('404 không thử lại, báo không tìm thấy tệp', f.n === 1 && /Không tìm thấy tệp/.test(r.e.message), [f.n, r.e && r.e.message]);
  f = seq(R(401)); r = await settle(call(f, 'u', {}));
  T('401 trả về ngay (để đăng nhập lại), câu có "đăng nhập"', f.n === 1 && r.e.status === 401 && /đăng nhập/i.test(r.e.message), r.e && r.e.message);
  f = seq(R(403, 'insufficientFilePermissions')); r = await settle(call(f, 'u', {}));
  T('403 thiếu quyền không thử lại', f.n === 1 && /không có quyền/.test(r.e.message));

  console.log('— 4. Tạo tệp mới (POST) không tạo trùng');
  f = seq(hang, R(200, '{"id":"x"}')); r = await settle(call(f, 'u', { method: 'POST' }, { timeout: 150 }));
  T('POST quá giờ → KHÔNG gửi lại (Drive có thể đã tạo xong)', f.n === 1 && r.e, f.n);
  f = seq(R(500), R(200)); r = await settle(call(f, 'u', { method: 'POST' }));
  T('POST lỗi 500 → không gửi lại', f.n === 1 && r.e, f.n);
  f = seq(R(503), R(200, '{"id":"x"}')); r = await settle(call(f, 'u', { method: 'POST' }));
  T('POST 503 (Drive chưa nhận) → gửi lại', f.n === 2 && !r.e, f.n);
  f = seq(R(500), R(200)); r = await settle(call(f, 'u', { method: 'PATCH' }));
  T('ghi đè tệp đã có (PATCH) lỗi 500 → gửi lại', f.n === 2 && !r.e, f.n);
  f = seq(() => Promise.reject(new TypeError('Failed to fetch')), R(200)); r = await settle(call(f, 'u', {}));
  T('mất mạng (Failed to fetch) → thử lại', f.n === 2 && !r.e, f.n);
  console.log(ok + ' đạt, ' + bad + ' lỗi');
})();
