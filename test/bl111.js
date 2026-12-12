// Bản 111: gợi ý cặp Thương hiệu → Xuất xứ (lineSuggest.brand_origins), xuất xứ dùng nhiều nhất đứng đầu. Không đổi dữ liệu.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-12T10:00:00+07:00') }), A = (a, p) => { const r = E.X.api(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách TH 111' } });
const pj = A('save', { table: 'projects', rec: { name: 'Dự án TH 111', customer_id: cu.id } });
A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [{ name: 'Đầu báo khói', brand: 'Tomoken', origin: 'Malaysia', unit: 'Cái', qty: 1, price: 1 }, { name: 'Đầu báo nhiệt', brand: 'TOMOKEN ', origin: 'Malaysia', unit: 'Cái', qty: 1, price: 1 }, { name: 'Chuông', brand: 'Tomoken', origin: 'Việt Nam', unit: 'Cái', qty: 1, price: 1 }, { name: 'Tủ', brand: 'Ha To', origin: 'Việt Nam', unit: 'Cái', qty: 1, price: 1 }, { name: 'Lăng', brand: 'Không XX', unit: 'Cái', qty: 1, price: 1 }] });
A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-02', vat_pct: 10 }, items: [{ name: 'Bình bột', brand: 'Dragon', origin: 'Trung Quốc', unit: 'Bình', qty: 1, price: 1 }] });
const r = A('lineSuggest', {}), bo = r.brand_origins || {};
T('trả brand_origins theo thương hiệu (chữ thường, bỏ khoảng trắng)', bo.tomoken && bo['ha to'] && bo.dragon, Object.keys(bo));
T('Tomoken: Malaysia (2 lần) đứng trước Việt Nam (1 lần)', JSON.stringify(bo.tomoken) === JSON.stringify(['Malaysia', 'Việt Nam']), bo.tomoken);
T('học cả dòng HĐ/PO: Dragon → Trung Quốc', JSON.stringify(bo.dragon) === JSON.stringify(['Trung Quốc']), bo.dragon);
T('thương hiệu chưa có xuất xứ → không có cặp', !bo['không xx'], bo['không xx']);
T('danh sách cũ (brands/origins/units) giữ nguyên', r.brands.indexOf('Tomoken') >= 0 && r.origins.indexOf('Việt Nam') >= 0 && r.units.indexOf('Cái') >= 0, r);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
