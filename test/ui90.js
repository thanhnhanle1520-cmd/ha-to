// Bản 90: In hàng loạt trong HĐ / PO — chọn đợt giao, tick mẫu (HĐ, TBGH, BBGH, BBGNCT, xuất xưởng, bảo hành), xuất 1 lần (PDF gộp / Word zip).
// Mở từ menu In / Xuất (mục "In hàng loạt…") hoặc nút "In hàng loạt" ở tab Giao hàng & hồ sơ. Chỉ đọc, không đổi dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 3000); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const closeModals = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());document.querySelectorAll('.pop').forEach(x=>x._close?x._close():x.remove());1`);
  const spy = () => E(`window.__jobs=null;window.__orig=window.__orig||bulkExportJobs;bulkExportJobs=function(j,f,b){window.__jobs={j:j.map(x=>x.kind+':'+x.id),f:f,b:b};return Promise.resolve(null)};1`);
  const unspy = () => E(`if(window.__orig)bulkExportJobs=window.__orig;1`);
  const ck = (id, v) => E(`(()=>{const i=document.getElementById(${JSON.stringify(id)});if(i.checked!==${v}){i.click();}return i.checked})()`);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Thử In Hàng Loạt 90 ' + Date.now() }, force: true })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho thử in hàng loạt 90', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 90' },
    items: [{ code: 'BCC-4', name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 10, price: 400000, vat_line: 10 }, { name: 'Tủ chữa cháy', unit: 'Cái', qty: 4, price: 1500000, vat_line: 10 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items, binh = its.find(x => /Bình/.test(x.name)), tu = its.find(x => /Tủ/.test(x.name));
  const dl1 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-05', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: binh.id, name: binh.name, unit: 'Bình', qty: 10 }] })).data.delivery;
  const dl2 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-08', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: tu.id, name: tu.name, unit: 'Cái', qty: 2 }] })).data.delivery;
  const dl3 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-09', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: tu.id, name: tu.name, unit: 'Cái', qty: 2 }] })).data.delivery;
  const cr = await A('save', { table: 'certs', rec: { project_id: pj.id, doc_id: hd.id, delivery_id: dl1.id, issue_date: '2026-12-05' } });
  const wr = await A('save', { table: 'warranties', rec: { project_id: pj.id, doc_id: hd.id, delivery_id: dl1.id, start_date: '2026-12-05', months: 12 } });
  T('chuẩn bị: 3 đợt giao (2 Đã giao, 1 Nháp), đợt 1 có xuất xưởng + bảo hành', dl1 && dl2 && dl3 && cr.ok && wr.ok, [cr, wr]);
  const cert = cr.data, war = wr.data;

  console.log('— 1. Mở từ menu In / Xuất');
  await go('#/doc/' + hd.id + '/info');
  await E(`document.getElementById('btnDocPrint').click()`); await sleep(300);
  T('menu In / Xuất có mục "In hàng loạt…"', await E(`!!document.querySelector('.pop #miBulk')`));
  await E(`document.querySelector('.pop #miBulk').click()`); await sleep(2500);
  T('mở hộp In hàng loạt', await E(`!!document.getElementById('bulkPrint')`));
  const dls = await E(`[...document.querySelectorAll('#bpDl input')].map(i=>i.id+'='+i.checked)`);
  T('mặc định tick các đợt Đã giao, bỏ đợt Nháp', dls.join() === ['bpDl_' + dl1.id + '=true', 'bpDl_' + dl2.id + '=true', 'bpDl_' + dl3.id + '=false'].join(), dls);
  T('đợt 2 Đã giao chưa có xuất xưởng / bảo hành → ghi "thiếu …"', await E(`/thiếu xuất xưởng, bảo hành/.test(document.getElementById('bpDl_${dl2.id}').closest('label').textContent)`));
  const fm = await E(`[...document.querySelectorAll('#bpForms input')].map(i=>i.id+'='+i.checked)`);
  T('mẫu: Hợp đồng + TBGH, BBGH, BBGNCT, Xuất xưởng, Bảo hành, tick sẵn hết', fm.join() === 'bpHd=true,bpF_tbgh=true,bpF_bbgh=true,bpF_bbct=true,bpF_cnxx=true,bpF_bh=true', fm);
  T('số từng loại hiện cạnh tên mẫu: TBGH (2), Xuất xưởng (1)', await E(`document.getElementById('bpF_tbgh').closest('label').textContent.includes('(2)')&&document.getElementById('bpF_cnxx').closest('label').textContent.includes('(1)')`));
  T('dòng tổng: "Sẽ xuất 9 chứng từ" (1 HĐ + 2 đợt × 3 biên bản + 1 xuất xưởng + 1 bảo hành)', await E(`document.getElementById('bpSum').textContent`) === 'Sẽ xuất 9 chứng từ.', await E(`document.getElementById('bpSum').textContent`));
  await NOTOAST(); await pg.shot(SHOT + '/s90_1_in_hang_loat.png');

  console.log('— 2. Thứ tự và lọc');
  await spy();
  await E(`document.getElementById('btnBpPdf').click()`); await sleep(400);
  let J = await E(`window.__jobs`);
  T('PDF gộp: thứ tự HĐ → đợt 1 (TBGH, BBGH, BBGNCT, xuất xưởng, bảo hành) → đợt 2', J && J.f === 'pdf' && J.j.join() === ['hd:' + hd.id, 'tbgh:' + dl1.id, 'bbgh:' + dl1.id, 'bbct:' + dl1.id, 'cnxx:' + cert.id, 'bh:' + war.id, 'tbgh:' + dl2.id, 'bbgh:' + dl2.id, 'bbct:' + dl2.id].join(), J);
  T('bấm xuất → đóng hộp', !(await E(`!!document.getElementById('bulkPrint')`)));
  await E(`bulkPrintModal(${JSON.stringify(hd)})`); await sleep(2500);
  await ck('bpHd', false); await ck('bpF_tbgh', false); await ck('bpDl_' + dl1.id, false); await ck('bpDl_' + dl3.id, true);
  T('bỏ HĐ, bỏ TBGH, đổi đợt → tổng cập nhật ngay', await E(`document.getElementById('bpSum').textContent`) === 'Sẽ xuất 4 chứng từ.', await E(`document.getElementById('bpSum').textContent`));
  await E(`document.getElementById('btnBpDoc').click()`); await sleep(400);
  J = await E(`window.__jobs`);
  T('Word (zip): chỉ BBGH, BBGNCT của đợt 2, 3; tên file theo số HĐ', J && J.f === 'doc' && J.j.join() === ['bbgh:' + dl2.id, 'bbct:' + dl2.id, 'bbgh:' + dl3.id, 'bbct:' + dl3.id].join() && /_ho_so_/.test(J.b), J);
  await E(`bulkPrintModal(${JSON.stringify(hd)})`); await sleep(2500);
  for (const id of ['bpHd', 'bpF_tbgh', 'bpF_bbgh', 'bpF_bbct', 'bpF_cnxx', 'bpF_bh']) await ck(id, false);
  T('bỏ hết mẫu → "Chưa chọn chứng từ nào", bấm PDF không xuất', await E(`document.getElementById('bpSum').textContent`) === 'Chưa chọn chứng từ nào.' && (await E(`window.__jobs=null;document.getElementById('btnBpPdf').click();window.__jobs`)) === null);
  await closeModals(); await unspy();

  console.log('— 3. Xuất thật (PDF gộp)');
  await E(`bulkPrintModal(${JSON.stringify(hd)})`); await sleep(2500);
  await ck('bpDl_' + dl2.id, false);
  await E(`document.getElementById('btnBpPdf').click()`); await sleep(6000);
  const pv = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();const f=o&&o.querySelector('iframe');const s=f?f.srcdoc:'';return {t:o?o.textContent.slice(0,60):'',n:(s.match(/class="bulkpg"/g)||[]).length,dl:s.includes(${JSON.stringify(dl1.code)})}})()`);
  T('mở 1 trang xem trước gộp 6 chứng từ (HĐ + 3 biên bản + xuất xưởng + bảo hành của đợt 1)', /Xuất gộp 6 chứng từ/.test(pv.t) && pv.n === 6 && pv.dl, pv);
  await NOTOAST(); await pg.shot(SHOT + '/s90_2_pdf_gop.png');
  await closeModals();

  console.log('— 4. Nút ở tab Giao hàng & hồ sơ');
  await go('#/doc/' + hd.id + '/giao');
  T('tab Giao hàng & hồ sơ có nút "In hàng loạt"', await E(`!!document.querySelector('#docDeliv #btnHubBulk')`));
  await E(`document.getElementById('btnHubBulk').click()`); await sleep(2500);
  T('bấm → mở cùng hộp In hàng loạt', await E(`!!document.getElementById('bulkPrint')`));
  await closeModals();

  console.log('— 5. PO không có mẫu in riêng');
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-06', doc_no: 'PO 90' }, items: [{ code: 'BCC-4', name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 2, price: 400000, vat_line: 10 }] })).data.doc;
  await go('#/doc/' + po.id + '/giao');
  T('PO chưa có đợt giao: tab Giao không có nút In hàng loạt', !(await E(`!!document.getElementById('btnHubBulk')`)));
  await go('#/doc/' + po.id);
  await E(`document.getElementById('btnDocPrint').click()`); await sleep(300); await E(`document.querySelector('.pop #miBulk').click()`); await sleep(2500);
  T('PO: hộp không có ô Hợp đồng, báo "Chưa có đợt giao nào"', !(await E(`!!document.getElementById('bpHd')`)) && /Chưa có đợt giao nào/.test(await E(`document.getElementById('bpDl').textContent`)) && await E(`document.getElementById('bpSum').textContent`) === 'Chưa chọn chứng từ nào.');
  await closeModals();

  console.log('— 6. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/info', 3200);
  await E(`bulkPrintModal(${JSON.stringify(hd)})`); await sleep(2500);
  T('điện thoại: hộp không tràn ngang', await E(`(()=>{const b=document.getElementById('bulkPrint');return b.scrollWidth<=b.clientWidth+1&&document.documentElement.scrollWidth<=392})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s90_3_dien_thoai.png');
  await closeModals();

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
