// Bản 207: dự án đi theo 5 bước (Báo giá, Đơn hàng, Mua hàng, Giao hàng, Tài chính); nút phạm vi Cả dự án / HĐ / PO; trang HĐ còn Thông tin chung + Dòng hàng;
// đường dẫn cũ của trang HĐ và trang dự án vẫn mở đúng chỗ; menu trái xếp lại. Không đổi cấu trúc dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), V = async (a, p) => { const r = await A(a, p); if (!r.ok) throw new Error(a + ': ' + r.error); return r.data; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 820, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(w || 2200); };
  const steps = () => E(`[...document.querySelectorAll('#pjTabs a.st')].map(a=>a.dataset.g+':'+(a.className.match(/st-(done|part|todo|off)/)||[])[1]).join(' ')`);
  const has = q => E(`!!document.querySelector(${JSON.stringify(q)})`), H = () => E('location.hash'), txt = q => E(`(document.querySelector(${JSON.stringify(q)})||{}).textContent||''`);

  console.log('— Menu trái');
  T('nhóm và thứ tự mục đúng hình duyệt', await E(`[...document.querySelectorAll('#nav .grp, #nav a[data-k]')].map(e=>e.classList.contains('grp')?'['+e.textContent+']':e.dataset.k).join(' ')`) === '[Hằng ngày] dashboard tasks [Làm việc] projects customers [Tra cứu] quotes docs purchases settles [Hàng hóa] pricelist imports stock [Hệ thống] config');

  console.log('— Dự án mới: trạng thái từng bước (Code.gs pjSteps_)');
  const cu = await V('save', { table: 'customers', rec: { name: 'Công ty CP Mẫu 207' } }), pj = await V('save', { table: 'projects', rec: { name: 'Công trình 207', customer_id: cu.id } }), td = await E('today()'), P = '#/project/' + pj.id;
  await E('MEMO={};reloadLookups()'); await sleep(300); await go(P);
  T('chưa có gì: Báo giá chưa làm, các bước sau chưa tới', await steps() === 'quotes:todo docs:off purchases:off deliveries:off money:off', await steps());
  T('thanh có Tổng quan, 5 bước, Công việc, Hồ sơ tệp', await E(`[...document.querySelectorAll('#pjTabs .st-t')].map(a=>a.textContent).join('|')`) === 'Tổng quan|Báo giá|Đơn hàng|Mua hàng|Giao hàng|Tài chính|Công việc|Hồ sơ tệp');
  T('khách thiếu MST, địa chỉ → nhãn cạnh tên khách', await txt('#pjMiss') === 'thiếu MST, địa chỉ', await txt('#pjMiss'));
  T('trước tiêu đề có link về danh sách Dự án', await E(`document.querySelector('#crumb a').getAttribute('href')`) === '#/projects');

  const it = [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 10, cost: 1000000, price: 1500000, vat_line: 10 }, { name: 'Bình bột 4kg', unit: 'Bình', qty: 20, cost: 200000, price: 300000, vat_line: 10 }];
  const terms = [{ name: 'Tạm ứng', kind: 'TU', pct: 30, days: 7, base: 'sign', on: 'incl', tid: 'a1' }, { name: 'Thanh toán đợt giao', kind: 'DOT', pct: 100, days: 30, tid: 'a2' }];
  const hd = (await V('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, doc_no: '207/HĐ', sign_date: td, terms }, items: it })).doc;
  const po = (await V('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, vat_pct: 10, doc_no: 'PO-207', sign_date: td, ext: { po_kind: 'own' } }, items: [{ name: 'Lăng phun', unit: 'Cái', qty: 5, cost: 100000, price: 160000, vat_line: 10 }] })).doc;
  const hi = (await V('get', { table: 'docs', id: hd.id })).items;
  await go(P + '/docs'); T('đã ký HĐ: Đơn hàng xong; mua, giao, tiền chưa làm', await steps() === 'quotes:done docs:done purchases:todo deliveries:todo money:todo', await steps());
  const sup = await V('supplierSave', { rec: { name: 'NCC Mẫu 207' } });
  await V('purchaseSave', { rec: { supplier_id: sup.id, order_date: td, vat_pct: 10, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: hd.id, doc_item_id: hi[0].id, name: hi[0].name, unit: 'Cái', qty: 10, price: 1100000 }] });
  const dl = (await V('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: td, status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: hi[0].id, name: hi[0].name, unit: 'Cái', qty: 10 }] })).delivery;
  await V('save', { table: 'certs', rec: { project_id: pj.id, delivery_id: dl.id, items: [{ name: hi[0].name, qty: 10 }] } });
  await V('save', { table: 'advances', rec: { project_id: pj.id, doc_id: hd.id, term_index: 1, date: td, amount: 6930000 } });
  await V('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: td, type: 'Vận chuyển', payer: 'HATO', amount: 500000, note: 'Xe 1' } });
  await V('save', { table: 'costs', rec: { project_id: pj.id, doc_id: '', date: td, type: 'Khác', payer: 'HATO', amount: 100000, note: 'Chung' } });
  await go(P + '/deliveries'); T('mua một phần, giao một phần, thu một phần → đang làm', await steps() === 'quotes:done docs:done purchases:part deliveries:part money:part', await steps());

  console.log('— Bước Giao hàng');
  T('có báo cáo giao hàng và Phiếu giao và hồ sơ', /Thống kê khối lượng giao hàng/.test(await txt('#view')) && await has('#pjDeliv'));
  T('bảng phiếu giao: Xuất xưởng "Có", Bảo hành "Chưa có"', await E(`(()=>{const t=document.querySelector('#pjDeliv table'),h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim()),r=[...t.querySelector('tbody tr').children].map(x=>x.textContent.trim());return r[h.findIndex(x=>/^Xuất xưởng/.test(x))]+'|'+r[h.findIndex(x=>/^Bảo hành/.test(x))]})()`) === 'Có|Chưa có');
  T('không lặp bảng số tiền của Tổng quan', !(await has('#pjHead')));
  T('nút phạm vi: Cả dự án, 207/HĐ, PO-207', await E(`[...document.querySelectorAll('#pjScope .scp')].map(a=>a.textContent).join('|')`) === 'Cả dự án|207/HĐ|PO-207');
  await E(`document.querySelector('#pjScope [data-id="${hd.id}"]').click()`); await sleep(3000);
  T('bấm 207/HĐ: đợt giao + báo cáo giao của riêng HĐ', await H() === P + '/deliveries/' + hd.id && /GH/.test(await txt('#docDeliv')) && /Tủ chữa cháy/.test(await txt('#repDeliv')) && !/Lăng phun/.test(await txt('#view')), await H());
  T('sang bước khác vẫn giữ HĐ đang xem', await E(`document.querySelector('#pjTabs [data-g=money]').getAttribute('href')`) === P + '/money/' + hd.id);

  console.log('— Bước Tài chính');
  await go(P + '/money', 3000);
  const M = await V('projectMoney', { id: pj.id });
  T('lãi: lúc báo giá 11.300.000 (không phụ phí), hiện tại trừ giá mua thực và chi phí', M.profit.now.value === 21800000 && M.profit.now.other === 600000 && M.profit.now.profit === M.profit.now.value - M.profit.now.cost - 600000 && M.profit.plan.other === 0, M.profit);
  const pf = (await V('projectBundle', { id: pj.id })).summary; T('lãi hiện tại, lãi phần đã giao khớp số ở Tổng quan', Math.round(pf.profit) === M.profit.now.profit && Math.round(pf.profit_real) === M.profit.done.profit, [pf.profit, M.profit.now.profit]);
  T('các đợt: tạm ứng đã thu, đợt giao theo phiếu, PO riêng', M.pay.rows.length === 3 && M.pay.rows[0].state === 'THU' && M.pay.rows[1].lot_code === dl.code && M.pay.rows[2].doc_id === po.id, M.pay.rows);
  T('đã thu gồm tạm ứng; còn phải thu theo hàng đã giao', M.pay.got === 6930000 && M.pay.owe === 16500000 - 6930000, M.pay);
  T('trang có Lãi, Thanh toán, lãi từng văn bản, chi phí trên một trang', await has('#pjProfit') && await has('#pjPay') && await has('.profitbox') && /Xe 1/.test(await txt('#pjCosts')) && /Chung/.test(await txt('#pjCosts')));
  T('nút "+ Ghi chi phí" chỉ có một', await E(`[...document.querySelectorAll('#view button')].filter(b=>/chi phí/i.test(b.textContent)).length`) === 1);
  await E(`document.querySelector('#pjPay tbody tr a').click()`); await sleep(3000);
  T('bấm một đợt: hồ sơ thanh toán, lãi, chi phí của riêng HĐ', await H() === P + '/money/' + hd.id && await has('#docMoney') && await has('#repProfit') && /Xe 1/.test(await txt('#docCosts')) && !/Chung/.test(await txt('#docCosts')));
  await go(P + '/purchases/' + hd.id, 2600); T('Mua hàng riêng HĐ: nguồn hàng từng dòng', /Tủ chữa cháy/.test(await txt('#buyLines')) && await has('#btnHubBuy'));
  await go(P + '/costs'); T('đường dẫn cũ …/costs: mở riêng Chi phí, bước Tài chính sáng', await E(`document.querySelector('#pjTabs a.on').dataset.g`) === 'money' && await txt('#pjSub a.on') === 'Chi phí khác');
  await go(P + '/deliveries/khong-co'); T('mã văn bản không thuộc dự án: hiện cả dự án, không lỗi', await txt('#pjScope .scp.on') === 'Cả dự án');

  console.log('— Trang HĐ');
  await go('#/doc/' + hd.id, 2800);
  T('chỉ còn Thông tin chung và Dòng hàng', await E(`[...document.querySelectorAll('#docTabs .dtab')].map(b=>b.dataset.k).join()`) === 'info,lines');
  T('tệp đính kèm ở Thông tin chung; không còn khối giao / mua / tiền / chi phí / báo cáo', await has('#pane-info #docFiles') && !(await has('#docDeliv,#docBuy,#docMoney,#docCosts,#docReport,#docStock')));
  T('thanh bước: Đơn hàng đang mở, đầu thanh là mã dự án', await E(`document.querySelector('#pjTabs [aria-current=step]').dataset.g`) === 'docs' && await txt('#pjTabs .st-pj') === pj.code);
  T('bấm Giao hàng trên thanh → phần giao của HĐ này', await E(`document.querySelector('#pjTabs [data-g=deliveries]').getAttribute('href')`) === P + '/deliveries/' + hd.id);
  for (const [k, to] of [['giao', 'deliveries'], ['buy', 'purchases'], ['costs', 'money'], ['money', 'money'], ['report', 'money']]) { await go('#/projects', 700); await go('#/doc/' + hd.id + '/' + k, 2200); T('đường dẫn cũ …/' + k + ' → bước ' + to, await H() === P + '/' + to + '/' + hd.id, await H()); }
  await go('#/doc/' + hd.id + '/money', 3000); await E(`document.getElementById('lnkPayCond').click()`); await sleep(3000);
  T('"Sửa điều kiện thanh toán" mở HĐ đúng khối', await H() === '#/doc/' + hd.id && await E(`(()=>{const r=document.getElementById('payCond').getBoundingClientRect();return r.top<innerHeight&&r.bottom>0})()`));
  await go('#/doc/new?project=' + pj.id + '&type=PO', 2600); T('tạo PO mới: 2 tab, có ô đính kèm tệp, không có thanh bước', await E(`document.querySelectorAll('#docTabs .dtab').length`) === 2 && await has('#pane-info #docFiles') && !(await has('#pjTabs')));

  console.log('— Thu đủ, giao đủ; phân quyền; điện thoại');
  await V('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: td, status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: hi[1].id, name: hi[1].name, unit: 'Bình', qty: 20 }, { doc_id: po.id, doc_item_id: (await V('get', { table: 'docs', id: po.id })).items[0].id, name: 'Lăng phun', unit: 'Cái', qty: 5 }] });
  await V('save', { table: 'payments', force: true, rec: { project_id: pj.id, doc_id: hd.id, date: td, amount: 23980000 - 6930000 } });
  const s5 = (await V('projectSteps', { id: pj.id })).five; T('giao đủ, thu đủ → cả 5 bước xong', s5.every(x => x.state === 'done'), s5);
  await E(`S.perms.canCost=false;S.perms.costs.view=false;1`); await go('#/projects', 600); await go(P + '/money', 2500);
  T('không có quyền chi phí: không hiện Lãi và Chi phí, vẫn có Thanh toán', !(await has('#pjCosts,.profitbox')) && await has('#pjPay'));
  await E(`S.perms.canCost=true;S.perms.costs.view=true;1`);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const u of [P, P + '/deliveries', P + '/money', P + '/money/' + hd.id, '#/doc/' + hd.id]) { await go(u, 2600); T('điện thoại không tràn ngang: ' + u.replace(pj.id, 'x').replace(hd.id, 'hd'), await E(`Math.max(document.documentElement.scrollWidth,document.getElementById('main').scrollWidth+innerWidth-document.getElementById('main').getBoundingClientRect().width,document.getElementById('view').scrollWidth-document.getElementById('view').clientWidth+innerWidth)<=innerWidth+1`)); }
  T('bước đang mở nằm trong tầm nhìn', await E(`(()=>{const r=document.querySelector('#pjTabs a.on').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})()`));
  const er = pg.logs.filter(x => /error|exception/i.test(JSON.stringify(x)) && !/favicon|ERR_|404/.test(JSON.stringify(x))); T('không lỗi console', !er.length, er);
  console.log(`${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
