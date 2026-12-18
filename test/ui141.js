// Bản 141: kế hoạch thu tiền (payPlan_) — từng đợt giao là 1 khoản, PO riêng, nhắc ở Cần xử lý hôm nay (đợt giao, hồ sơ TT, trước giao), trang Kế hoạch thu tiền + chép tin.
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
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Xây dựng Kế hoạch 141' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng 141', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const C = await E(`JSON.parse(JSON.stringify(PAY_PRESETS_.find(p=>p.id==='C').terms))`);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-60), doc_no: 'HĐ-141', terms: C },
    items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 10000000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const D1 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-50), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: 'Tủ', unit: 'Cái', qty: 30 }] })).data.delivery;
  const D2 = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-12), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: 'Tủ', unit: 'Cái', qty: 20 }] })).data.delivery;
  // PO riêng 100% trước giao + phiếu giao dự kiến 3 ngày nữa
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Khách PO 141' } })).data;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Dự án PO 141', customer_id: cu2.id, status: 'Đang thực hiện' } })).data;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj2.id, customer_id: cu2.id, sign_date: addD(-2), doc_no: 'PO-141', terms: [{ kind: 'TRUOC', name: 'Thanh toán 100% trước khi giao hàng', pct: 100, remind: 3 }] }, items: [{ name: 'Bình bột 4kg', unit: 'Bình', qty: 10, price: 300000, vat_line: 8 }] })).data.doc;
  const pit = (await A('get', { table: 'docs', id: po.id })).data.items;
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj2.id, date: addD(3), status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: pit[0].id, name: 'Bình', unit: 'Bình', qty: 10 }] });

  console.log('— 1. Máy chủ: payPlan');
  const P = (await A('payPlan', {})).data;
  const mine = P.rows.filter(r => r.doc_id === hd.id), lots = mine.filter(r => r.kind === 'DOT');
  T('HĐ mẫu C: 2 đợt giao là 2 khoản riêng, hạn = ngày giao + 45', lots.length === 2 && lots[0].due_date === addD(-5) && lots[1].due_date === addD(33), lots.map(r => [r.lot_code, r.due_date, r.left]));
  T('đợt giao 1 (30 tủ): 95% × 324tr − TƯ 30tr = 277.800.000, quá hạn 5 ngày', lots[0].left === 277800000 && lots[0].state === 'QUA' && lots[0].bucket === 'QUA' && lots[0].gap === -5, lots[0]);
  T('tạm ứng chờ BL → "Chưa có hạn"', mine.some(r => r.kind === 'TU' && r.state === 'CHUA' && r.left === 100000000), mine.filter(r => r.kind === 'TU'));
  T('giữ lại / quyết toán chưa phát sinh thì không vào danh sách tiền 0', !mine.some(r => r.left <= 0));
  const pr = P.rows.filter(r => r.doc_id === po.id)[0];
  T('PO riêng 100% trước giao: hạn = ngày giao dự kiến, trạng thái "Trước khi giao", 3.240.000', pr && pr.kind === 'TRUOC' && pr.due_date === addD(3) && pr.state === 'TRUOC' && pr.left === 3240000, pr);
  T('tổng quá hạn có khoản đợt giao 1', P.totals.qua >= 277800000, P.totals);

  console.log('— 2. Cần xử lý hôm nay');
  const TL = (await A('todayList', {})).data.items;
  T('nhắc đợt giao quá hạn: "Đợt giao GH… (HĐ …) quá hạn thanh toán"', TL.some(x => x.kind === 'pay' && x.title.includes(D1.code) && /quá hạn thanh toán/.test(x.title)), TL.map(x => x.title));
  T('nhắc gửi hồ sơ thanh toán đợt giao 2 (hạn giao + 10 ngày đã qua)', TL.some(x => x.kind === 'paydoc' && x.title.includes(D2.code)), TL.filter(x => x.kind === 'paydoc'));
  T('nhắc PO "thu trước khi giao"', TL.some(x => x.kind === 'pay' && /PO-?\S* .*trước khi giao|trước khi giao/.test(x.title) && x.title.includes(po.code)), TL.filter(x => x.kind === 'pay').map(x => x.title));
  await A('delivPaydoc', { id: D2.id, date: addD(-1) });
  const TL2 = (await A('todayList', {})).data.items;
  T('ghi Đã gửi HS → hết nhắc hồ sơ', !TL2.some(x => x.kind === 'paydoc' && x.title.includes(D2.code)));

  console.log('— 3. Trang Kế hoạch thu tiền');
  T('bản 148: menu KHÔNG còn "Kế hoạch thu tiền"', await E(`!document.querySelector('#nav a[data-k="payplan"]')`));
  await go('#/payplan', 3500);
  const kp = await E(`document.getElementById('ppKpi').textContent`);
  T('4 thẻ: Quá hạn · tuần này · tới hết tháng · tổng', /Quá hạn/.test(kp) && /tuần này/.test(kp) && /hết tháng/.test(kp) && /Tổng còn phải thu/.test(kp), kp);
  const rows = await E(`[...document.querySelectorAll('#view table.t tbody tr')].map(r=>r.textContent)`);
  T('bảng có dòng đợt giao quá hạn của HĐ-141', rows.some(t => t.includes(D1.code) && /Quá hạn 5 ngày/.test(t)), rows.slice(0, 4));
  await NOTOAST(); await pg.shot(SHOT + '/s141_ke_hoach_thu.png');
  await E(`window.__cp='';copyText=function(t){window.__cp=t;return Promise.resolve(true)};document.getElementById('btnPpCopy').click();1`); await sleep(400);
  const cp = await E(`window.__cp`);
  T('Chép tin tuần này: gom theo khách, có số HĐ, khoản, QUÁ HẠN, tổng', cp.includes('Công ty Xây dựng Kế hoạch 141') && cp.includes('HĐ-141') && /QUÁ HẠN/.test(cp) && /Tổng: /.test(cp), cp);
  await E(`[...document.querySelectorAll('#view table.t tbody tr')].find(r=>r.textContent.includes(${JSON.stringify(D1.code)})).click();1`); await sleep(2500);
  T('bấm dòng → mở tab Điều khoản thanh toán của HĐ', await E(`location.hash`) === '#/doc/' + hd.id + '/money');
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
