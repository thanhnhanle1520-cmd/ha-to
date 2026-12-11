// Bản 102: báo cáo dự án A4 chi tiết — mở từ Báo cáo ▾ › Báo cáo dự án; xem trước có 5 mục, ẩn lãi đổi ngay.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Đầu tư Minh An' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng KCN Tân Phú Trung', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-20), doc_no: '27/2026/HĐMB', vat_pct: 10, terms: [{ name: 'Tạm ứng', pct: 30, days: 7, base: 'sign' }, { name: 'Giao hàng', pct: 65, days: 30, base: 'deliv' }, { name: 'Bảo hành', pct: 5, days: 365, base: 'deliv' }] },
    items: [{ name: 'Tủ chữa cháy trong nhà 600x900', unit: 'Bộ', qty: 12, price: 2150000, cost: 1450000 }, { name: 'Bình bột ABC 4kg', unit: 'Bình', qty: 40, price: 210000, cost: 165000 }, { name: 'Lăng phun D50', unit: 'Cái', qty: 12, price: 180000, cost: 195000 }, { name: 'Cuộn vòi D50 20m', unit: 'Cuộn', qty: 12, price: 650000, cost: 470000 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  await A('docItemSkip', { id: its[3].id, skip_qty: 2, skip_reason: 'Đổi thiết kế' });
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-6), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bộ', qty: 8 }, { doc_id: hd.id, doc_item_id: its[1].id, name: its[1].name, unit: 'Bình', qty: 40 }] });
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(3), status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bộ', qty: 4 }] });
  await A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: addD(-6), type: 'Vận chuyển', amount: 1200000, payer: 'HATO' } });
  await A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, date: addD(-15), amount: 5000000, term_index: 1 } });
  await A('save', { table: 'guarantees', rec: { project_id: pj.id, doc_id: hd.id, kind: 'THHD', no: 'BL-TH/26/0412', bank: 'Vietcombank', amount: 4000000, start_date: addD(-20), end_date: addD(10) } });
  await A('taskSave', { rec: { title: 'Gửi biên bản nghiệm thu đợt 1 cho khách ký', project_id: pj.id, start_date: addD(-3), end_date: addD(-1), status: 'Đang làm', type: 'Giao hàng' } });

  console.log('— 1. Mở từ Báo cáo ▾ › Báo cáo dự án');
  await E(`MEMO={};location.hash='#/project/${pj.id}'`); await sleep(3500);
  await E(`document.getElementById('btnReport').click()`); await sleep(200);
  await E(`document.getElementById('miReport').click()`); await sleep(2500);
  const src = await E(`(document.getElementById('bcFrame')||{}).srcdoc||''`);
  T('xem trước có 5 mục', ['1. Hợp đồng / PO', '2. Tiến độ', '3. Thanh toán &amp; bảo lãnh', '4. Lãi gộp', '5. Việc còn tồn'].every(k => src.includes(k)), src.slice(0, 200));
  T('có thẻ số + thanh tiến độ + cột Không giao + dòng lỗ', /class="kp"/.test(src) && /class="bar"/.test(src) && /Không giao/.test(src) && /Dòng hàng lỗ/.test(src));
  await E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  await pg.shot(SHOT + '/s102_1_modal.png');
  await E(`document.getElementById('bcHide').click()`); await sleep(2000);
  const src2 = await E(`document.getElementById('bcFrame').srcdoc`);
  T('tick Ẩn phần lãi → bỏ mục Lãi gộp, Việc còn tồn thành mục 4', !/Lãi gộp|Giá vốn/.test(src2) && /4\. Việc còn tồn/.test(src2));
  await E(`document.getElementById('bcHide').click()`); await sleep(2000);

  console.log('— 2. Trang A4 in (ảnh toàn trang)');
  const r = await A('export', { kind: 'bcda', id: '', ids: pj.id, format: 'html', print: 1 });
  T('xuất HTML được', r && r.ok, r);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 2300, deviceScaleFactor: 1, mobile: false });
  await E(`document.open();document.write(${JSON.stringify(r.data.html)});document.close();1`); await sleep(800);
  await pg.shot(SHOT + '/s102_2_a4.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.kill && c.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
