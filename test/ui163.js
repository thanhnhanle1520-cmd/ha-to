// Bản 162: tab "Hồ sơ giao hàng" (đổi tên), BBGNCT nhãn "theo HĐ" / "riêng đợt" + link "Sửa riêng đợt".
// Bản 163: ẩn ô Phạt chậm khi trống (không in ở đâu), ẩn ô chữ Hồ sơ thanh toán khi đã có bảng chứng từ, báo vàng khi Điều 3 viết tay + có đợt.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 3000); await NOPOP(); };
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(600); };
  const LB = t => `[...document.querySelectorAll('#docHead label, #payWay label')].find(l=>l.firstChild&&l.firstChild.textContent.trim()===${JSON.stringify(t)})`;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty HSGH 162' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 162', customer_id: cu.id } })).data;
  const terms = [{ tid: 'T163a', kind: 'TU', name: 'Tạm ứng', pct: 30, base: 'sign' }, { tid: 'T163b', kind: 'TRUOC', name: 'Còn lại', pct: 70 }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 162', terms, attached: [{ name: 'Biên bản giao nhận', qty: 2 }], ext: { pay_list: [{ name: 'Giấy đề nghị thanh toán', qty: 1 }] } }, items: [{ name: 'Tủ', unit: 'Cái', qty: 5, price: 1000000 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: hd.id })).data.items[0];
  const d1 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-04', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: it.unit, qty: 2 }] })).data.delivery;
  const d2 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-06', status: 'DA_GIAO', attached: [{ name: 'CO', qty: 1 }, { name: 'CQ', qty: 1 }] }, items: [{ doc_id: hd.id, doc_item_id: it.id, name: it.name, unit: it.unit, qty: 1 }] })).data.delivery;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  console.log('— 162. Hồ sơ giao hàng');
  await go('#/doc/' + hd.id + '/giao', 3500);
  T('bản 207: phần giao hàng của HĐ ở bước Giao hàng của dự án', await E(`location.hash`) === '#/project/' + pj.id + '/deliveries/' + hd.id && await E(`document.querySelector('#pjTabs a.on').dataset.step`) === 'delivery');
  const row = code => `[...document.querySelectorAll('#docDeliv tbody tr')].find(r=>r.textContent.includes('BBGNCT')&&r.textContent.includes(${JSON.stringify(code)}))`;
  T('đợt không khai riêng: nhãn "theo HĐ" + 1 chứng từ + link "Sửa riêng đợt"', await E(`(()=>{const r=${row(d1.code)};return !!r&&r.querySelector('.att-src .badge').textContent==='theo HĐ'&&/1 chứng từ/.test(r.textContent)&&r.querySelector('a.att-ed').textContent==='Sửa riêng đợt'&&r.querySelector('a.att-ed').getAttribute('href')==='#/delivery/${d1.id}'})()`));
  T('đợt có danh sách riêng: nhãn "riêng đợt" + link "Sửa"', await E(`(()=>{const r=${row(d2.code)};return !!r&&r.querySelector('.att-src .badge').textContent==='riêng đợt'&&r.querySelector('a.att-ed').textContent==='Sửa'})()`));
  await pg.shot(SHOT + '/s162_1_ho_so_giao_hang.png');
  console.log('— 163. Trường thừa');
  const old = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: (await A('save', { table: 'projects', rec: { name: 'DA 163 cũ', customer_id: cu.id } })).data.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ cũ', late_penalty: '0,05%/ngày', terms }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 100 }] })).data.doc;
  await go('#/doc/' + old.id, 3000); await edit();
  T('HĐ cũ đã ghi Phạt chậm → vẫn hiện để xem / sửa', await E(`(()=>{const l=${LB('Phạt chậm thanh toán')};return !!l&&l.offsetParent!==null})()`));
  await go('#/docs', 1500);
  await go('#/doc/' + hd.id, 3000); await edit();
  T('bản 215: ô Phạt chậm trống thì không hiện (Điều 5 in câu có sẵn)', await E(`(()=>{const l=${LB('Phạt chậm thanh toán')};return !l||l.offsetParent===null})()`));
  T('đã có bảng Chứng từ thanh toán → ẩn ô chữ "Hồ sơ thanh toán" cũ', await E(`(()=>{const l=[...document.querySelectorAll('#hdText2 label')].find(x=>/^Hồ sơ thanh toán/.test(x.textContent));return !!l&&l.style.display==='none'})()`));
  T('Điều 3 viết tay trống → không báo', await E(`document.getElementById('payTxtWarn').hidden`));
  await E(`(()=>{document.getElementById('hdText2').open=true;const t=[...document.querySelectorAll('#hdText2 label')].find(x=>/^Điều 3 viết tay/.test(x.textContent)).querySelector('textarea');t.value='Thanh toán 100% trong 30 ngày';t.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(200);
  T('gõ Điều 3 viết tay khi đã có đợt → báo vàng', await E(`!document.getElementById('payTxtWarn').hidden`));
  await E(`document.getElementById('payTxtWarn').scrollIntoView({block:'center'})`); await sleep(200);
  await pg.shot(SHOT + '/s163_1_dieu3_viet_tay.png');
  console.log(`\n${ok} đạt, ${bad} lỗi`); await c.close?.(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
