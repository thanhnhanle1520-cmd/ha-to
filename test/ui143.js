// Bản 143: nhắc xuất hóa đơn theo đợt giao (bảng INVOICES), tin Zalo chỉ thông tin giao hàng (KHÔNG giá), mở zalo.me/SĐT người xuất hóa đơn, ghi số hóa đơn.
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
  const cfg = (await A('getConfig', {})).data.cfg;
  await A('saveConfig', { cfg: Object.assign({}, cfg, { inv_person: 'Chị Lan kế toán', inv_phone: '+84 901 234 567', inv_days: '2' }) });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Hóa đơn 143', tax_code: '0312345678' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh 143', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: addD(-10), doc_no: 'PO-143/2026' }, items: [{ name: 'Bình bột ABC 4kg', model: 'MFZL4', unit: 'Bình', qty: 10, price: 456000, vat_line: 8 }, { name: 'Kệ bình đôi', unit: 'Cái', qty: 5, price: 123000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-3), status: 'DA_GIAO' }, items: its.map(x => ({ doc_id: po.id, doc_item_id: x.id, name: x.name, model: x.model, unit: x.unit, qty: x.qty })) })).data.delivery;
  const dl2 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-1), status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 0 }] })).data.delivery;

  console.log('— 1. Nhắc ở Cần xử lý hôm nay');
  let TL = (await A('todayList', {})).data.items;
  const it = TL.find(x => x.kind === 'invoice' && x.delivery_id === dl.id);
  T('đợt giao Đã giao 3 ngày trước (≥ 2 ngày) chưa có hóa đơn → nhắc "Xuất hóa đơn đợt giao …"', it && it.title.includes(dl.code) && it.title.includes('PO-143/2026'), TL.filter(x => x.kind === 'invoice'));
  T('đợt giao mới 1 ngày (< 2 ngày) chưa nhắc', !TL.some(x => x.kind === 'invoice' && x.delivery_id === dl2.id));

  console.log('— 2. Tin Zalo: chỉ thông tin giao hàng, không giá');
  const I = (await A('invoiceInfo', { delivery_id: dl.id })).data;
  T('tin có khách + MST, dự án, số PO, phiếu giao + ngày, hàng + SL + ĐVT', /Công ty Hóa đơn 143 \(MST 0312345678\)/.test(I.text) && /Kho lạnh 143/.test(I.text) && /PO-143\/2026/.test(I.text) && I.text.includes(dl.code) && /1\. Bình bột ABC 4kg \(MFZL4\): 10 Bình/.test(I.text) && /2\. Kệ bình đôi: 5 Cái/.test(I.text), I.text);
  T('tin KHÔNG có giá / thành tiền / VAT tiền', !/456\.000|123\.000|456000|123000|đơn giá|thành tiền|tổng| đ( |$|\n)/im.test(I.text), I.text);
  T('SĐT Zalo chuẩn hóa +84 901 234 567 → 0901234567, có tên người nhận', I.phone === '0901234567' && I.person === 'Chị Lan kế toán', I);

  console.log('— 3. Giao diện');
  await go('#/tasks', 3500);
  T('Cần xử lý hôm nay: dòng "Xuất hóa đơn" có nút Gửi Zalo kế toán + Đã xuất…', await E(`(()=>{const r=[...document.querySelectorAll('tr.today-it[data-kind="invoice"]')].find(r=>r.textContent.includes(${JSON.stringify(dl.code)}));return !!r&&!!r.querySelector('button[aria-label="Gửi Zalo xuất hóa đơn"]')&&!!r.querySelector('button[aria-label="Ghi số hóa đơn"]')})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s143_1_can_xu_ly.png');
  await E(`window.__cp='';window.__op='';copyText=function(t){window.__cp=t;return Promise.resolve(true)};window.open=function(u){window.__op=u;return null};[...document.querySelectorAll('tr.today-it[data-kind="invoice"]')].find(r=>r.textContent.includes(${JSON.stringify(dl.code)})).querySelector('button[aria-label="Gửi Zalo xuất hóa đơn"]').click();1`); await sleep(2500);
  T('bấm Gửi Zalo kế toán → chép tin + mở https://zalo.me/0901234567', (await E(`window.__op`)) === 'https://zalo.me/0901234567' && (await E(`window.__cp`)).includes(dl.code), [await E(`window.__op`)]);
  TL = (await A('todayList', {})).data.items;
  T('đã nhắc → dòng ghi "đã nhắc kế toán dd/mm" (vẫn nhắc tới khi có số hóa đơn)', TL.some(x => x.kind === 'invoice' && x.delivery_id === dl.id && /đã nhắc kế toán/.test(x.title)));
  // tab Giao hàng của PO: dòng Hóa đơn VAT
  await go('#/doc/' + po.id + '/giao');
  T('tab Giao hàng & hồ sơ: mỗi đợt Đã giao có dòng "Hóa đơn VAT" chưa xuất (vàng)', await E(`(()=>{const r=document.querySelector('tr[data-ref="invoice"]');return !!r&&r.classList.contains('hub-miss')&&/chưa xuất/.test(r.textContent)})()`));
  await E(`document.querySelector('tr[data-ref="invoice"] button[aria-label="Ghi số hóa đơn"]').click();1`); await sleep(800);
  await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();const i=[...o.querySelectorAll('label')].find(l=>/Số hóa đơn/.test(l.textContent)).querySelector('input');i.value='0001234';i.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('btnInvSave').click()})();1`); await sleep(2500);
  T('ghi số hóa đơn 0001234 → dòng hiện số, hết vàng', await E(`(()=>{const r=document.querySelector('tr[data-ref="invoice"]');return !!r&&!r.classList.contains('hub-miss')&&/0001234/.test(r.textContent)})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s143_2_hoa_don_dot_giao.png');
  TL = (await A('todayList', {})).data.items;
  T('có số hóa đơn → hết nhắc', !TL.some(x => x.kind === 'invoice' && x.delivery_id === dl.id));
  T('ghi lại cùng số (chạy lại) không tạo dòng trùng', (await A('invoiceMark', { delivery_id: dl.id, no: '0001234', date: addD(0) })).ok && (await E(`ss_().getSheetByName('INVOICES').getDataRange().getValues().filter(r=>r.includes(${JSON.stringify(dl.id)})).length`)) === 1);
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
