// Bản 43: không giấu lỗi ở nghiệp vụ — cấp mã chứng từ, nhật ký thao tác, Bảng giá
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 400)); } };
const CODE = path.join(__dirname, '../src/Code.gs');
const run = (E, s) => vm.runInContext(s, E.ctx);
function fresh() { const E = makeEnv(CODE); E.X.api('taskList', {}); return E; }

console.log('— 1. Cấp mã khi đọc bảng lỗi');
{
  const E = fresh(), A = (a, p) => E.X.api(a, p);
  const cu = A('save', { table: 'customers', rec: { name: 'Khách A' } }).data, pj = A('save', { table: 'projects', rec: { name: 'DA A', customer_id: cu.id } }).data;
  const q1 = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Bình', qty: 1, price: 100 }] });
  T('báo giá đầu được mã BG2611-001', q1.ok && q1.data.quote.code === 'BG2611-001', q1);
  // bộ đếm bị đặt lại (dữ liệu cũ quay lại) và bảng QUOTES đọc lỗi
  run(E, `(function(){var t=ss_().getSheetByName('COUNTERS');var v=t.getRange(2,1,t.getLastRow()-1,2).getValues();v.forEach(function(r,i){if(String(r[0])==='BG2611')t.getRange(i+2,2).setValue(0);});
    this.__rt=readTable_; readTable_=function(n){ if(n==='QUOTES') throw new Error('Sheet QUOTES hỏng'); return __rt(n); };})()`);
  let err = null, code = null; try { code = run(E, `nextCode_('BG', true)`); } catch (e) { err = e; }
  T('không cấp mã khi chưa đọc được bảng (tránh trùng BG2611-001)', !code && err, code);
  T('báo lỗi tiếng Việt, nêu tên bảng', err && /Không đọc được bảng QUOTES/.test(err.message) && /chưa cấp mã/.test(err.message), err && err.message);
  run(E, `readTable_=__rt`);
  T('đọc lại bình thường → cấp tiếp, không trùng', run(E, `nextCode_('BG', true)`) === 'BG2611-002');
}

console.log('— 2. Nhật ký thao tác ghi lỗi → báo, không im lặng');
{
  const E = fresh(), A = (a, p) => E.X.api(a, p);
  const sh = E.env.wb.sheets['AUDIT'], g0 = sh.getRange; sh.getRange = function () { throw new Error('AUDIT hỏng'); };
  const r = A('save', { table: 'customers', rec: { name: 'Khách B' } });
  sh.getRange = g0;
  T('dữ liệu vẫn lưu được', r.ok && r.data && r.data.id, r);
  T('kết quả có cảnh báo tiếng Việt', r.ok && (r.warns || []).some(w => /chưa ghi được nhật ký thao tác/i.test(w)), r.warns);
  const el = A('errorLog', {}); const rows = (el.data || []).map(x => x.message || '');
  T('cảnh báo vào Nhật ký lỗi', rows.some(m => /chưa ghi được nhật ký thao tác/i.test(m)), rows.slice(0, 3));
  const r2 = A('save', { table: 'customers', rec: { name: 'Khách C' } });
  T('lần lưu bình thường không có cảnh báo', r2.ok && !r2.warns, r2.warns);
}

console.log('— 3. Bảng giá cho việc phụ');
{
  const E = fresh();
  let w = run(E, `RT={}; var m=stkCat_(); JSON.stringify([Object.keys(m).length, RT.warns||[]])`);
  T('chưa có sheet Bảng giá → bình thường, không cảnh báo', w === '[0,[]]', w);
  run(E, `ss_().insertSheet('DuLieu_Chung').getRange(1,1,1,3).setValues([['STT','Tên tiếng Việt','Model']])`);
  w = JSON.parse(run(E, `RT={}; CacheService.getScriptCache && 0; delete RT.cat; var m=stkCat_(); JSON.stringify(RT.warns||[])`));
  T('Bảng giá thiếu cột → có cảnh báo tiếng Việt', w.some(x => /thiếu cột bắt buộc/.test(x)), w);
}
console.log(ok + ' đạt, ' + bad + ' lỗi');
