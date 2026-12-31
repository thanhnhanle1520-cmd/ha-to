// Bản 142: hỏi lại trước khi giao hàng (chưa tạm ứng / điều khoản trước giao / đợt quá hạn) và trước khi ghi thu (thiếu bảo lãnh, vượt phải thu). Không chặn: "Vẫn lưu" + lý do vào nhật ký.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách hỏi lại 142' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án hỏi lại 142', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: addD(-2), doc_no: 'PO-142', terms: [{ kind: 'TU', name: 'Tạm ứng', pct: 30, base: 'sign', days: 0, remind: 3 }, { kind: 'TRUOC', name: 'Thanh toán còn lại trước khi giao hàng', pct: 70 }] }, items: [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 1000000, vat_line: 0 }] })).data.doc;
  const it = (await A('get', { table: 'docs', id: po.id })).data.items[0];
  const dl = { project_id: pj.id, date: addD(0), status: 'DA_GIAO' }, items = [{ doc_id: po.id, doc_item_id: it.id, name: it.name, unit: 'Bình', qty: 4 }];

  console.log('— 1. Máy chủ');
  let r = (await A('save', { table: 'deliveries', rec: dl, items, ask_pay: 1 })).data;
  T('giao khi chưa tạm ứng + điều khoản trước giao → hỏi lại (askQ "pay")', r.askQ && r.askQ.key === 'pay' && r.askQ.lines.some(l => /Chưa nhận đủ tạm ứng.*3\.000\.000/.test(l)) && r.askQ.lines.some(l => /trước khi giao hàng.*7\.000\.000/.test(l)), r);
  T('lựa chọn: Ghi tạm ứng trước (mở hộp) · Vẫn giao hàng; có danh sách lý do', r.askQ.opts[0].act === 'pay' && r.askQ.opts[0].table === 'advances' && r.askQ.opts[0].amount === 3000000 && r.askQ.opts[1].set.pay_ok === 1 && r.askQ.reasons.length >= 3, r.askQ.opts);
  T('không gửi ask_pay (nhập file / đồng bộ) → lưu như cũ', !!(await A('save', { table: 'deliveries', rec: Object.assign({}, dl, { status: 'NHAP' }), items })).data.delivery);
  r = (await A('save', { table: 'deliveries', rec: dl, items, ask_pay: 1, pay_ok: 1, pay_reason: 'Giám đốc đồng ý giao trước' })).data;
  T('"Vẫn giao" + lý do → lưu, nhật ký ghi "Giao chưa thu" kèm lý do', r.delivery && (await E(`JSON.stringify(ss_().getSheetByName('AUDIT').getDataRange().getValues())`)).includes('Giao chưa thu') && (await E(`JSON.stringify(ss_().getSheetByName('AUDIT').getDataRange().getValues())`)).includes('Giám đốc đồng ý'), r);
  // ghi tạm ứng vượt / thiếu BL
  r = (await A('save', { table: 'advances', ask_pay: 1, rec: { project_id: pj.id, doc_id: po.id, term_index: 1, amount: 5000000, date: addD(0) } })).data;
  T('ghi tạm ứng 5tr > phải tạm ứng 3tr → hỏi lại "vượt phần còn phải thu"', r.askQ && r.askQ.lines.some(l => /vượt phần còn phải thu của đợt 1 \(3\.000\.000/.test(l)), r);
  r = (await A('save', { table: 'advances', ask_pay: 1, rec: { project_id: pj.id, doc_id: po.id, term_index: 1, amount: 3000000, date: addD(0) } })).data;
  T('ghi đúng 3tr → lưu không hỏi', !!(r && r.id && !r.askQ), r);
  // C: tạm ứng cần BL
  const C = await E(`JSON.parse(JSON.stringify(PAY_PRESETS_.find(p=>p.id==='C').terms))`);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-1), doc_no: 'HĐ-142', terms: C }, items: [{ name: 'Tủ', unit: 'Cái', qty: 10, price: 1000000, vat_line: 0 }] }));
  const hdd = hd.data.doc;
  r = (await A('save', { table: 'advances', ask_pay: 1, rec: { project_id: pj.id, doc_id: hdd.id, term_index: 1, amount: 1000000, date: addD(0) } })).data;
  T('mẫu C: ghi tạm ứng khi chưa có bảo lãnh tạm ứng → hỏi lại', r.askQ && r.askQ.lines.some(l => /bảo lãnh tạm ứng/.test(l)), r);

  console.log('— 2. Giao diện: giao nhanh trong PO');
  const pjB = (await A('save', { table: 'projects', rec: { name: 'Dự án giao nhanh 142', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po2 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pjB.id, customer_id: cu.id, sign_date: addD(-2), doc_no: 'PO-142B', terms: [{ kind: 'TRUOC', name: 'Thanh toán 100% trước khi giao hàng', pct: 100 }] }, items: [{ name: 'Bình CO2', unit: 'Bình', qty: 5, price: 2000000, vat_line: 0 }] })).data.doc;
  await go('#/doc/' + po2.id + '/giao');
  await E(`(()=>{const s=document.querySelector('#quickDeliv select');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('btnQdAll').click();document.getElementById('btnQdSave').click()})();1`); await sleep(2500);
  const box = await E(`(document.getElementById('askQ')||{}).textContent||''`);
  T('bấm Lưu đợt giao → hộp "Chưa thu tiền: vẫn giao hàng?" nêu điều khoản trước giao 10.000.000', /trước khi giao hàng/.test(box) && /10\.000\.000/.test(box), box);
  await NOTOAST(); await pg.shot(SHOT + '/s142_hoi_lai_giao.png');
  await E(`document.getElementById('askOpt1').click();1`); await sleep(500);
  T('"Vẫn giao hàng" khi chưa ghi lý do → nhắc ghi lý do, chưa lưu', await E(`!!document.getElementById('askQ')`) && !(await A('list', { table: 'deliveries', project_id: pjB.id })).data.some(x => x.doc_id === po2.id));
  await E(`(()=>{const i=document.getElementById('askWhy');i.value='Khách quen, thanh toán sau';i.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('askOpt1').click()})();1`); await sleep(3000);
  T('ghi lý do → lưu phiếu giao Đã giao', (await A('list', { table: 'deliveries', project_id: pjB.id })).data.some(x => x.doc_id === po2.id && x.status === 'DA_GIAO'));
  // Ghi thu trước
  const po3 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pjB.id, customer_id: cu.id, sign_date: addD(-2), doc_no: 'PO-142C', terms: [{ kind: 'TRUOC', name: 'Thanh toán 100% trước khi giao hàng', pct: 100 }] }, items: [{ name: 'Bình CO2 5kg', unit: 'Bình', qty: 1, price: 3000000, vat_line: 0 }] })).data.doc;
  await go('#/doc/' + po3.id + '/giao');
  await E(`(()=>{const s=document.querySelector('#quickDeliv select');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('btnQdAll').click();document.getElementById('btnQdSave').click()})();1`); await sleep(2500);
  await E(`document.getElementById('askOpt0').click();1`); await sleep(1800);
  const m = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();return o?o.textContent.slice(0,200):''})()`);
  T('"Ghi thu tiền trước" → mở hộp Thanh toán, chưa lưu phiếu giao', /Thanh toán/.test(m) && !(await A('list', { table: 'deliveries', project_id: pjB.id })).data.some(x => x.doc_id === po3.id), m);
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
