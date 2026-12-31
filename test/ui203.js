// Bản 203 — giao diện: ô Công ty thứ 2 ở PO, PLHĐ; ô "In cho công ty" ở xem trước, bấm Word, bảng chọn dòng xuất xưởng, in hàng loạt
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(3500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2400); };
  const SUA = async () => { await E("(document.getElementById('btnEdit')||{click(){}}).click();1"); await sleep(300); };
  const click = txt => E(`(()=>{const b=[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.trim()===${JSON.stringify(txt)}).pop();if(!b)return false;b.click();return true})()`);
  const B = await build(A, n => E(`addD(today(),${n})`)), get = async (t, id) => (await A('get', { table: t, id })).data;
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: +process.env.DSF || 1, mobile: false });
  const bco = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN MẪU VIỆT NAM' } })).data, co3 = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY TNHH BA' } })).data;
  const hd = await get('docs', B.hd.id); await A('save', { table: 'docs', rec: Object.assign({}, hd.doc, { ext: Object.assign({}, hd.doc.ext, { alt_cust: bco.id }) }), items: hd.items });
  await E('MEMO={};reloadLookups()'); await sleep(700);
  const docs = (await A('list', { table: 'docs', project_id: B.pj.id })).data, dls = (await A('list', { table: 'deliveries', project_id: B.pj.id })).data.filter(x => x.status === 'DA_GIAO');
  const dl = dls[0], di = (await get('deliveries', dl.id)).items, po = docs.find(d => d.id === di[0].doc_id);

  console.log('— 1. Ô công ty thứ 2 ở PO');
  await go('#/doc/' + po.id, 3000); await SUA();
  T('PO thuộc HĐ: ghi rõ đang theo công ty thứ 2 của HĐ', po.type === 'PO' && /Công ty thứ 2 \(theo HĐ\): CÔNG TY CỔ PHẦN MẪU VIỆT NAM/.test(await E(`document.querySelector('#altCust').textContent`)), await E(`(document.querySelector('#altCust')||{}).textContent`));
  await E(`document.querySelector('#btnAltC').click()`); await sleep(300);
  await E(`(()=>{const i=document.querySelector('#altCust .ss-in');i.value='tnhh ba';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))})()`); await sleep(300);
  await pg.shot(SHOT + '/s203_1_po.png');
  await click('Lưu'); await sleep(2200);
  T('chọn riêng cho PO, lưu được; loại PO giữ nguyên', await (async () => { const x = (await get('docs', po.id)).doc.ext; return x.alt_cust === co3.id && !x.po_kind; })(), (await get('docs', po.id)).doc.ext);
  await go('#/doc/' + po.id, 3000); await SUA(); await E(`document.querySelector('#btnAltX').click();document.querySelector('.pop.ask .pri').click()`); await sleep(300); await click('Lưu'); await sleep(2200);
  T('bỏ (có hỏi lại) → về theo HĐ', !((await get('docs', po.id)).doc.ext || {}).alt_cust);

  console.log('— 2. Lúc in');
  const cert = (await A('save', { table: 'certs', rec: { project_id: B.pj.id, delivery_id: dl.id, doc_id: po.id, issue_date: dl.date, items: [{ name: 'Cánh đỏ', qty: 2, unit: 'Cái', params: [] }, { name: 'Cánh trắng', qty: 3, unit: 'Cái', params: [] }] } })).data;
  await E(`window.__dl=[];dl=function(n){__dl.push(n)};1`);
  const src = () => E(`(()=>{const f=[...document.querySelectorAll('#modals iframe')].pop();return f?f.srcdoc:''})()`), pick = (id, v) => E(`(()=>{const s=document.querySelector('${id}');s.value='${v}';s.dispatchEvent(new Event('change'));return true})()`);
  await go('#/delivery/' + dl.id, 2600);
  await E(`doExport('bbgh',${JSON.stringify(dl.id)},'doc')`); await sleep(1300);
  T('bấm Word: chưa tải ngay, mở cửa sổ để chọn công ty', await E(`!!document.querySelector('#pvParty')&&__dl.length===0&&document.querySelectorAll('#modals .ov').length===1`));
  await pick('#pvParty', 'B'); await sleep(900); await E(`document.querySelector('#pvWord').click()`); await sleep(1500);
  T('chọn công ty 2 rồi Tải Word → 1 file đúng tên', await E(`__dl.length===1&&/^BBGH_.*_MAU_VIET_NAM\\.docx$/.test(__dl[0])`), await E('__dl'));
  await pick('#pvParty', 'A'); await pick('#pvParty', 'B'); await pick('#pvParty', 'A'); await sleep(1500);
  T('đổi qua lại nhanh: bản hiện đúng công ty đang chọn', !/MẪU VIỆT NAM/.test(await src()));
  await E('closeAllModals()'); await E(`doExport('cnxx',${JSON.stringify(cert.id)},'pdf')`); await sleep(1000);
  T('xuất xưởng nhiều dòng: chọn công ty ngay ở bảng dòng', await E(`(()=>{const s=document.querySelector('#cnxxParty');return !!s&&s.options.length===3})()`));
  await pg.shot(SHOT + '/s203_2_xuat_xuong.png');
  await pick('#cnxxParty', 'B'); await E(`document.querySelector('#cnxxPick button[aria-label^="PDF dòng 2"]').click()`); await sleep(1300);
  T('PDF dòng 2 mở đúng công ty đã chọn', /MẪU VIỆT NAM/.test(await src()) && /Cánh trắng/.test(await src()) && !/Cánh đỏ/.test(await src()));
  await E('closeAllModals()');

  console.log('— 3. In hàng loạt');
  await go('#/doc/' + po.id, 2800); await E(`docPrint(${JSON.stringify(Object.assign({}, po))},{bulk:true})`); await sleep(2500);
  const n = () => E(`(()=>{const t=document.querySelector('#pdPrint').textContent;return +(t.match(/\\d+/)||[0])[0]*(/x 2 công ty/.test(t)?2:1)})()`), n2 = await n(); await pg.shot(SHOT + '/s203_3_hang_loat.png');
  await pick('#pvParty', 'A'); const n1 = await n();
  T('"Cả 2 công ty" (mặc định) gấp đôi số chứng từ của bên mua', n1 > 0 && n2 === 2 * n1, [n1, n2]);
  await pick('#pvParty', 'AB'); await sleep(4500);
  T('PDF gộp có cả 2 tên, bộ bên mua trước', await (async () => { const h = await src(), a = h.search(/BÊN NHẬN[^<]*Phú Hưng/i), b = h.search(/BÊN NHẬN[^<]*MẪU VIỆT NAM/); return a > 0 && b > a; })());
  await E('closeAllModals()');
  console.log('— 4. Không có công ty thứ 2');
  await A('save', { table: 'deliveries', rec: { project_id: B.le.id, date: await E('today()'), status: 'NHAP' }, items: [{ doc_id: B.h32.id, name: 'Bình 4kg', unit: 'Bình', qty: 1 }], force: true });
  const l0 = (await A('list', { table: 'deliveries', project_id: B.le.id })).data[0]; await E(`doExport('bbgh',${JSON.stringify(l0.id)},'pdf')`); await sleep(1200);
  T('xem trước như cũ: không có ô chọn công ty, không có nút Tải Word', await E(`!!document.querySelector('#modals iframe')&&!document.querySelector('#pvParty')&&!document.querySelector('#pvWord')&&!!document.querySelector('#pvModel')`));
  await E('closeAllModals()'); await E(`__dl.length=0;doExport('bbgh',${JSON.stringify(l0.id)},'doc')`); await sleep(1300); T('Word tải thẳng như cũ', await E(`__dl.length===1&&!document.querySelector('#modals .ov')`));
  await go('#/doc/' + po.id, 2500); await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: +process.env.DSF || 1, mobile: true }); await E(`doExport('bbgh',${JSON.stringify(dl.id)},'pdf')`); await sleep(1300);
  T('điện thoại: ô chọn không tràn ngang', await E(`(()=>{const m=document.querySelector('#modals .md'),s=document.querySelector('#pvParty').getBoundingClientRect();return m.scrollWidth<=m.clientWidth+1&&s.right<=390})()`));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });
