// Bản 221: tổng quan dự án (việc cần xử lý → 4–5 số lớn → tiến độ → từng HĐ / PO → phần phụ đóng sẵn) + điện thoại: bảng thành danh sách, nút chính ghim đáy.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), t = s => E(`(e=>e?e.textContent:'')(document.querySelector(${JSON.stringify(s)}))`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!m }); await size(1366, 800);
  const go = async (h, ms) => { await E(`MEMO={};S.draftCtl&&S.draftCtl.clear();location.hash=${JSON.stringify(h)}`); await sleep(ms || 2000); await E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`); };
  const vis = s => E(`[...document.querySelectorAll(${JSON.stringify(s)})].filter(e=>e.offsetParent||(e.getClientRects().length&&getComputedStyle(e).position==='fixed')).length`), noX = () => E(`document.documentElement.scrollWidth<=innerWidth+1`);
  const day = n => { const d = new Date(Date.now() + 7 * 36e5 + n * 864e5); return d.toISOString().slice(0, 10); }, vn = d => d.split('-').reverse().join('/');
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A', phone: '0900 000 000' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Khu nhà ở Mẫu', customer_id: cu.id, address: 'Phường Mẫu', receiver: 'Anh Mẫu', status: 'Đang thực hiện' } })).data;
  const mk = async (rec, items) => { const d = (await A('save', { table: 'docs', rec: Object.assign({ project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, rec), items })).data.doc; return { d, it: (await A('get', { table: 'docs', id: d.id })).data.items }; };
  const hd = await mk({ type: 'HD', doc_no: '15/2026/HĐ', sign_date: day(-40), delivery_date: day(5) }, [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 1000000, cost: 700000, vat_line: 10 }, { name: 'Bình bột ABC', unit: 'Bình', qty: 10, price: 500000, cost: 300000, vat_line: 8 }]);
  const po = await mk({ type: 'PO', ext: { po_kind: 'own' }, doc_no: '283/PO/MAU', sign_date: day(-20), delivery_date: day(-2) }, [{ name: 'Lăng phun DN65', unit: 'Cái', qty: 20, price: 100000, cost: 80000, vat_line: 10 }]);
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: day(-3), status: 'DA_GIAO' }, items: [{ doc_id: hd.d.id, doc_item_id: hd.it[0].id, name: 'Tủ chữa cháy', unit: 'Cái', qty: 4 }, { doc_id: hd.d.id, doc_item_id: hd.it[1].id, name: 'Bình bột ABC', unit: 'Bình', qty: 5 }] });
  await A('save', { table: 'payments', force: true, rec: { project_id: pj.id, doc_id: hd.d.id, kind: 'PHAI_THU', amount: 1100000, date: day(-1) } });
  await E(`MEMO={};reloadLookups()`); await sleep(400);

  console.log('— 1. Số từng HĐ, PO có VAT, cộng lại bằng số dự án');
  // giao HĐ: 4×1.000.000×1,1 + 5×500.000×1,08 = 4.400.000 + 2.700.000 = 7.100.000; giá trị HĐ 11.000.000 + 5.400.000 = 16.400.000; PO 2.200.000
  const B = (await A('projectBundle', { id: pj.id })).data, G = B.money.groups, g = id => G.rows.find(x => x.id === id);
  T('HĐ: giá trị 16.400.000, đã giao 7.100.000, còn 9.300.000, thu 1.100.000, còn phải thu 6.000.000', JSON.stringify(['value_v', 'done_v', 'left_v', 'got', 'owe'].map(k => g(hd.d.id)[k])) === '[16400000,7100000,9300000,1100000,6000000]', g(hd.d.id));
  T('PO ngoài HĐ: 2.200.000, chưa giao, chưa phải thu', g(po.d.id).value_v === 2200000 && g(po.d.id).done_v === 0 && g(po.d.id).owe === 0, g(po.d.id));
  T('cộng = số dự án (giá trị, đã giao, còn phải thu)', G.total.value_v === Math.round(B.summary.value_vat) && G.total.done_v === Math.round(B.summary.revenue_vat) && G.total.owe === Math.round(B.summary.revenue_vat - B.money.paid), [G.total, B.summary.value_vat, B.summary.revenue_vat, B.money.paid]);

  console.log('— 2. Trang tổng quan (máy tính)');
  await go('#/project/' + pj.id, 2800);
  const al = await t('#pjAlert'); T('việc cần xử lý: PO trễ hẹn giao 2 ngày, bấm mở bước Giao hàng', /283\/PO\/MAU trễ hẹn giao 2 ngày/.test(al) && (await E(`document.querySelector('#pjAlert a').getAttribute('href')`)) === `#/project/${pj.id}/deliveries/${po.d.id}`, al);
  T('số lớn đúng', /18\.600\.000/.test(await t('#pkVal')) && /7\.100\.000/.test(await t('#pkDel')) && /1\.100\.000/.test(await t('#pkGot')) && /6\.000\.000/.test(await t('#pkDue')), await t('#pjKpi'));
  T('cỡ số lớn 20–24 px', await E(`(f=>f>=20&&f<=24)(parseFloat(getComputedStyle(document.querySelector('#pkDue .v')).fontSize))`));
  T('5 bước có nhãn; Giao hàng "Trễ 1 văn bản"', (await E(`document.querySelectorAll('#pjProg .pj5-i').length`)) === 5 && /4\. Giao hàngTrễ 1 văn bản/.test(await t('#pjProg')) && /1 HĐ, 1 PO/.test(await t('#pjProg')), await t('#pjProg'));
  const hdr = await E(`[...document.querySelectorAll('#pjGroups th')].map(x=>x.textContent).join('|')`); T('bảng theo từng HĐ, PO 6 cột', hdr === 'Số văn bản|Giá trị|Đã giao|Còn phải giao|Còn phải thu|Hẹn giao', hdr);
  T('hẹn giao: HĐ ghi ngày, PO báo trễ', (await t(`#pjGroups tr[data-id="${hd.d.id}"]`)).endsWith(vn(day(5))) && (await t(`#pjGroups tr[data-id="${po.d.id}"]`)).endsWith(vn(day(-2)) + ', trễ'), await t('#pjGroups'));
  T('phần phụ đóng sẵn, bấm mở được', await E(`[...document.querySelectorAll('.pjf,.pjk-d')].length>=4&&[...document.querySelectorAll('.pjf,.pjk-d')].every(d=>!d.open)`)); await E(`document.querySelector('#pjKl>summary').click()`); await sleep(200); T('khối lượng từng mặt hàng hiện 3 dòng', await vis('#klCard tbody tr') === 3);
  T('"Thông tin khác" có người nhận', /Anh Mẫu/.test(await t('.pjx'))); T('không tràn ngang; không có thanh nút điện thoại', await noX() && await vis('.mbar') === 0);

  console.log('— 3. Điện thoại 390 px');
  await size(390, 844, true); await go('#/docs', 2500);
  const L = await E(`(()=>{const tr=document.querySelector('#view tr[data-id="${po.d.id}"]'),q=s=>{const e=tr.querySelector(s);return e&&e.getClientRects().length?e.innerText.trim():''};return {h:document.querySelector('#view table.mt thead').getClientRects().length,d:getComputedStyle(tr).display,t:q('td.mt'),b:q('td.mb'),s:q('td.ms'),f:q('td.mf'),v:q('td.mv'),n:[...tr.cells].filter(x=>x.getClientRects().length).length}})()`);
  T('HĐ / PO thành danh sách: số, tình trạng, dự án + khách, số tiền; ẩn hàng tiêu đề', !L.h && L.d === 'grid' && /283\/PO\/MAU/.test(L.t) && L.b === 'Trễ 2 ngày' && /Khu nhà ở Mẫu/.test(L.s) && /CƠ ĐIỆN MẪU A/.test(L.s) && /0%/.test(L.f) && L.v === '2.000.000' && L.n === 5, L);
  T('nút + Văn bản ghim đáy, cao ≥ 44 px', await E(`(e=>{const r=e.getBoundingClientRect();return getComputedStyle(e).position==='fixed'&&r.bottom>innerHeight-30&&r.height>=44})(document.querySelector('#view button.madd'))`));
  await E(`document.querySelector('.flt>button').click()`); await sleep(200); await E(`[...document.querySelectorAll('.flt label.only-sm input')][0].click()`); await sleep(200); T('Chọn nhiều dòng: hiện ô chọn trong danh sách', await vis('#view table.mt tbody td.ck') >= 2);
  for (const r of ['quotes', 'projects', 'purchases', 'customers', 'suppliers', 'deliveries', 'stock', 'pricelist']) { await go('#/' + r, 1800); T('không tràn ngang: ' + r, await noX()); }
  await go('#/project/' + pj.id, 2600); T('dự án: nút Gọi khách đúng số + nút chính ở đáy, chỉ 1 nút chính hiện', (await E(`(document.querySelector('.mbar a')||{}).href`)) === 'tel:0900000000' && await vis('.mbar button.pri') === 1 && await vis('#sbGo') === 0 && await noX());
  T('Còn phải thu đứng đầu hàng số', await E(`(a=>a.every(e=>e.id==='pkDue'||e.getBoundingClientRect().top>document.querySelector('#pkDue').getBoundingClientRect().top))([...document.querySelectorAll('.pk5')])`));
  await go('#/delivery/new?project=' + pj.id + '&doc=' + hd.d.id, 3200);
  const Q = await E(`(()=>{const tr=document.querySelector('#dlLines table.le tbody tr'),q=tr&&tr.querySelector('[data-k=qty]'),n=tr&&tr.querySelector('[data-k=name]');if(!q)return null;const a=q.getBoundingClientRect(),b=n.getBoundingClientRect();return {right:a.right<=innerWidth,after:a.left>=b.right-2,h:a.height}})()`); T('phiếu giao: ô SL nằm bên phải tên hàng, trong màn hình, cao ≥ 44 px', Q && Q.right && Q.after && Q.h >= 44, Q);
  T('đáy có Điền hết và Lưu', await E(`['#btnDlAll','#acts .msave'].every(s=>{const e=document.querySelector(s);return e&&getComputedStyle(e).position==='fixed'&&e.getBoundingClientRect().bottom>innerHeight-30})`)); await E(`document.querySelector('#btnDlAll').click()`); await sleep(500); T('Điền hết: điền số còn lại', await E(`num(document.querySelector('#dlLines [data-k=qty]').value)`) > 0);
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
