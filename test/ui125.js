// Bản 125: chi phí nhập ở quyết toán = "Chờ gửi QT": hiện mờ ở dự án / văn bản, chưa cộng; nút Lưu; Gửi quyết toán → chính thức.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Đoàn Nhất' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Noxh Đoàn Nhất', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-12-01' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 3000000 }] })).data;
  const hid = (hd.doc || hd).id;
  await A('save', { table: 'costs', rec: { project_id: pj.id, date: '2026-12-02', type: 'Vận chuyển', amount: 300000, payer: 'HATO', note: 'Nhập ở dự án' } });      // chính thức ngay, tự vào QT chưa gửi
  const sid = (await A('settleOpen', {})).data.id;
  await A('save', { table: 'costs', settle_id: sid, rec: { project_id: pj.id, doc_id: hid, date: '2026-12-04', type: 'Bốc xếp', amount: 200000, payer: 'HATO', note: 'Bốc xếp HĐ' } });
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  console.log('— nhập chi phí ở quyết toán');
  await E(`location.hash='#/settle/${sid}'`); await sleep(2000);
  await E(`(()=>{const t=document.querySelector('#stCosts tfoot .st-addrow');const s=t.querySelector('select.ss-sel');s.value=${JSON.stringify(pj.id)};s.dispatchEvent(new Event('change',{bubbles:true}));[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Diễn giải chi phí').value='Cước giao kính tủ';[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Số tiền chi phí').value='500000';return 1})()`);
  await E(`document.querySelector('#btnCostAddSt').click();1`); await sleep(2200);
  const q = await E(`(()=>{const rows=[...document.querySelectorAll('#stCosts tbody tr')];return {n:rows.length,draft:rows.filter(r=>r.classList.contains('st-drow')).length,info:(document.querySelector('#stDraftN')||{}).textContent||'',del:rows.filter(r=>r.classList.contains('st-drow')).map(r=>(r.querySelector('button')||{}).title),sum:[...document.querySelectorAll('#stSum b')].map(b=>b.textContent)[0]}})()`);
  T('QT: 3 chi phí, 2 dòng chờ (mờ), nút ✕ là "Xóa chi phí chờ"', q.n === 3 && q.draft === 2 && q.del.every(t => /Xóa chi phí chờ/.test(t)), q);
  T('QT: thanh trên ghi "2 chi phí chờ gửi (700.000)", tổng chi vẫn tính đủ 1.000.000', /2 chi phí chờ gửi \(700\.000\)/.test(q.info) && q.sum === '1.000.000', q);
  T('nút 💾 Lưu có trên quyết toán chưa gửi', await E(`!!document.querySelector('#btnSettleSave')`));
  await E(`document.querySelector('#btnSettleSave').click();1`); await sleep(1200);
  const ts = await E(`[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' | ')`);
  T('bấm Lưu: báo đã lưu, chi phí chờ chưa vào dự án', /Đã lưu QT\d{4}-\d{3}/.test(ts) && /2 chi phí chờ/.test(ts), ts);
  await pg.shot(SHOT + '/s125_1_qt_chi_phi_cho.png');
  console.log('— tab Chi phí dự án');
  await E(`MEMO={};location.hash='#/project/${pj.id}/costs'`); await sleep(2500);
  const pc = await E(`(()=>{const r=[...document.querySelectorAll('#view table:not(#pjFin) tbody tr')];return {n:r.length,draft:r.filter(x=>x.classList.contains('st-drow')).map(x=>x.textContent),foot:(document.querySelector('#view tfoot')||{}).textContent||''}})()`);
  T('dự án: 2 dòng chờ hiện mờ, ghi "Chờ gửi QT"', pc.n === 3 && pc.draft.length === 2 && pc.draft.every(x => /Chờ gửi QT · QT\d{4}-\d{3}/.test(x)), pc);
  T('dự án: dòng tổng Ha To TT 300.000 (chưa tính chờ), ghi riêng chờ 700.000', /Ha To TT: 300\.000/.test(pc.foot) && /Chờ gửi QT \(chưa tính\): 700\.000/.test(pc.foot), pc.foot);
  await pg.shot(SHOT + '/s125_2_du_an_cho_gui.png');
  console.log('— chi phí của HĐ');
  await E(`location.hash='#/doc/${hid}'`); await sleep(3000);
  await E(`[...document.querySelectorAll('button,[role=tab]')].find(b=>b.textContent.trim()==='Chi phí').click();1`); await sleep(1200);
  const dc = await E(`(()=>{const r=[...document.querySelectorAll('#docCosts tbody tr')];return {draft:r.filter(x=>x.classList.contains('st-drow')).length,foot:(document.querySelector('#docCosts tfoot tr')||{}).textContent||''}})()`);
  T('HĐ: chi phí chờ mờ, Cộng = 0, ghi chờ 200.000', dc.draft === 1 && /Cộng0/.test(dc.foot.replace(/\s/g, '')) && /Chờ gửi QT \(chưa tính\) 200\.000/.test(dc.foot), dc);
  console.log('— gửi quyết toán → chính thức');
  const sr = (await A('settleSend', { id: sid, via: 'PNG' })).data;
  T('gửi lần đầu: 2 chi phí chờ chính thức', sr && sr.first && sr.n_official === 2, sr && sr.n_official);
  await E(`MEMO={};location.hash='#/project/${pj.id}/costs'`); await sleep(2500);
  const pc2 = await E(`(()=>{const r=[...document.querySelectorAll('#view tbody tr')];return {draft:r.filter(x=>x.classList.contains('st-drow')).length,foot:(document.querySelector('#view tfoot')||{}).textContent||''}})()`);
  T('sau gửi: không còn dòng mờ, Ha To TT 1.000.000', pc2.draft === 0 && /Ha To TT: 1\.000\.000/.test(pc2.foot) && !/Chờ gửi/.test(pc2.foot), pc2);
  await pg.shot(SHOT + '/s125_3_sau_gui.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
