// Bản 116: dán số từ Excel "500,000" (1 dấu phẩy nghìn) không còn thành 500; nhập file ô chữ "500.000" không còn thành 500.
// Quy tắc chung: 1 dấu + đúng 3 số sau (1–3 số trước) = dấu nghìn; 1–2 số sau = thập phân; có cả 2 dấu: dấu sau cùng là thập phân.
const fs = require('fs'), path = require('path'), vm = require('vm');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
const fn = (s, name) => { const i = s.indexOf('function ' + name + '('); let d = 0, j = s.indexOf('{', i); for (let k = j; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}' && !--d) return s.slice(i, k + 1); } };
const ctx = {}; vm.createContext(ctx); vm.runInContext(fn(src('Js_core.html'), 'numVN') + fn(src('Js_import.html'), 'numIn'), ctx);
const cases = [['500,000', 500000], ['150,000', 150000], ['2,000', 2000], ['-500,000', -500000], ['500.000', 500000], ['150.000', 150000], ['1,500,000', 1500000], ['1.500.000', 1500000],
  ['16,5', 16.5], ['1,25', 1.25], ['16.5', 16.5], ['1.234,5', 1234.5], ['1,234.5', 1234.5], ['12,3456', 12.3456], ['1500000', 1500000]];
for (const f of ['numVN', 'numIn']) {
  const got = cases.map(c => vm.runInContext(f + '(' + JSON.stringify(c[0]) + ')', ctx));
  T(f + ': 500,000 / 150,000 / 500.000 → nghìn; 16,5 / 1,25 → thập phân; số triệu, có cả 2 dấu như cũ', cases.every((c, i) => got[i] === c[1]), cases.map((c, i) => c[0] + '→' + got[i]).filter((x, i) => got[i] !== cases[i][1]));
}
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
