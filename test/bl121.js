// Bản 121: tờ khai trong quyết toán. Thông tin TK (Bill, kiện, kg, luồng, NCC) đọc từ IMPORT_DECLS, không chép; chi phí TK không cộng giá vốn.
// Không đổi cấu trúc: dùng cột có sẵn SETTLEMENT_LINES.decl_id, IMPORT_DECLS.channel.
const vm = require('vm'), path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-14T10:00:00+07:00') }), F = n => vm.runInContext(n, E.ctx), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const cu = A('save', { table: 'customers', rec: { name: 'Công ty QT 121' } }).data;
const p1 = A('save', { table: 'projects', rec: { name: 'Lake Side', customer_id: cu.id, status: 'Đang thực hiện' } }).data;
const tk1 = A('importSave', { rec: { decl_no: '107712100001', reg_date: '2026-12-05', release_date: '2026-12-06', exporter_name: 'Tomoken Co., Ltd', bill_no: 'HPH2612001', packages: 12, package_unit: 'CT', gross_kg: 845.5, channel: 'VANG' }, items: [{ line_no: 1, description: 'Bình chữa cháy', qty: 10, unit: 'Bình', tax_value: 5000000 }] });
T('tạo tờ khai 1', tk1.ok, tk1); const d1 = tk1.data.decl || tk1.data;
const tk2 = A('importSave', { rec: { decl_no: '107712100002', reg_date: '2026-12-10', release_date: '2026-12-11', exporter_name: 'Hochiki Asia', bill_no: 'SGN2612002', packages: 3, package_unit: 'PK', gross_kg: 120 }, items: [{ line_no: 1, description: 'Đầu báo khói', qty: 5, unit: 'Cái', tax_value: 2000000 }] });
const d2 = tk2.data.decl || tk2.data;
const tk3 = A('importSave', { rec: { decl_no: '107712100003', reg_date: '2026-12-12', exporter_name: 'X', status: 'HUY' }, items: [{ line_no: 1, description: 'Hàng hủy', qty: 1, unit: 'Cái', tax_value: 1 }] });
const d3 = tk3.data.decl || tk3.data;
F(`RT={user:RT.user,ss:RT.ss}; upsert_('IMPORT_DECLS', Object.assign({}, readTable_('IMPORT_DECLS').filter(function(x){return x.id==='${d3.id}';})[0], { status: 'HUY' }))`);
const costBefore = F(`RT={user:RT.user,ss:RT.ss}; JSON.stringify(readTable_('IMPORT_DECL_ITEMS').map(function(x){return [x.id,x.cost_unit];}))`);
const sid = A('settleOpen', {}).data.id;

console.log('— 1. Danh sách tờ khai để chọn');
let DL = A('settleDecls', {}).data;
T('mới nhất trước, bỏ tờ khai hủy', DL.length === 2 && DL[0].id === d2.id && DL[1].id === d1.id && !DL.some(x => x.id === d3.id), DL.map(x => x.decl_no));
const i1 = DL[1];
T('thông tin đọc từ tờ khai: Bill, ngày ĐK, kiện, kg, luồng, NCC', i1.bill_no === 'HPH2612001' && i1.reg_date === '2026-12-05' && i1.packages === 12 && i1.package_unit === 'CT' && i1.gross_kg === 845.5 && i1.channel === 'VANG' && i1.channel_label === 'Vàng' && i1.supplier === 'Tomoken Co., Ltd', i1);
T('tờ khai chưa có luồng: channel trống', DL[0].channel === '' && DL[0].channel_label === '');

console.log('— 2. Thêm chi phí theo tờ khai');
let r = A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d1.id, type: 'Hải quan', amount: 1500000, note: 'Phí dịch vụ HQ', date: '2026-12-06' } });
T('thêm chi phí Hải quan cho TK1', r.ok && r.data.decl_id === d1.id, r);
A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d1.id, type: 'Vận chuyển cảng / sân bay về kho', amount: 2200000 } });
A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d2.id, type: 'Bốc xếp', amount: 300000 } });
T('thiếu tờ khai → báo lỗi', /Chọn tờ khai/.test(A('settleLineSave', { line: { settle_id: sid, kind: 'TK', type: 'Khác', amount: 5 } }).error || ''));
T('tờ khai không tồn tại → báo lỗi', /Chọn tờ khai/.test(A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: 'TKxx', type: 'Khác', amount: 5 } }).error || ''));
T('tờ khai đã hủy → báo lỗi', /đã hủy/.test(A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d3.id, type: 'Khác', amount: 5 } }).error || ''));
T('thiếu loại chi phí → báo lỗi', /loại chi phí/.test(A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d1.id, type: '', amount: 5 } }).error || ''));
let G = A('settleGet', { id: sid }).data;
T('nhóm theo tờ khai, đúng thứ tự, cộng từng tờ khai', G.decls.length === 2 && G.decls[0].decl.id === d1.id && G.decls[0].lines.length === 2 && G.decls[0].sub === 3700000 && G.decls[1].sub === 300000, G.decls.map(x => [x.decl.decl_no, x.sub]));
T('tổng chi gồm chi phí tờ khai 4.000.000', G.settle.totals.tk === 4000000 && G.settle.totals.total === 4000000);
T('đầu khối TK có Bill / kiện / kg / luồng', G.decls[0].decl.bill_no === 'HPH2612001' && G.decls[0].decl.gross_kg === 845.5 && G.decls[0].decl.channel === 'VANG');
T('danh sách quyết toán: 2 tờ khai', A('settleList', {}).data[0].n_decls === 2);
T('chọn lại: tờ khai báo "có trong QT2612-001"', A('settleDecls', {}).data.find(x => x.id === d1.id).in_settles.join() === 'QT2612-001');
T('chi phí tờ khai KHÔNG đổi giá vốn dòng hàng', F(`JSON.stringify(readTable_('IMPORT_DECL_ITEMS').map(function(x){return [x.id,x.cost_unit];}))`) === costBefore);
T('sửa thông tin TK (Bill) → quyết toán tự hiện mới (không chép)', (() => { F(`RT={user:RT.user,ss:RT.ss}; upsert_('IMPORT_DECLS', Object.assign({}, readTable_('IMPORT_DECLS').filter(function(x){return x.id==='${d1.id}';})[0], { bill_no: 'HPH-MOI' }))`); return A('settleGet', { id: sid }).data.decls[0].decl.bill_no === 'HPH-MOI'; })());

console.log('— 3. Luồng chọn tay khi file chưa có');
r = A('settleDeclChannel', { id: d2.id, channel: 'XANH' });
T('ghi luồng Xanh vào tờ khai 2', r.ok && r.data.channel === 'XANH' && A('importGet', { id: d2.id }).data.decl.channel === 'XANH', r);
T('tờ khai đã có luồng từ file → không đổi ở đây', /đã có luồng/.test(A('settleDeclChannel', { id: d1.id, channel: 'DO' }).error || ''));
T('luồng lạ → báo lỗi', /Chọn luồng/.test(A('settleDeclChannel', { id: d2.id, channel: 'TIM' }).error || ''));

console.log('— 4. Xóa tờ khai');
T('trang tờ khai không kèm chi phí quyết toán (anh dặn 14/12)', A('importGet', { id: d1.id }).data.settle_lines === undefined);
T('xóa tờ khai đang có chi phí QT → chặn, nêu mã QT', /QT2612-001/.test(A('importRemove', { id: d1.id }).error || '') && A('importGet', { id: d1.id }).ok);
G.decls[1].lines.forEach(l => A('settleLineRemove', { id: l.id }));
T('xóa hết dòng của TK2 → xóa được tờ khai', A('importRemove', { id: d2.id }).ok);

console.log('— 5. Quyết toán đã gửi: khóa dòng tờ khai, luồng vẫn đúng');
F(`RT={user:RT.user,ss:RT.ss}; upsert_('SETTLEMENTS', Object.assign({}, settleById_('${sid}'), { status: 'DA_GUI' }))`);
T('thêm/xóa chi phí TK trong QT đã gửi → báo lỗi', /đang khóa/.test(A('settleLineSave', { line: { settle_id: sid, kind: 'TK', decl_id: d1.id, type: 'Khác', amount: 5 } }).error || '') && /đang khóa/.test(A('settleLineRemove', { id: G.decls[0].lines[0].id }).error || ''));
T('dòng cũ trỏ tờ khai đã mất vẫn đọc được', (() => { F(`RT={user:RT.user,ss:RT.ss}; upsert_('SETTLEMENT_LINES', { id: 'QLold', settle_id: '${sid}', kind: 'TK', decl_id: 'TKmat', type: 'Khác', amount: 1000, line_no: 9 })`); const x = A('settleGet', { id: sid }).data.decls.find(g => g.decl.id === 'TKmat'); return x && x.decl.missing && x.sub === 1000; })());

console.log(`\nbl121: ${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);
