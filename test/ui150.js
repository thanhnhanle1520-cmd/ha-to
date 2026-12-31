// Bản 150: bỏ nhắc thu tiền / hồ sơ thanh toán / xuất hóa đơn trong Công việc; bỏ nút "Nhắc" ở điều khoản + 3 ô cài đặt hóa đơn + nút Zalo kế toán;
// vừa giao xong (Đã giao) → hộp báo phải thu theo điều khoản (số tiền, hạn, hạn gửi hồ sơ). Hộp hỏi trước giao (bản 142) giữ nguyên.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = n => iso(new Date(Date.now() + n * 864e5)), dmy = s => s.split('-').reverse().join('/');
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); } await sleep(w || 2800); };
  const PASS = async () => { if (!(await E(`!!document.getElementById('askQ')`))) return false;
    await E(`(()=>{const i=document.getElementById('askWhy');i.value='Khách quen, thanh toán sau';i.dispatchEvent(new Event('input',{bubbles:true}));[...document.querySelectorAll('#askQ button,#modals button')].find(b=>/^Vẫn giao hàng$/.test(b.textContent.trim())).click()})();1`); await sleep(3000); return true; };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 150' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án 150', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  // HĐ cũ: đợt quá hạn + đợt giao đã giao 20 ngày trước (quá hạn hồ sơ, chưa xuất hóa đơn)
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-60), doc_no: 'HĐ-150',
    terms: [{ kind: 'DOT', name: 'Thanh toán từng đợt giao', pct: 100, days: 10, base: 'lot', docs_days: 5, remind: 7 }] }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, price: 2000000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-20), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 4 }] });
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: addD(-40), doc_no: 'PO-150', terms: [{ name: 'Đợt 1', pct: 100, days: 5, base: 'sign', remind: 7 }] }, items: [{ name: 'Bình', unit: 'Bình', qty: 1, price: 500000, vat_line: 8 }] })).data.doc;

  console.log('— 1. Công việc hằng ngày không còn nhắc thu tiền / hồ sơ / hóa đơn');
  const TL = (await A('todayList', {})).data.items;
  T('không có mục Đến hạn thu, Hồ sơ thanh toán, Thu tuần này, Xuất hóa đơn', !TL.some(x => ['pay', 'paydoc', 'payweek', 'invoice'].includes(x.kind)), TL.map(x => x.kind + ':' + x.title));
  T('vẫn có mục khác (Chưa đặt mua)', TL.some(x => x.kind === 'buy'), TL.map(x => x.kind));
  await go('#/tasks', 3000);
  T('trang Công việc: không chữ "Đến hạn thu" / "Xuất hóa đơn"', await E(`!/Đến hạn thu|Xuất hóa đơn|Hồ sơ thanh toán/.test(document.getElementById('view').textContent)`));

  console.log('— 2. Cài đặt + điều khoản: bỏ ô hóa đơn, bỏ nút Nhắc');
  await go('#/config', 3000);
  T('Cài đặt không còn ô người / SĐT / số ngày xuất hóa đơn', await E(`!/xuất hóa đơn/i.test(document.getElementById('view').textContent)`));
  await go('#/doc/' + hd.id + '/money', 3500);
  await E(`(document.getElementById('btnEdit')||{click(){}}).click();1`); await sleep(500);
  T('điều khoản (đang sửa) không còn nút "Nhắc"', await E(`!document.querySelector('#hubTerms .pt-tg[data-tg="remind"]') && !/Nhắc:/.test(document.getElementById('hubTerms').textContent)`));
  T('nhãn ở bước Tài chính vẫn báo đợt quá hạn', /Quá hạn|Đến hạn/.test(await E(`document.getElementById('scpState').textContent`)), await E(`document.getElementById('scpState').textContent`));

  console.log('— 3. Đợt giao: bỏ nút Zalo kế toán, vẫn ghi số hóa đơn');
  await go('#/doc/' + hd.id + '/giao', 3500);
  T('dòng Hóa đơn VAT còn, không có "Gửi Zalo kế toán", có nút ghi số', await E(`(()=>{const r=document.querySelector('tr[data-ref="invoice"]');return !!r&&!/Zalo/.test(r.textContent)&&/Đã xuất/.test(r.textContent)&&!r.classList.contains('hub-miss')})()`));

  console.log('— 4. Vừa giao xong → báo phải thu theo điều khoản');
  await E(`(()=>{const s=document.querySelector('select[aria-label="Trạng thái đợt giao"]');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}));const q=document.querySelector('input.qd-q');q.value='3';q.dispatchEvent(new Event('input',{bubbles:true}))})();1`);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Lưu đợt giao').click();1`); await sleep(2500);
  T('đợt giao trước quá hạn → vẫn hỏi trước khi giao (bản 142)', await PASS());
  const box = await E(`(document.getElementById('payInfo')||{}).textContent||''`);
  const t3 = await E(`(document.querySelector('#modals .md b')||{}).textContent||''`);
  T('hộp "Đã giao GH…: theo điều khoản thanh toán"', /^Đã giao GH\d{4}-\d{3}: theo điều khoản thanh toán$/.test(t3), t3);
  T('đợt này phải thu 3 × 2.000.000 × 1,08 = 6.480.000 đ (100%), hạn = hôm nay + 10 ngày', box.includes('phải thu 6.480.000 đ (100% giá trị đợt)') && box.includes('hạn ' + dmy(addD(10)) + ' (10 ngày từ ngày giao)'), box);
  T('hạn gửi bộ hồ sơ thanh toán = hôm nay + 5 ngày', box.includes('Gửi bộ hồ sơ thanh toán đợt này trước ' + dmy(addD(5))), box);
  T('không ghi việc vào Công việc', !(await A('todayList', {})).data.items.some(x => ['pay', 'paydoc', 'invoice'].includes(x.kind)));
  T('ghi vào 🔔 Thông báo', await E(`noteList().some(x=>/theo điều khoản thanh toán/.test(x.m))`));
  await NOTOAST(); await pg.shot(SHOT + '/s150_bao_sau_khi_giao.png');
  await E(`document.getElementById('btnPayInfoGo').click();1`); await sleep(2500);
  T('"Mở điều khoản thanh toán" → phần thanh toán của HĐ', await E(`location.hash`) === '#/project/' + pj.id + '/money/' + hd.id, await E(`location.hash`));

  console.log('— 5. PO không có đợt tính từ giao → giao xong không hiện hộp; vẫn hỏi trước giao (bản 142)');
  await go('#/doc/' + po.id + '/giao', 3500);
  await E(`(()=>{const s=document.querySelector('select[aria-label="Trạng thái đợt giao"]');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('btnQdAll').click()})();1`);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Lưu đợt giao').click();1`); await sleep(2500);
  T('hỏi "Chưa thu tiền: vẫn giao hàng?" (đợt 1 quá hạn)', /Chưa thu tiền: vẫn giao hàng\?/.test(await E(`document.getElementById('modals').textContent`)));
  await PASS();
  T('đã lưu phiếu giao PO', (await A('list', { table: 'deliveries', project_id: pj.id })).data.filter(x => x.status === 'DA_GIAO').length === 3);
  T('PO thuộc HĐ → giao xong báo theo điều khoản HĐ: phải thu 540.000 đ', /HĐ-150\): phải thu 540\.000 đ/.test(await E(`(document.getElementById('payInfo')||{}).textContent||''`)), await E(`document.getElementById('modals').textContent`));
  await E(`[...document.querySelectorAll('#modals button')].find(b=>b.textContent.trim()==='Đóng').click();1`); await sleep(1500);
  // văn bản không có đợt tính theo giao: PO riêng ở dự án khác, thu 100% sau ký → giao xong không có hộp
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Dự án 150B', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po2 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj2.id, customer_id: cu.id, sign_date: addD(-1), doc_no: 'PO-150B', terms: [{ name: 'Đợt 1', pct: 100, days: 30, base: 'sign', remind: 7 }] }, items: [{ name: 'Bình', unit: 'Bình', qty: 1, price: 500000, vat_line: 8 }] })).data.doc;
  await go('#/doc/' + po2.id + '/giao', 3500);
  await E(`(()=>{const s=document.querySelector('select[aria-label="Trạng thái đợt giao"]');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}))})();1`);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Lưu đợt giao').click();1`); await sleep(3000);
  T('PO riêng thu theo ngày ký → giao xong không hiện hộp, không hỏi', await E(`!document.getElementById('payInfo')&&!document.getElementById('askQ')`), await E(`document.getElementById('modals').textContent`));
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
