// Bản 117: HĐ / PO hiện "mã app · số anh nhập" (186/PO/…) ở phiếu giao (ô chọn, cột Văn bản), Tạo đơn mua, báo cáo; số dài cắt gọn + rê chuột xem đủ.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch Sonasea', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const NO = '186/PO/SNS/SRF-ENC/HT/2026';
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: NO, sign_date: '2026-12-02', vat_pct: 10, ext: { po_kind: 'own' } }, items: [{ name: 'Tủ đựng phương tiện 1300x800', unit: 'Cái', qty: 2, price: 2500000 }] })).data.doc;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-01', vat_pct: 10 }, items: [{ name: 'Cuộn vòi D50', unit: 'Cuộn', qty: 4, price: 500000 }] })).data.doc;
  const dl = await A('deliverable', { project_id: pj.id });
  T('máy chủ trả kèm số PO (doc_no) cho hàng còn lại', dl.data.some(r => r.doc_id === po.id && r.doc_no === NO), dl.data.map(r => [r.doc_code, r.doc_no]));
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`MEMO={};location.hash='#/delivery/new?project=${pj.id}'`); await sleep(3200);
  const o = await E(`[...document.querySelector('#dlLines .pickbar select').options].map(o=>o.textContent)`);
  T('ô "Lấy hàng còn lại từ": "PO… · 186/PO/…", HĐ chưa có số chỉ hiện mã', o.includes(po.code + ' · ' + NO) && o.includes(hd.code), o);
  await E(`(()=>{const s=document.querySelector('#dlLines .pickbar select');s.value=${JSON.stringify(po.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(400);
  await E(`[...document.querySelectorAll('#dlLines .pickwrap button')].find(b=>b.textContent==='Thêm').click();1`); await sleep(400);
  const cc = await E(`(()=>{const s=document.querySelector('table.le tbody span.dref');if(!s)return null;return {t:s.textContent,title:s.title,cut:s.scrollWidth>s.clientWidth+1||s.getBoundingClientRect().width<=200}})()`);
  T('cột Văn bản của dòng giao: mã + số PO, rê chuột xem đủ', cc && cc.t === po.code + ' · ' + NO && cc.title === cc.t, cc);
  await E(`window.scrollTo(0,document.querySelector('#dlLines').getBoundingClientRect().top+scrollY-60);1`); await sleep(300);
  await pg.shot(SHOT + '/s117_1_phieu_giao_so_po.png');
  await E(`MEMO={};location.hash='#/doc/${po.id}'`); await sleep(2500);
  const tl = await E(`document.body.innerText.includes(${JSON.stringify(NO)})`);
  T('trang PO vẫn hiện số PO', tl);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
