// Bản 154: biên bản giao — dự án "Theo khách" không in dòng Dự án; tên công ty bên A, B in đậm; tên Người giao in dưới ĐẠI DIỆN BÊN GIAO (chừa chỗ ký),
// ĐẠI DIỆN BÊN NHẬN không in tên. Áp cả BBGNCT; TBGH / phiếu bảo hành không in tên dự án "Theo khách".
const path = require('path'); const { makeEnv } = require('./harness2');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const E = makeEnv(path.join(__dirname, '../src/Code.gs'), { now: new Date('2026-12-19T10:00:00+07:00') }), A = (a, p) => E.X.api(a, p);
A('taskList', {});
const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const sig = h => (h.match(/<table class="sig"[\s\S]*?<\/table>/g) || []).pop() || '';
const items = [{ name: 'Đầu phun DN15', unit: 'Cái', qty: 20, price: 100000 }];
function mk(cuName, pjRec, dlRec) {
  const cu = A('save', { table: 'customers', rec: { name: cuName } }).data;
  const pj = A('save', { table: 'projects', rec: Object.assign({ customer_id: cu.id }, pjRec) }).data;
  const po = A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-10' }, items }).data.doc;
  const its = A('get', { table: 'docs', id: po.id }).data.items;
  const dl = A('save', { table: 'deliveries', force: true, rec: Object.assign({ project_id: pj.id, date: '2026-12-19', status: 'DA_GIAO' }, dlRec), items: its.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: i.unit, qty: 20 })) }).data.delivery;
  return { cu, pj, dl };
}
const X = (k, id) => A('export', { kind: k, id, format: 'html' }).data.html;
console.log('— 1. Dự án Theo khách + có Người giao (kèm SĐT)');
const a = mk('CÔNG TY MINH HẢI', { name: 'Theo khách – CÔNG TY MINH HẢI', kind: 'LE' }, { deliverer: 'Lê Thanh Nhân 0909 123 456', receiver: 'Anh Tú' });
['bbgh', 'bbct'].forEach(k => {
  const h = X(k, a.dl.id), t = txt(h), s = sig(h);
  T(k + ': không in dòng "Dự án:" khi dự án Theo khách', !/Dự án:/.test(t) && !/Theo khách/.test(t), t.slice(0, 400));
  T(k + ': dòng Căn cứ không bị thụt lề trái', /<p style="margin:2px 0 8px">Căn cứ/.test(h), (h.match(/<p style="[^"]*">Căn cứ/) || [''])[0]);
  T(k + ': tên công ty bên A in đậm', /<b>BÊN GIAO \(Bên A\): [^<]+<\/b>/.test(h));
  T(k + ': tên công ty bên B in đậm', /<b>BÊN NHẬN \(Bên B\): CÔNG TY MINH HẢI<\/b>/.test(h));
  T(k + ': tên người giao (bỏ SĐT) in dưới ĐẠI DIỆN BÊN GIAO, sau chỗ ký', /ĐẠI DIỆN BÊN GIAO<\/b><br><i>\(Ký, ghi rõ họ tên\)<\/i>(<br>){6}<b>Lê Thanh Nhân<\/b><\/td>/.test(s) && !/0909/.test(s), s);
  T(k + ': ĐẠI DIỆN BÊN NHẬN không in tên', !/Anh Tú/.test(s) && /ĐẠI DIỆN BÊN NHẬN<\/b><br><i>\(Ký, ghi rõ họ tên\)<\/i><br><br><br><br><\/td>/.test(s), s);
});
const tb = txt(X('tbgh', a.dl.id));
T('TBGH: không ghi "cho công trình Theo khách"', !/Theo khách/.test(tb) && /kế hoạch giao hàng như sau/.test(tb), tb.slice(0, 600));
console.log('— 2. Dự án thường, chưa nhập Người giao');
const b = mk('Khách 154', { name: 'Nhà xưởng ABC' }, {});
const hb = X('bbgh', b.dl.id), sb = sig(hb);
T('dự án thường: vẫn in "Dự án: Nhà xưởng ABC"', /Dự án: <b>Nhà xưởng ABC<\/b>/.test(hb));
T('chưa nhập Người giao: ô ký giữ như cũ (không có tên)', /ĐẠI DIỆN BÊN GIAO<\/b><br><i>\(Ký, ghi rõ họ tên\)<\/i><br><br><br><br><\/td>/.test(sb), sb);
T('TBGH dự án thường: "cho công trình Nhà xưởng ABC"', /cho công trình <b>Nhà xưởng ABC<\/b>/.test(X('tbgh', b.dl.id)));
console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);
