// Bản 131: tủ giao tách thân / cánh. Dòng giao part CANH không tính khối lượng giao, tiền, % giao, kho; có thống kê Thân / Cánh.
// Đổi cấu trúc: DELIVERY_ITEMS thêm cột part ('' = cả hàng như phiếu cũ).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng An Phú Gia' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư An Phú', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO-AP-01', sign_date: '2026-12-01', vat_pct: 10 }, items: [
    { name: 'Tủ chữa cháy âm tường', unit: 'Cái', qty: 12, price: 2000000 }, { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 10, price: 200000 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items, tu = its[0], bb = its[1];
  const calc = async () => (await E(`(()=>{INDEX_=null;const c=calcProject_(${JSON.stringify(pj.id)});return {pct:c.delivered_pct,val:c.delivered_value,l:c.lines.map(l=>({d:l.delivered,s:l.split||0,t:l.than||0,c:l.canh||0}))}})()`));

  console.log('— 1. Phiếu cũ (không có part) tính như trước');
  const d0 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: bb.id, name: bb.name, unit: 'Bình', qty: 10 }] })).data.delivery;
  let k = await calc();
  T('bình giao 10 → đã giao 10, giá trị 2.000.000', k.l[1].d === 10 && k.val === 2000000, k);

  console.log('— 2. Giao thân 12: tính đủ khối lượng và tiền');
  const d1 = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-10', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: tu.id, name: tu.name, unit: 'Cái', qty: 12, part: 'THAN' }] }));
  T('lưu phiếu giao thân không bị cảnh báo', d1.ok && d1.data.delivery, d1);
  k = await calc();
  T('tủ: đã giao 12 (thân), dòng đánh dấu tách, thân 12 cánh 0', k.l[0].d === 12 && k.l[0].s === 1 && k.l[0].t === 12 && k.l[0].c === 0, k.l[0]);
  T('giá trị đã giao = 12 × 2.000.000 + bình = 26.000.000, % giao 100%', k.val === 26000000 && Math.abs(k.pct - 1) < 1e-9, k);
  const raw = await E(`readTable_('DELIVERY_ITEMS').filter(x=>x.delivery_id===${JSON.stringify(d1.data.delivery.id)}).map(x=>x.part)`);
  T('cột part lưu "THAN"', raw[0] === 'THAN', raw);

  console.log('— 3. Giao cánh 8 sau: không cộng khối lượng / tiền');
  const d2 = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-20', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: tu.id, name: 'Cánh tủ chữa cháy âm tường', unit: 'Cái', qty: 8, part: 'CANH' }] }));
  T('lưu phiếu giao cánh không bị cảnh báo "giao quá còn lại"', d2.ok && d2.data.delivery && !d2.data.needConfirm, d2.data);
  k = await calc();
  T('tủ vẫn đã giao 12, giá trị không đổi 26.000.000; cánh 8', k.l[0].d === 12 && k.val === 26000000 && k.l[0].c === 8, k);
  const d3 = await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-22', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: tu.id, name: 'Cánh tủ chữa cháy âm tường', unit: 'Cái', qty: 5, part: 'CANH' }] });
  T('giao cánh 5 khi chỉ còn nợ 4 → hỏi xác nhận', d3.ok && d3.data.needConfirm && /cánh còn lại 4/.test(d3.data.warnings.join(' ')), d3.data);
  const dl = (await A('list', { table: 'deliveries', project_id: pj.id })).data.find(x => x.id === d2.data.delivery.id);
  T('danh sách phiếu giao: phiếu cánh SL tính 0, giá trị 0', dl.qty === 0 && dl.value === 0, dl);
  const dv = (await A('deliverable', { project_id: pj.id })).data.find(x => x.doc_item_id === tu.id);
  T('hàng còn giao: tủ còn lại 0, cánh còn nợ 4', dv.remaining === 0 && dv.canh === 8 && dv.canh_left === 4 && dv.split === 1, dv);
  const st = (await A('deliveryStats', { project_id: pj.id })).data.docs[0].rows[0];
  T('thống kê: đã giao 12, cánh 8, còn nợ cánh 4', st.delivered === 12 && st.canh === 8 && st.canh_left === 4 && st.split === 1, st);
  const ex = await A('export', { kind: 'bbgh', id: d2.data.delivery.id, format: 'html' });
  T('BBGH đợt cánh in "Cánh tủ chữa cháy âm tường"', ex.ok && /Cánh tủ chữa cháy âm tường/.test(ex.data.html), ex.ok || ex);
  const ex1 = await A('export', { kind: 'bbgh', id: d1.data.delivery.id, format: 'html' });
  T('BBGH đợt thân in đúng tên như HĐ (không chữ "Thân")', ex1.ok && /Tủ chữa cháy âm tường/.test(ex1.data.html) && !/Thân tủ/.test(ex1.data.html));

  console.log('— 4. Trang dự án: bảng Tủ giao tách thân / cánh');
  await go('#/project/' + pj.id + '/deliveries', 3200);
  const cb = await E(`(()=>{const b=document.getElementById('canhBox');if(!b)return null;return {txt:b.textContent,rows:b.querySelectorAll('tbody tr').length}})()`);
  T('có bảng Thân / Cánh: Thân 12/12, Cánh 8/12, còn nợ 4', cb && /12\/12/.test(cb.txt) && /8\/12/.test(cb.txt) && /còn nợ cánh/.test(cb.txt) && cb.rows === 1, cb);
  await E(`document.getElementById('canhBox').scrollIntoView({block:'start'})`); await sleep(200);
  await pg.shot(SHOT + '/s131_1_thong_ke_than_canh.png');
  await E(`window.__dl=[];XlsxWrite.download=function(n,s){__dl.push({n:n,rows:s[0].rows})};document.getElementById('btnCanhXls').click()`); await sleep(300);
  const xl = await E(`window.__dl[0]`);
  T('Xuất Excel Thân / Cánh', xl && xl.rows.length === 2 && xl.rows[1][5] === 12 && xl.rows[1][6] === 8 && xl.rows[1][7] === 4, xl);

  console.log('— 5. Phiếu giao: cột Phần giao, Thêm cánh');
  await go('#/delivery/new?project=' + pj.id, 3500);
  const pk = await E(`(()=>{const s=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>/PO-AP-01/.test(o.text)));if(!s)return null;s.value=${JSON.stringify(po.id)};s.dispatchEvent(new Event('change'));return 1})()`); await sleep(500);
  const crow = await E(`(()=>{const r=document.querySelector('tr.canh-row');return r&&{t:r.textContent,v:r.querySelector('select.dl-part').value}})()`);
  T('bảng lấy hàng: tủ thân đủ → chọn sẵn Cánh, "cánh 4" còn lại (bản 164)', pk && crow && crow.v === 'CANH' && /cánh 4/.test(crow.t), crow);
  await E(`document.querySelector('tr.canh-row .btnAddPart').click()`); await sleep(500);
  const ln = await E(`(()=>{const th=[...document.querySelectorAll('table.le thead th')].map(t=>t.textContent);const s=document.querySelector('table.le tbody select[data-k="part"]');return {th:th,part:s&&s.value,name:document.querySelector('table.le tbody [data-k="name"]').value,qty:document.querySelector('table.le tbody [data-k="qty"]').value}})()`);
  T('thêm dòng cánh: cột Phần giao hiện, chọn sẵn Cánh, tên "Cánh tủ …", SL 4', ln.th.includes('Phần giao') && ln.part === 'CANH' && ln.name === 'Cánh tủ chữa cháy âm tường' && ln.qty === '4', ln);
  await pg.shot(SHOT + '/s131_2_phieu_giao_phan.png');
  await E(`(()=>{const s=document.querySelector('table.le tbody select[data-k="part"]');s.value='THAN';s.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(300);
  T('đổi sang Thân → tên về "Tủ chữa cháy âm tường"', await E(`document.querySelector('table.le tbody [data-k="name"]').value`) === 'Tủ chữa cháy âm tường');
  await E(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true,bubbles:true}))`); await sleep(300);
  T('Ctrl+Z → lại Cánh', await E(`document.querySelector('table.le tbody select[data-k="part"]').value`) === 'CANH');
  await E(`if(S.draftCtl){S.draftCtl.clear();S.draftCtl=null}1`); await go('#/delivery/' + d0.id, 3000);
  T('phiếu chỉ có bình (không có tủ): ẩn cột Phần giao', !(await E(`[...document.querySelectorAll('table.le thead th')].some(t=>t.textContent==='Phần giao')`)));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
