// Bản 44: công thức tiền chỉ nằm trong Code.gs. Kết quả phải GIỐNG HỆT công thức cũ của giao diện (bản 43) — mốc ghi sẵn bên dưới.
const fs = require('fs'), vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs')), ctx = E.ctx;
const core = fs.readFileSync(path.join(__dirname, '../src/Js_core.html'), 'utf8');
const a = core.indexOf('/* MONEY_UI_BEGIN'), b = core.indexOf('/* MONEY_UI_END */');
vm.runInContext('function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }\n' + core.slice(a, b), ctx);
const CASES = {"rong": {"lines": [], "vat": 10, "rec": {}}, "so0": {"lines": [{"qty": 0, "price": 0, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 5, "price": 0, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 0, "price": 123456, "cost": 0, "disc_pct": 0, "vat_line": ""}], "vat": 8, "rec": {}}, "o_trong": {"lines": [{"qty": "", "price": "", "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": "3", "price": "45000", "cost": 0, "disc_pct": 0, "vat_line": ""}], "vat": "10", "rec": {}}, "lam_tron": {"lines": [{"qty": 3, "price": 123457, "cost": 0, "disc_pct": 7.5, "vat_line": ""}, {"qty": 2.5, "price": 33333, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 1, "price": 0.5, "cost": 0, "disc_pct": 0, "vat_line": ""}], "vat": 10, "rec": {}}, "nhieu_vat": {"lines": [{"qty": 4, "price": 453000, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 12, "price": 2345678, "cost": 0, "disc_pct": 0, "vat_line": 8}, {"qty": 1, "price": 12345678900, "cost": 0, "disc_pct": 0, "vat_line": 10}, {"qty": 7, "price": 19999, "cost": 0, "disc_pct": 0, "vat_line": 0}, {"qty": 3, "price": 1001, "cost": 0, "disc_pct": 0, "vat_line": 5}], "vat": 8, "rec": {}}, "giam_pct": {"lines": [{"qty": 4, "price": 453000, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 12, "price": 2345678, "cost": 0, "disc_pct": 0, "vat_line": 8}, {"qty": 7, "price": 19999, "cost": 0, "disc_pct": 0, "vat_line": 10}], "vat": 8, "rec": {"disc_mode": "pct", "disc_value": 3.7}}, "giam_tien": {"lines": [{"qty": 4, "price": 453000, "cost": 0, "disc_pct": 0, "vat_line": ""}, {"qty": 12, "price": 2345678, "cost": 0, "disc_pct": 0, "vat_line": 8}, {"qty": 7, "price": 19999, "cost": 0, "disc_pct": 0, "vat_line": 10}], "vat": 8, "rec": {"disc_mode": "amt", "disc_value": 1234567}}, "giam_qua": {"lines": [{"qty": 1, "price": 1000, "cost": 0, "disc_pct": 0, "vat_line": ""}], "vat": 10, "rec": {"disc_mode": "amt", "disc_value": 5000}}, "ck_cu_giam": {"lines": [{"qty": 3, "price": 123457, "cost": 0, "disc_pct": 7.5, "vat_line": 8}, {"qty": 5, "price": 99999, "cost": 0, "disc_pct": 2, "vat_line": ""}], "vat": 10, "rec": {"disc_mode": "pct", "disc_value": 5}}}, EXPECT = {"rong": {"gross": 0, "disc": 0, "sub": 0, "vat": 0, "total": 0, "groups": [], "dft": [0, 0, 0, 0]}, "so0": {"gross": 0, "disc": 0, "sub": 0, "vat": 0, "total": 0, "groups": [[8, 0, 0]], "dft": [0, 0, 0, 0]}, "o_trong": {"gross": 135000, "disc": 0, "sub": 135000, "vat": 13500, "total": 148500, "groups": [[10, 135000, 13500]], "dft": [0, 1, 13500, 134999]}, "lam_tron": {"gross": 425927, "disc": 0, "sub": 425927, "vat": 42592, "total": 468519, "groups": [[10, 425927, 42592]], "dft": [0, 1, 42593, 425925]}, "nhieu_vat": {"gross": 12375782032, "disc": 0, "sub": 12375782032, "vat": 1236964851, "total": 13612746883, "groups": [[0, 139993, 0], [5, 3003, 150], [8, 29960136, 2396811], [10, 12345678900, 1234567890]], "dft": [0, 1, 1237578203, 12375782031]}, "giam_pct": {"gross": 30100129, "disc": 1113705, "sub": 28986424, "vat": 2321610, "total": 31308034, "groups": [[8, 28851611, 2308129], [10, 134813, 13481]], "dft": [1113705, 1113706, 4012347, 30100128]}, "giam_tien": {"gross": 30100129, "disc": 1234567, "sub": 28865562, "vat": 2311930, "total": 31177492, "groups": [[8, 28731311, 2298505], [10, 134251, 13425]], "dft": [1234567, 1234568, 4121123, 30100128]}, "giam_qua": {"gross": 1000, "disc": 1000, "sub": 0, "vat": 0, "total": 0, "groups": [[10, 0, 0]], "dft": [0, 0, 0, 999]}, "ck_cu_giam": {"gross": 832588, "disc": 41629, "sub": 790959, "vat": 72587, "total": 863546, "groups": [[8, 325464, 26037], [10, 465495, 46550]], "dft": [41629, 41630, 120725, 832587]}};
console.log('— 1. Tổng tiền: giao diện (gọi Code.gs) = mốc công thức cũ');
for (const k in CASES) {
  const c = CASES[k], t = vm.runInContext('moneyTotals', ctx)(c.lines, c.vat, c.rec), e = EXPECT[k];
  const got = { gross: t.gross, disc: t.disc, sub: t.sub, vat: t.vat, total: t.total, groups: t.groups.map(g => [g.rate, g.base, g.vat]) };
  const want = { gross: e.gross, disc: e.disc, sub: e.sub, vat: e.vat, total: e.total, groups: e.groups };
  T(k + ': cộng ' + e.gross + ', giảm ' + e.disc + ', VAT ' + e.vat + ', tổng ' + e.total, JSON.stringify(got) === JSON.stringify(want), { got, want });
  const dft = [e.total, e.total - 1, Math.round(e.total * 0.9), 1].map(w => vm.runInContext('discForTotal_', ctx)(t.groups0, w));
  T(k + ': gõ tổng mong muốn → số tiền giảm như cũ', JSON.stringify(dft) === JSON.stringify(e.dft), { dft, want: e.dft });
}
console.log('— 2. Máy chủ (bản in, chuyển HĐ) = giao diện');
for (const k of ['nhieu_vat', 'giam_pct', 'giam_tien', 'ck_cu_giam', 'lam_tron']) {
  const c = CASES[k], q = Object.assign({ vat_pct: c.vat }, c.rec), s = vm.runInContext('quoteTotals_', ctx)(q, c.lines), e = EXPECT[k];
  T(k + ': quoteTotals_ = mốc', s.total === e.total && s.vat === e.vat && s.disc === e.disc, { s, e });
}
console.log('— 3. Thành tiền dòng, đơn giá sau CK, hệ số, %');
const F = n => vm.runInContext(n, ctx);
T('thành tiền dòng có CK cũ: 3 × 123.457 × (1 − 7,5%) = 342.593', F('lineAmount')({ qty: 3, price: 123457, disc_pct: 7.5 }) === 342593);
T('đơn giá sau CK làm tròn: 114.198', F('netPrice_')(123457, 7.5) === 114198);
T('ô trống → 0, không ra NaN', F('lineAmount')({ qty: '', price: '' }) === 0 && F('netPrice_')('', '') === 0);
T('HĐ / PO, mua hàng: bỏ qua CK%', F('lineAmount')({ qty: 2, price: 1000, disc_pct: 10 }, true) === 2000);
T('hệ số 1,37 × giá mua 9.000.000.000 → đơn giá 12.330.000.000 (tròn trăm)', F('coefPrice_')(9000000000, 1.37) === 12330000000);
T('giá mua 300.000, hệ số 1,51 → 453.000', F('coefPrice_')(300000, 1.51) === 453000);
T('đơn giá → hệ số 2 số lẻ: 2.345.678 / 1.800.000 = 1,3', F('coefOf_')(2345678, 1800000) === 1.3);
T('giá mua 0 → hệ số 0, không chia cho 0', F('coefOf_')(1000, 0) === 0);
T('đợt thanh toán 30% của 12.345.679 = 3.703.704', F('pctAmt_')(12345679, 30) === 3703704);
T('% theo tiền: 3.703.704 / 12.345.679 = 30%', F('pctOf_')(3703704, 12345679) === 30);
T('% khi tổng = 0 → 0', F('pctOf_')(5, 0) === 0);
T('giá trị có VAT 8%: 1.234.567 → 1.333.332', F('withVat_')(1234567, 8) === 1333332);
console.log('— 4. Không còn công thức tiền chép trong giao diện');
const ui = fs.readdirSync(path.join(__dirname, '../src')).filter(f => /^Js_.*\.html$/.test(f)).map(f => [f, fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')]);
const bads = [];
ui.forEach(([f, s]) => {
  [/function (vatGroups|discAmt|discGroups|discForTotal|lineVat)\(/, /\(1 - num\([^)]*disc_pct\) \/ 100\)/, /\/ *num\(l\.cost\) \* 100\) \/ 100/, /\/ 100\) \* 100;/, /\* 10000\) \/ 100/].forEach(re => { if (re.test(s)) bads.push(f + ' ' + re); });
});
T('Js_*.html không tự tính VAT / giảm giá / CK / hệ số / %', !bads.length, bads);
console.log(ok + ' đạt, ' + bad + ' lỗi');
