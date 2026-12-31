// Bản 169: khối "Phạt chậm thanh toán" ở Thông tin chung HĐ: ô Phạt chậm (▾ câu mẫu) + Hình thức thanh toán (▾ Chuyển khoản / Tiền mặt / …).
// HĐ cũ có câu điều kiện trong ô Hình thức → ô để trống (in "chuyển khoản"). Không đổi cấu trúc dữ liệu.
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
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const inp = t => `[...document.querySelectorAll('#payWay label')].find(l=>l.firstChild&&l.firstChild.textContent.trim()===${JSON.stringify(t)}).querySelector('input')`;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty 169' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 169', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 15, base: 'sign' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 90, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-30', doc_no: 'HĐ 169', terms, late_penalty: 'phạt 1%/tuần', pay_method: 'Tạm ứng 20% khi ký HĐ / xác nhận PO; thanh toán 80% còn lại trong vòng 45 ngày sau khi giao hàng' }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }] })).data.doc;
  await go('#/doc/' + hd.id, 3500); await edit();
  T('khối tên "Phạt chậm thanh toán"', await E(`document.querySelector('#payWay .fgrp').textContent`) === 'Phạt chậm thanh toán');
  T('ô Phạt chậm đứng trước', await E(`(()=>{const ls=[...document.querySelectorAll('#payWay label')];return ls[0].firstChild.textContent.trim()==='Phạt chậm thanh toán'&&ls[0].offsetParent!==null})()`));
  T('HĐ cũ có câu điều kiện ở ô Hình thức → ô trống, gợi ý "Chuyển khoản"', await E(`(()=>{const i=${inp('Hình thức thanh toán')};return i.value===''&&i.placeholder==='Chuyển khoản'})()`));
  await E(`document.getElementById('payWay').scrollIntoView({block:'center'})`); await sleep(300); await E(`document.getElementById('lsLate').click()`); await sleep(300);
  T('▾ Phạt chậm mở danh sách câu mẫu (3 câu)', await E(`document.querySelectorAll('.qp .qp-i').length`) === 3);
  await pg.shot(SHOT + '/s169_1_phat_cham.png');
  await E(`document.querySelectorAll('.qp .qp-i')[1].click()`); await sleep(200);
  await E(`document.getElementById('lsPayWay').click()`); await sleep(300);
  T('▾ Hình thức: Chuyển khoản / Tiền mặt / Chuyển khoản hoặc tiền mặt', await E(`[...document.querySelectorAll('.qp .qp-i')].map(b=>b.textContent).join('|')`) === 'Chuyển khoản|Tiền mặt|Chuyển khoản hoặc tiền mặt');
  await E(`document.querySelectorAll('.qp .qp-i')[1].click()`); await sleep(200);
  await save();
  const d = (await A('get', { table: 'docs', id: hd.id })).data.doc;
  T('lưu: Phạt chậm = câu mẫu 2, Hình thức = Tiền mặt', /^phạt 0,05%/.test(d.late_penalty) && d.pay_method === 'Tiền mặt', [d.late_penalty, d.pay_method]);
  const html = (await A('export', { kind: 'hd', id: hd.id, format: 'html' })).data.html.replace(/<[^>]+>/g, ' ');
  T('in HĐ: Điều 5 có câu phạt chậm, Điều 3 "Phương thức thanh toán: Tiền mặt"', /Bên A phải chịu phạt 0,05%/.test(html) && /Phương thức thanh toán: Tiền mặt/.test(html));
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
