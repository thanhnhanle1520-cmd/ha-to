// Bản 119: gợi ý Thương hiệu gọn — dòng cũ ghi "Hãng - Nước" trong ô Thương hiệu được tách (không sửa dữ liệu); gộp hoa/thường lấy cách viết dùng nhiều nhất.
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-14T10:00:00+07:00') }), A = (a, p) => { const r = E.X.api(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Khách TH 119' } });
const pj = A('save', { table: 'projects', rec: { name: 'Dự án TH 119', customer_id: cu.id } });
const it = (name, brand, origin) => ({ name, brand, origin, unit: 'Cái', qty: 1, price: 1 });
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [
  it('Tủ 1', 'Ha To', 'Việt Nam'), it('Tủ 2', 'Ha To', 'Việt Nam'),
  it('Tủ cũ', 'Ha To - Việt Nam', ''),              // dòng cũ trước bản 103: gộp trong ô Thương hiệu
  it('Tủ cũ 2', 'HA TO - Việt Nam', 'Việt Nam'),      // gộp + ô Xuất xứ trùng phần sau
  it('Đầu báo', 'Tomoken - Malaysia', ''),            // hãng chỉ có ở dạng gộp
  it('Van', 'Tyco - Johnson', 'Mỹ'),                  // dấu " - " là tên hãng (xuất xứ khác) → giữ nguyên
  it('Lăng', 'Không Rõ - Abc', ''),                   // phần sau không phải xuất xứ đã biết → giữ nguyên
  it('Bình', 'ha to', 'Việt Nam')] });
const r = A('lineSuggest', {}), bo = r.brand_origins || {};
T('không còn gợi ý dạng gộp "Ha To - Việt Nam"', !r.brands.some(b => /^ha to - /i.test(b)), r.brands);
T('Ha To chỉ 1 lần, giữ cách viết dùng nhiều nhất "Ha To"', r.brands.filter(b => b.toLowerCase() === 'ha to').length === 1 && r.brands.indexOf('Ha To') >= 0, r.brands);
T('Ha To đứng đầu (dùng nhiều nhất, cộng cả dòng gộp)', r.brands[0] === 'Ha To', r.brands);
T('tách "Tomoken - Malaysia" khi Malaysia là xuất xứ đã biết? (chưa biết → giữ)', r.brands.indexOf('Tomoken - Malaysia') >= 0, r.brands);
T('"Tyco - Johnson" có xuất xứ Mỹ khác → giữ nguyên', r.brands.indexOf('Tyco - Johnson') >= 0, r.brands);
T('"Không Rõ - Abc" giữ nguyên', r.brands.indexOf('Không Rõ - Abc') >= 0, r.brands);
T('cặp Ha To → Việt Nam học cả từ dòng gộp', JSON.stringify(bo['ha to']) === JSON.stringify(['Việt Nam']) && !bo['ha to - việt nam'], bo);
T('Xuất xứ không bị trùng', r.origins.filter(o => o.toLowerCase() === 'việt nam').length === 1, r.origins);
// Malaysia trở thành xuất xứ đã biết khi có dòng khác ghi Malaysia
A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [it('Chuông', 'Hochiki', 'Malaysia')] });
const r2 = A('lineSuggest', {});
T('Malaysia đã biết → "Tomoken - Malaysia" tách thành Tomoken', r2.brands.indexOf('Tomoken') >= 0 && r2.brands.indexOf('Tomoken - Malaysia') < 0 && JSON.stringify(r2.brand_origins.tomoken) === '["Malaysia"]', r2);
const qi = A('get', { table: 'quotes', id: q.quote.id });
T('dữ liệu cũ giữ nguyên (không sửa ô Thương hiệu)', JSON.stringify(qi).indexOf('Ha To - Việt Nam') >= 0);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
