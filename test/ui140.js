// Bản 140: điều khoản thanh toán có cấu trúc ở tab Điều khoản thanh toán: loại đợt, mẫu A–D, dòng điều kiện, lịch thu theo từng đợt giao, PO riêng có điều khoản.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await sleep(300); };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Xây dựng Thử 140' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng thử 140', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const C = await E(`JSON.parse(JSON.stringify(PAY_PRESETS_.find(p=>p.id==='C').terms))`);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-40), doc_no: 'HĐ-140', terms: C },
    items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 10000000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-30), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 40 }] });

  console.log('— 1. HĐ mẫu C: loại đợt, điều kiện, lịch thu theo đợt giao');
  await go('#/doc/' + hd.id + '/money'); await SUA();
  const kinds = await E(`[...document.querySelectorAll('#hubTerms .pt-blk[data-kind]')].map(b=>b.dataset.kind)`);      // bản 147: mỗi đợt 1 khối theo loại
  T('4 khối: Tạm ứng · Theo từng đợt giao · Quyết toán · Giữ lại', kinds.join(',') === 'TU,DOT,QT,GL', kinds);
  const cond = await E(`[...document.querySelectorAll('#hubTerms .pt-tg')].map(b=>b.textContent)`);
  T('có lớp con khấu trừ / hồ sơ TT / mốc "không quá"', cond.some(x => /Khấu trừ: 10%/.test(x)) && cond.some(x => /Hồ sơ TT: 10 ngày/.test(x)) && cond.some(x => /Không quá: 90 ngày/.test(x)), cond);
  const lots = await E(`[...document.querySelectorAll('#hubTerms .lot-r')].map(r=>r.textContent)`);
  T('đợt giao đã giao hiện dưới "Theo từng đợt giao" (1 dòng, có Đã gửi HS / + Thu)', lots.length === 1 && /Đã gửi HS|Chưa gửi HS/.test(lots[0]) && /\+ Thu/.test(lots[0]), lots);
  const H = (await A('docHub', { id: hd.id })).data.money;
  T('máy chủ: đợt giao 40 cái = 95% × 432tr − khấu trừ tạm ứng 10% × 400tr', (L => L && L[0] && L[0].pct_amt === 410400000 && L[0].deduct === 40000000)((H.terms.find(t => t.kind === 'DOT') || {}).lots), H.terms);
  T('nhãn trạng thái không báo lỗi tổng %', !/phải bằng 100%/.test(await E(`document.getElementById('scpState').title`)));
  await NOTOAST(); await pg.shot(SHOT + '/s140_1_mau_C.png');
  // Đã gửi HS
  await E(`document.querySelector('#hubTerms .lot-r button[aria-label^="Đã gửi hồ sơ"]').click();1`); await sleep(1800);
  T('bấm Đã gửi HS → hiện nhãn "HS dd/mm"', /HS \d\d\/\d\d/.test(await E(`document.querySelector('#hubTerms .lot-r').textContent`)));
  // QT 90 < DOT 95 → báo lỗi (sửa điều kiện ở trang HĐ)
  await go('#/doc/' + hd.id, 3200); await SUA();
  await E(`(()=>{const i=document.querySelector('#payCondTerms .pt-blk[data-kind="QT"] input[aria-label^="Tỷ lệ %"]');i.value='90';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})();1`); await sleep(500);
  const tip = await E(`(document.querySelector('#docTabs .dtab[data-k="info"]')||{}).title||''`);
  T('quyết toán 90% < từng đợt 95% → tab Thông tin chung báo cần sửa (bản 159)', /Quyết toán/.test(tip), tip);

  console.log('— 2. HĐ mới: chọn mẫu B');
  await go('#/doc/new?type=HD&project=' + pj.id, 3200);
  await E(`(()=>{const b=document.querySelector('#docTabs .dtab[data-k="info"]');if(b)b.click()})();1`); await sleep(500);
  await E(`document.getElementById('paySel').click();1`); await sleep(250);
  const opts = await E(`[...document.querySelectorAll('.spf.qp .qp-i')].map(o=>o.dataset.v)`);
  T('ô mẫu có mẫu cũ + mẫu mới (trước giao, A–D)', ['1', 'P:TRUOC', 'P:A', 'P:B', 'P:C', 'P:D'].every(v => opts.includes(v)), opts);
  await E(`document.querySelector('.spf.qp .qp-i[data-v="P:B"]').click();1`); await sleep(500);
  const kb = await E(`[...document.querySelectorAll('#payCondTerms .pt-blk[data-kind]')].map(b=>b.dataset.kind)`);
  T('chọn mẫu B → 2 đợt: Theo từng đợt giao 95% + Quyết toán 100%', kb.join(',') === 'DOT,QT', kb);
  T('mẫu B: quyết toán có mốc kép "tùy điều kiện nào đến trước"', /đến trước/.test(await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="QT"] .pt-sub[data-sub="cap"]').textContent`)));
  await NOTOAST(); await pg.shot(SHOT + '/s140_2_mau_B.png');

  console.log('— 3. PO riêng (không thuộc HĐ) có điều khoản');
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Khách lẻ PO 140' } })).data;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Dự án PO 140', customer_id: cu2.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj2.id, customer_id: cu2.id, sign_date: addD(-2), doc_no: 'PO-140', terms: [{ kind: 'TRUOC', name: 'Thanh toán 100% trước khi giao hàng', pct: 100 }] }, items: [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 300000, vat_line: 8 }] })).data.doc;
  T('PO riêng lưu giữ điều khoản TRUOC', (po.terms || []).length === 1 && po.terms[0].kind === 'TRUOC', po.terms);
  await go('#/doc/' + po.id, 3200); await SUA();
  T('PO riêng: Thông tin chung có khối Điều kiện thanh toán + ô mẫu (bản 159)', await E(`!!document.querySelector('#pane-info #payCondTerms .pt-blk[data-term]')&&!!document.querySelector('#pane-info #paySel')`));
  await go('#/doc/' + po.id + '/money', 3200);
  const due = await E(`document.querySelector('#hubTerms .pt-blk[data-term="1"]').textContent`);
  T('đợt "Trước khi giao hàng": hạn ghi "trước khi giao"', /trước khi giao/i.test(due), due);
  await NOTOAST(); await pg.shot(SHOT + '/s140_3_po_rieng.png');
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
