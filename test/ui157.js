// Bản 157: HĐ đã có đợt thanh toán → khối "Thanh toán" ở Thông tin chung ẩn; ô Hình thức thanh toán + Phạt chậm nằm ở tab Điều khoản thanh toán (cùng dữ liệu, lưu được);
// tiền tệ VND ẩn, khác VND hiện cùng khối. HĐ chưa có đợt → khối Thanh toán ở Thông tin chung như cũ.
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
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const tab = async k => { await E(`(()=>{const b=document.querySelector('#docTabs .dtab[data-k="${k}"]');if(b)b.click();return 1})()`); await sleep(500); };
  const vis = sel => E(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return !!e&&e.offsetParent!==null})()`);
  const LB = t => `[...document.querySelectorAll('label')].find(l=>l.textContent.trim().startsWith(${JSON.stringify(t)}))`;
  const inPW = t => E(`(()=>{const w=document.getElementById('payWay');const l=${LB(t)};return !!w&&!!l&&w.contains(l)})()`);
  const inpOf = t => `(${LB(t)}).querySelector('input,textarea,select')`;
  const cuR = await A('save', { table: 'customers', rec: { name: 'Công ty Thanh toán 157' } }); const cu = cuR.data;
  const mkPj = async n => (await A('save', { table: 'projects', rec: { name: 'DA 157 ' + n, customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const pa = await mkPj('a'), pb = await mkPj('b'), pc = await mkPj('c');
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 30, days: 7, base: 'sign' }, { kind: 'TRUOC', name: 'Còn lại', pct: 70, days: 0, base: 'deliv' }];
  const it = [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 5000000 }];
  const ha = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pa.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'HĐ-157A', currency: 'VND', pay_method: 'Chuyển khoản', late_penalty: '0,1%/ngày', terms }, items: it })).data.doc;
  const hb = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pb.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'HĐ-157B', currency: 'USD', terms }, items: it })).data.doc;
  const hc = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pc.id, customer_id: cu.id, sign_date: '2026-12-10', doc_no: 'HĐ-157C', pay_method: 'Tiền mặt', terms: [] }, items: it })).data.doc;

  console.log('— 1. HĐ có đợt thanh toán');
  await go('#/doc/' + ha.id); await edit();
  T('có khối #payWay', await E(`!!document.getElementById('payWay')`));
  T('ô Hình thức thanh toán + Phạt chậm nằm trong #payWay', (await inPW('Hình thức thanh toán')) && (await inPW('Phạt chậm')));
  T('bản 159: #payWay ở Thông tin chung, ngay dưới khối Điều kiện thanh toán', (await vis('#payWay')) && await E(`document.getElementById('payCond').nextElementSibling===document.getElementById('payWay')`));
  T('Thông tin chung: ô Tiền tệ (VND) và tiêu đề "Thanh toán" bị ẩn', await E(`(()=>{const l=${LB('Tiền tệ')};const g=[...document.querySelectorAll('.fgrp')].find(x=>x.textContent.trim()==='Thanh toán');return !!l&&l.style.display==='none'&&(!g||g.offsetParent===null)})()`));
  T('khối #payWay có giá trị "Chuyển khoản"', (await vis('#payWay')) && await E(`${inpOf('Hình thức thanh toán')}.value==='Chuyển khoản'`));
  await E(`(()=>{const i=${inpOf('Phạt chậm')};i.value='0,05%/ngày';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`);
  await pg.shot(SHOT + '/s157_1_tab_dktt.png');
  await save();
  const sa = (await A('get', { table: 'docs', id: ha.id })).data.doc;
  T('lưu: Phạt chậm ghi được, Hình thức thanh toán + Tiền tệ giữ nguyên', sa.late_penalty === '0,05%/ngày' && sa.pay_method === 'Chuyển khoản' && sa.currency === 'VND', [sa.late_penalty, sa.pay_method, sa.currency]);

  console.log('— 2. HĐ có đợt, tiền tệ USD');
  await go('#/doc/' + hb.id); await edit();
  T('tiền tệ khác VND → ô Tiền tệ chuyển vào #payWay', await inPW('Tiền tệ'));

  console.log('— 3. HĐ chưa có đợt: như cũ');
  await go('#/doc/' + hc.id); await edit();
  T('bản 215: HĐ ghi Tiền mặt → vẫn thấy ô Hình thức thanh toán', (await vis('#payWay')) && await E(`(()=>{const l=${LB('Hình thức thanh toán')};return !!l&&l.offsetParent!==null})()`));
  await pg.shot(SHOT + '/s157_2_chua_co_dot.png');
  console.log(`\n${ok} đạt, ${bad} lỗi`); await c.close?.(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
