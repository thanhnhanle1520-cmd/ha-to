// Bản 105: tách SĐT người nhận (DELIVERIES.receiver_phone — ĐỔI CẤU TRÚC, cột mới), in Đại diện / Điện thoại đúng; Hãng - Xuất xứ cũ in 2 dòng;
// cột Model khi in theo lựa chọn (p.model); chứng nhận xuất xưởng in từng dòng (id#n).
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-12T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const RS = s => JSON.stringify(F('rcvSplit_')(s));

console.log('— 1. Tách tên / số máy trong ô Người nhận cũ');
T('chỉ có số "0777.725.416" → tên trống, SĐT 0777.725.416', RS('0777.725.416') === '{"name":"","phone":"0777.725.416"}', RS('0777.725.416'));
T('"Anh Toàn 0909 123 456" → tên Anh Toàn, SĐT 0909 123 456', RS('Anh Toàn 0909 123 456') === '{"name":"Anh Toàn","phone":"0909 123 456"}', RS('Anh Toàn 0909 123 456'));
T('"Mr. Hùng - SĐT: 0912.345.678" → tên Mr. Hùng', JSON.parse(RS('Mr. Hùng - SĐT: 0912.345.678')).name === 'Mr. Hùng' && JSON.parse(RS('Mr. Hùng - SĐT: 0912.345.678')).phone === '0912.345.678', RS('Mr. Hùng - SĐT: 0912.345.678'));
T('chỉ có tên → giữ nguyên, không SĐT', RS('Chị Lan kho B') === '{"name":"Chị Lan kho B","phone":""}');
T('số ngắn (mã kho 12) không coi là SĐT', JSON.parse(RS('Kho 12')).phone === '');

const cu = A('save', { table: 'customers', rec: { name: 'Công ty CP Cơ điện Đoàn Nhất', phone: '0909 911 004' } }).data;
const pj = A('save', { table: 'projects', rec: { name: 'Mô hình chùa Quan Âm', customer_id: cu.id } }).data;
const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'VTCCVCG00053', sign_date: '2026-12-01', vat_pct: 10 }, items: [{ name: 'Bảng nội quy PCCC', spec: 'Kích thước 600x400', brand: 'Ha to - Việt Nam', unit: 'Cái', qty: 41, price: 150000 }, { name: 'Bảng tiêu lệnh PCCC', brand: 'Ha To', origin: 'Việt Nam', unit: 'Cái', qty: 41, price: 150000 }] }).data.doc;
const its = A('get', { table: 'docs', id: po.id }).data.items;

console.log('— 2. Lưu phiếu giao: ô Người nhận ghi kèm số → tách sang SĐT người nhận');
const dl = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-12', status: 'DA_GIAO', deliverer: 'Mr. Toàn', receiver: '0777.725.416' }, items: its.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 41 })) }).data.delivery;
const g = A('get', { table: 'deliveries', id: dl.id }).data.delivery || A('get', { table: 'deliveries', id: dl.id }).data;
T('lưu: receiver trống, receiver_phone 0777.725.416', g.receiver === '' && g.receiver_phone === '0777.725.416', { r: g.receiver, p: g.receiver_phone });
let H = A('export', { kind: 'bbgh', id: dl.id, format: 'html' }).data.html;
T('BBGH: Điện thoại bên B = 0777.725.416 (không lấy số công ty khách)', /Điện thoại: 0777\.725\.416/.test(H) && !/Đại diện: 0777/.test(H), (H.match(/Đại diện:[^<]*/) || [''])[0]);
const dl2 = A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-12', status: 'NHAP', receiver: 'Anh Hải', receiver_phone: '0988 111 222' }, items: [{ doc_id: po.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 0 }] }).data.delivery;
H = A('export', { kind: 'bbgh', id: dl2.id, format: 'html' }).data.html;
T('có cả 2 ô: Đại diện Anh Hải, Điện thoại 0988 111 222', /Đại diện: Anh Hải/.test(H) && /Điện thoại: 0988 111 222/.test(H), (H.match(/Đại diện:[^<]*/) || [''])[0]);
T('chạy lại lưu cùng dữ liệu → không đổi', (() => { A('save', { table: 'deliveries', force: true, rec: Object.assign({}, g), items: its.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 41 })) }); const g2 = A('get', { table: 'deliveries', id: dl.id }).data; const x = g2.delivery || g2; return x.receiver === '' && x.receiver_phone === '0777.725.416'; })());

console.log('— 3. Thương hiệu / Xuất xứ in 2 dòng (cả dòng cũ ghi "Hãng - Nước" chung 1 ô)');
H = A('export', { kind: 'bbgh', id: dl.id, format: 'html' }).data.html;
T('dòng cũ "Ha to - Việt Nam" → Ha to<br>Việt Nam', /Ha to<br>Việt Nam/.test(H));
T('dòng tách sẵn → Ha To<br>Việt Nam', /Ha To<br>Việt Nam/.test(H));
T('dữ liệu giữ nguyên (brand vẫn "Ha to - Việt Nam")', A('get', { table: 'docs', id: po.id }).data.items[0].brand === 'Ha to - Việt Nam');

console.log('— 4. Cột Model khi in: tự động / luôn in / không in');
const has = h => /<th[^>]*>Model<\/th>|>MODEL<\/th>/.test(h);
T('tự động: không dòng nào có model → không in cột Model', !has(A('export', { kind: 'bbgh', id: dl.id, format: 'html' }).data.html));
T('luôn in (model=1) → có cột Model', has(A('export', { kind: 'bbgh', id: dl.id, format: 'html', model: '1' }).data.html));
const q = A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Van góc', model: 'D50', unit: 'Cái', qty: 1, price: 450000 }] }).data.quote;
const qa = A('export', { kind: 'quote', id: q.id, format: 'html' }).data.html, q0 = A('export', { kind: 'quote', id: q.id, format: 'html', model: '0' }).data.html;
T('báo giá có model: tự động in cột Model; model=0 thì bỏ', has(qa) && /D50/.test(qa) && !has(q0) && !/D50/.test(q0));
T('báo giá bỏ cột Model: dòng tổng vẫn đúng cột (colspan 6)', /colspan="6"/.test(q0) && /colspan="7"/.test(qa));
const hd = A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '01/HĐ', sign_date: '2026-12-01', vat_pct: 10 }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }] }).data.doc;
const hh = A('export', { kind: 'hd', id: hd.id, format: 'html' }).data.html;
T('HĐ không có model: không in cột MODEL, dòng tổng colspan 6', !has(hh) && /colspan="6"/.test(hh));

console.log('— 5. Chứng nhận xuất xưởng: mỗi dòng 1 file');
const ct = A('save', { table: 'certs', rec: { project_id: pj.id, doc_id: po.id, delivery_id: dl.id, issue_date: '2026-12-12', items: [{ name: 'Bảng nội quy', model: 'NQ-01', qty: 41, unit: 'Cái', params: [] }, { name: 'Bảng tiêu lệnh', model: 'TL-02', qty: 41, unit: 'Cái', params: [] }] } });
const cid = (ct.data.cert || ct.data).id;
const ci = A('certItems', { id: cid }).data;
T('certItems: 2 dòng', ci.items.length === 2 && ci.items[1].name === 'Bảng tiêu lệnh', ci);
const c1 = A('export', { kind: 'cnxx', id: cid + '#1', format: 'html' }).data, c2 = A('export', { kind: 'cnxx', id: cid + '#2', format: 'html' }).data;
T('id#1 chỉ có dòng 1, id#2 chỉ có dòng 2', /Bảng nội quy/.test(c1.html) && !/Bảng tiêu lệnh/.test(c1.html) && /Bảng tiêu lệnh/.test(c2.html) && !/Bảng nội quy/.test(c2.html));
T('tên file có số dòng: CNXX_<mã>_dong01 / _dong02', /_dong01/.test(c1.name) && /_dong02/.test(c2.name), [c1.name, c2.name]);
const all = A('export', { kind: 'cnxx', id: cid, format: 'html' }).data.html;
T('không có #n → vẫn in đủ như cũ', /Bảng nội quy/.test(all) && /Bảng tiêu lệnh/.test(all));
T('dòng không tồn tại → báo lỗi tiếng Việt', /không có dòng hàng thứ 5/.test(A('export', { kind: 'cnxx', id: cid + '#5', format: 'html' }).error || ''));
// tên file mặc định có ký hiệu chứng từ (xem trước PDF: <title> = tên file)
const tt = k => { const r = A('export', { kind: k, id: k === 'cnxx' ? cid + '#1' : dl.id, format: 'html' }).data; return [r.name || r.fname || '', (r.html.match(/<title>([^<]*)</) || [])[1]]; };
[['tbgh', /^TBGH_/], ['bbgh', /^BBGH_/], ['bbct', /^BBGNCT_/], ['cnxx', /^XX_.*_dong01/]].forEach(([k, re]) => { const [n, t] = tt(k); T(k + ': tên file + tiêu đề xem trước bắt đầu bằng ký hiệu (' + t + ')', re.test(t) && (!n || re.test(n)), [n, t]); });
console.log('— 6. Cỡ chữ in theo NĐ 30/2020 (mọi mẫu dùng chung BASE_CSS)');
const BB = A('export', { kind: 'bbgh', id: dl.id, format: 'html' }).data.html;
T('nội dung 13pt, tên chứng từ 15pt, bảng 12pt (trước 13px ≈ 10pt)', /body\{font-size:13pt/.test(BB) && /h1\{font-size:15pt/.test(BB) && /th,td\{[^}]*font-size:12pt/.test(BB));
T('lề BBGH giữ 20 · 15 · 20 · 30 mm', /padding:0 15mm 0 30mm/.test(BB) && /thead>tr>td\{height:20mm\}/.test(BB));
T('chữ ký 13pt, (Ký, ghi rõ họ tên) 12pt', /\.sig td\{[^}]*font-size:13pt/.test(BB) && /\.sig td i\{font-size:12pt/.test(BB));
const HD = A('export', { kind: 'hd', id: hd.id, format: 'html' }).data.html;
T('HĐ/PO: bảng có tiền 11,5pt (class mn)', /<table class="mn"/.test(HD) && /table\.mn td[^{]*\{font-size:11\.5pt/.test(HD));
console.log(ok + ' đạt, ' + bad + ' lỗi');
process.exit(bad ? 1 : 0);
