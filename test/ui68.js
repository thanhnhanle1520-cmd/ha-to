// Bản 68 — giao hàng: thời gian giao dự kiến ghi tay, để trống ngày trên TBGH / biên bản, nút In / Xuất; đơn mua: VAT từng dòng (ô chọn), VAT mặc định + áp tất cả, bớt cột
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
const NOTOAST = pg => pg.ev(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2200); };
  const FI = l => `([...document.querySelectorAll('#view label')].find(x=>x.querySelector('.fl')&&x.querySelector('.fl').textContent.trim()===${JSON.stringify(l)})||{querySelector:()=>null}).querySelector('input,select,textarea')`;
  const EX = async (k, id) => txt((await A('export', { kind: k, id, format: 'html' })).data.html);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Phát' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Phát', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const it = (name, model, unit, qty, price, cost, vat_line) => ({ name, model, unit, qty, price, cost, disc_pct: 0, vat_line });
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, doc_no: 'PO-MP-0091', vat_pct: 10, sign_date: '2026-11-20' }, items: [it('Bình chữa cháy bột ABC 4kg', 'MFZL4', 'Bình', 20, 360000, 250000), it('Đầu báo khói quang', 'SLR-24', 'Cái', 10, 650000, 400000, 8), it('Ống thép tráng kẽm DN50', 'DN50', 'm', 30, 120000, 90000, 8)] })).data.doc;
  const pi = (await A('get', { table: 'docs', id: po.id })).data.items;
  const DL = (extra) => A('save', { table: 'deliveries', rec: Object.assign({ project_id: pj.id, date: '2026-11-22', att_mode: 'RIENG', status: 'NHAP', place: 'KCN Tân Bình' }, extra || {}), items: pi.slice(0, 2).map(x => ({ doc_id: po.id, doc_item_id: x.id, name: x.name, model: x.model, unit: x.unit, qty: 2 })) });

  console.log('— 1. Phiếu giao cũ (chưa có 2 cột mới): in như cũ, thời gian dự kiến để chỗ chấm');
  const d0 = (await DL()).data.delivery;
  T('lưu không gửi cột mới → eta_text trống, print_date trống', d0.eta_text === '' && d0.print_date === '', [d0.eta_text, d0.print_date]);
  T('hàm in nhận dòng thiếu cột (dữ liệu bản cũ): ngày theo ngày giao, dự kiến chỗ chấm', await E(`dlDateLong_({date:'2026-11-22'})==='ngày 22 tháng 11 năm 2026' && /^…+$/.test(dlEta_({date:'2026-11-22'}))`));
  let t = await EX('tbgh', d0.id);
  T('TBGH: "Số: …, ngày 22 tháng 11 năm 2026" giữ như cũ', /Số: GH\d{4}-\d+, ngày 22 tháng 11 năm 2026/.test(t), (t.match(/Số:.{0,60}/) || [])[0]);
  T('TBGH: "Thời gian giao dự kiến: ……" (không tự lấy ngày giao)', /Thời gian giao dự kiến: …+ /.test(t) && !/Thời gian giao: 22\/11\/2026/.test(t), (t.match(/Thời gian giao.{0,40}/) || [])[0]);
  t = await EX('bbgh', d0.id);
  T('BBGH: "Hôm nay, ngày 22 tháng 11 năm 2026" giữ như cũ', /Hôm nay, ngày 22 tháng 11 năm 2026, chúng tôi gồm/.test(t), (t.match(/Hôm nay.{0,60}/) || [])[0]);

  console.log('— 2. Ghi tay thời gian dự kiến + để trống ngày');
  const d1 = (await DL({ eta_text: '  1–2 ngày kể từ ngày giao hàng (chuyển phát nhanh) ', print_date: 'TRONG' })).data.delivery;
  T('lưu: eta_text cắt khoảng trắng, print_date TRONG, ngày giao vẫn giữ 2026-11-22', d1.eta_text === '1–2 ngày kể từ ngày giao hàng (chuyển phát nhanh)' && d1.print_date === 'TRONG' && String(d1.date).slice(0, 10) === '2026-11-22', d1);
  t = await EX('tbgh', d1.id);
  T('TBGH: in đúng chữ ghi tay', /Thời gian giao dự kiến: 1–2 ngày kể từ ngày giao hàng \(chuyển phát nhanh\)/.test(t), (t.match(/Thời gian giao.{0,80}/) || [])[0]);
  T('TBGH: ngày để trống "ngày …… tháng …… năm ……"', /Số: GH\d{4}-\d+, ngày …… tháng …… năm ……/.test(t), (t.match(/Số:.{0,60}/) || [])[0]);
  for (const k of ['bbgh', 'bbct']) {
    t = await EX(k, d1.id);
    T(k.toUpperCase() + ': "Hôm nay, ngày …… tháng …… năm ……, chúng tôi gồm"', /Hôm nay, ngày …… tháng …… năm ……, chúng tôi gồm/.test(t) && !/22 tháng 11/.test(t), (t.match(/Hôm nay.{0,60}/) || [])[0]);
  }
  const d2 = (await A('save', { table: 'deliveries', rec: Object.assign({}, d1, { print_date: 'XYZ', eta_text: 'x'.repeat(300) }), items: (await A('get', { table: 'deliveries', id: d1.id })).data.items })).data.delivery;
  T('giá trị lạ → về "Theo ngày giao"; chữ dài cắt 200 ký tự', d2.print_date === '' && d2.eta_text.length === 200, [d2.print_date, d2.eta_text.length]);
  const r2 = (await A('save', { table: 'deliveries', rec: Object.assign({}, d2, { print_date: 'TRONG', eta_text: 'Trong ngày giao hàng' }), items: (await A('get', { table: 'deliveries', id: d1.id })).data.items })).data.delivery;
  const r3 = (await A('save', { table: 'deliveries', rec: Object.assign({}, r2), items: (await A('get', { table: 'deliveries', id: d1.id })).data.items })).data.delivery;
  const nDl = (await A('list', { table: 'deliveries', project_id: pj.id })).data.length;
  T('lưu lại 2 lần cùng nội dung: không nhân đôi phiếu, giữ giá trị', nDl === 2 && r3.print_date === 'TRONG' && r3.eta_text === 'Trong ngày giao hàng', [nDl, r3.print_date, r3.eta_text]);

  console.log('— 3. Tin Zalo giao hàng');
  const z1 = await E(`deliveryMsgText(${JSON.stringify({ project_id: pj.id, code: 'GH1', date: '2026-11-22', eta_text: '1–2 ngày kể từ ngày giao hàng (CPN)' })}, [{name:'Bình',qty:2,unit:'Bình'}])`);
  const z0 = await E(`deliveryMsgText(${JSON.stringify({ project_id: pj.id, code: 'GH1', date: '2026-11-22' })}, [{name:'Bình',qty:2,unit:'Bình'}])`);
  T('có ghi tay → "Thời gian giao dự kiến: 1–2 ngày…"', /Thời gian giao dự kiến: 1–2 ngày kể từ ngày giao hàng \(CPN\)/.test(z1), z1);
  T('để trống → chỗ chấm, không lấy ngày giao 22/11/2026', /Thời gian giao dự kiến: …+/.test(z0) && !/22\/11\/2026/.test(z0), z0);

  console.log('— 4. Màn phiếu giao');
  await E('reloadLookups()'); await sleep(500);
  await go('#/delivery/' + d0.id, 2800); await SUA();
  const f0 = await E(`({eta:!!${FI('Thời gian giao dự kiến')},pd:(${FI('Ngày trên TBGH / biên bản')}||{}).value,det:(()=>{const d=[...document.querySelectorAll('#view details.fmore')].find(x=>/Thông tin in biên bản/.test(x.querySelector('summary').textContent));return d?{open:d.open,s:d.querySelector('summary').textContent,has:/Căn cứ theo/.test(d.textContent)&&/Bên A giữ/.test(d.textContent)}:null})()})`);
  T('có ô "Thời gian giao dự kiến" và "Ngày trên TBGH / biên bản" (mặc định Theo ngày giao)', f0.eta && f0.pd === '', f0);
  T('mục "Thông tin in biên bản (6 mục…)" đóng sẵn, chứa Căn cứ + số bản + ngày in (bản 72)', f0.det && !f0.det.open && f0.det.has && /\(6 mục/.test(f0.det.s), f0.det);
  await E(`document.querySelector('#btnEtaDate').click()`); await sleep(200);
  T('nút "Lấy ngày giao" → "Ngày 22/11/2026"', await E(`${FI('Thời gian giao dự kiến')}.value`) === 'Ngày 22/11/2026');
  await E(`(()=>{const i=${FI('Thời gian giao dự kiến')};i.value='';i.focus();i.dispatchEvent(new Event('input'))})()`); await sleep(300);
  const sug = await E(`[...document.querySelectorAll('.cb-list [role=option], .cb-list div')].map(x=>x.textContent).filter(Boolean)`);
  T('gợi ý có "1–2 ngày kể từ ngày giao hàng (chuyển phát nhanh)"', sug.some(x => /1–2 ngày kể từ ngày giao hàng/.test(x)), sug);
  await E(`(()=>{const i=${FI('Thời gian giao dự kiến')};i.value='1–2 ngày kể từ ngày giao hàng (chuyển phát nhanh)';i.dispatchEvent(new Event('input'));const s=${FI('Ngày trên TBGH / biên bản')};s.value='TRONG';s.dispatchEvent(new Event('change'));document.activeElement.blur();document.querySelectorAll('.cb-list').forEach(x=>x.style.display='none')})()`); await sleep(200);
  await NOTOAST(pg); await E(`window.scrollTo(0,0)`); await pg.shot(SHOT + '/ui68_1_phieu_giao.png');
  T('chỉ còn 1 nút "In / Xuất" thay cho TBGH / BBGH / BBCT', await E(`!!document.querySelector('#btnDlPrint') && !document.querySelector('#btnTBGH') && !document.querySelector('#btnBBGH')`));
  await E(`document.querySelector('#btnDlPrint').click()`); await sleep(300);
  const mi = await E(`({h:[...document.querySelectorAll('.pop .phead')].map(x=>x.textContent),b:[...document.querySelectorAll('.pop button')].map(x=>x.id+':'+x.textContent)})`);
  T('menu: 3 nhóm, mỗi nhóm Word + PDF', mi.h.length === 3 && /Thông báo giao hàng/.test(mi.h[0]) && /Biên bản giao hàng/.test(mi.h[1]) && /chứng từ/.test(mi.h[2]) && mi.b.filter(x => !/^miPrintModel/.test(x)).join() === 'miTBGHdoc:Word,miTBGHpdf:PDF,miBBGHdoc:Word,miBBGHpdf:PDF,miBBCTdoc:Word,miBBCTpdf:PDF', mi);
  await pg.shot(SHOT + '/ui68_2_menu_in.png');
  await E(`document.body.click()`); await sleep(200);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent==='Lưu').click()`); await sleep(2500);
  const g0 = (await A('get', { table: 'deliveries', id: d0.id })).data.delivery || (await A('get', { table: 'deliveries', id: d0.id })).data;
  T('lưu từ màn hình: ghi eta_text và print_date', g0.eta_text === '1–2 ngày kể từ ngày giao hàng (chuyển phát nhanh)' && g0.print_date === 'TRONG', [g0.eta_text, g0.print_date]);
  await go('#/delivery/' + d0.id, 2800); await SUA();
  await E(`document.querySelector('#btnDlPrint').click()`); await sleep(300);
  await E(`document.querySelector('#miTBGHpdf').click()`); await sleep(2000);
  const fr = await E(`(()=>{const f=document.querySelector('.ov iframe');return f?f.contentDocument.body.textContent.replace(/\\s+/g,' '):''})()`);
  T('xem trước TBGH: ngày để trống + thời gian dự kiến ghi tay', /ngày …… tháng …… năm ……/.test(fr) && /Thời gian giao dự kiến: 1–2 ngày kể từ ngày giao hàng/.test(fr), fr.slice(0, 400));
  await NOTOAST(pg); await pg.shot(SHOT + '/ui68_3_tbgh.png');
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove())`);
  await E(`document.querySelector('#btnDlMsg').click()`); await sleep(500);
  T('Tin Zalo từ màn hình lấy ô dự kiến', /Thời gian giao dự kiến: 1–2 ngày kể từ ngày giao hàng \(chuyển phát nhanh\)/.test(await E(`document.querySelector('#msgText').value`)));
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove())`);

  console.log('— 5. Đơn mua: VAT từng dòng');
  const ncc = (await A('supplierSave', { rec: { name: 'Công ty TNHH Thiết bị PCCC Thành Công' } })).data;
  const PL = (L, qty, price, vat_line) => ({ project_id: pj.id, doc_id: po.id, doc_item_id: L.id, name: L.name, model: L.model, unit: L.unit, qty, price, vat_line });
  // đơn bản cũ: dòng trống VAT (theo VAT chung 10%)
  const puOld = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-11-21', vat_pct: 10, status: 'DA_DAT' }, items: [PL(pi[0], 20, 250000, ''), PL(pi[1], 10, 420000, '')] })).data.purchase;
  const vOld = (await A('purchaseList', {})).data.find(x => x.id === puOld.id).value_vat;
  T('đơn cũ dòng VAT trống: tổng có VAT 5.000.000 + 4.200.000 + 10% = 10.120.000', vOld === 10120000, vOld);
  await go('#/purchase/' + puOld.id, 2500); await SUA();
  const th = await E(`[...document.querySelector('#view table.t').querySelectorAll('thead th')].map(x=>x.textContent).join('|')`);
  T('bảng 12 cột: Giá mua thực | VAT % | Thành tiền liền nhau, bỏ cột Dự kiến / Chênh lệch', th === '#|Dự án / văn bản|Hàng hóa|Mã hàng|ĐVT|SL đặt|Giá mua thực|VAT %|Thành tiền|Đã về|Ghi chú|', th);
  const vs = await E(`[...document.querySelectorAll('#view select.puvat')].map(s=>[s.value,s.options[s.selectedIndex].textContent,[...s.options].map(o=>o.value).join()])`);
  T('dòng cũ VAT trống hiện đúng VAT chung cũ 10% (bản 83), có chọn 0/5/8/10', vs.length === 2 && vs.every(x => x[0] === '10' && x[1] === '10%' && x[2] === '0,5,8,10'), vs);
  T('bản 83: ẩn ô "VAT mặc định %", bỏ nút "Áp cho tất cả dòng"', await E(`(()=>{const i=${FI('VAT mặc định %')};return (!i||i.offsetParent===null) && !document.querySelector('#btnPuVatAll')})()`));
  T('giá mua khác dự kiến → "+20.000 so dự kiến" ngay dưới ô giá', /\+20\.000 so dự kiến/.test(await E(`document.querySelectorAll('#view .pudif')[1].textContent`)), await E(`[...document.querySelectorAll('#view .pudif')].map(x=>x.textContent)`));
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent==='Lưu').click()`); await sleep(2500);
  const vOld2 = (await A('purchaseList', {})).data.find(x => x.id === puOld.id), gOld = (await A('purchaseGet', { id: puOld.id })).data.items;
  T('mở + lưu lại đơn cũ: VAT dòng điền 10 (bằng VAT chung cũ), tổng không đổi 10.120.000', vOld2.value_vat === 10120000 && gOld.every(x => +x.vat_line === 10), [vOld2.value_vat, gOld.map(x => x.vat_line)]);
  await go('#/purchase/' + puOld.id, 2500); await SUA();
  await E(`(()=>{const s=document.querySelectorAll('#view select.puvat')[1];s.value='8';s.dispatchEvent(new Event('change'))})()`); await sleep(300);
  const ft = await E(`document.querySelector('#view table.t tfoot').textContent`);
  T('đổi dòng 2 sang 8% → chân bảng tách VAT 10%: 500.000 · VAT 8%: 336.000', /VAT 10%: 500\.000/.test(ft) && /VAT 8%: 336\.000/.test(ft) && /10\.036\.000/.test(ft), ft);
  await NOTOAST(pg); await pg.shot(SHOT + '/ui68_4_don_mua.png');
  await E(`(()=>{const s=document.querySelectorAll('#view select.puvat')[0];s.value='8';s.dispatchEvent(new Event('change'))})()`); await sleep(300);
  const va = await E(`[...document.querySelectorAll('#view select.puvat')].map(s=>s.value)`);
  T('chọn 8% từng dòng → mọi dòng 8%', va.join() === '8,8', va);
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent==='Lưu').click()`); await sleep(2500);
  const g2 = (await A('purchaseGet', { id: puOld.id })).data, v2 = (await A('purchaseList', {})).data.find(x => x.id === puOld.id).value_vat;
  T('lưu: dòng VAT 8, tổng 9.936.000', g2.items.every(x => +x.vat_line === 8) && v2 === 9936000, [g2.items.map(x => x.vat_line), g2.purchase.vat_pct, v2]);

  const puMix = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-11-21', vat_pct: 10, status: 'NHAP' }, items: [PL(pi[0], 2, 250000, 10), PL(pi[2], 30, 90000, 7)] })).data.purchase;
  await go('#/purchase/' + puMix.id, 2500); await SUA();
  const vm = await E(`[...document.querySelectorAll('#view select.puvat')].map(s=>[s.value,[...s.options].map(o=>o.value).join()])`);
  T('VAT lạ 7% (dữ liệu cũ) vẫn hiện đúng trong ô chọn', vm[1][0] === '7' && /,7$/.test(vm[1][1]) && vm[0][0] === '10' && !/^,/.test(vm[0][1]), vm);
  await E(`document.querySelector('#btnPuMsg').click()`); await sleep(500);
  const mm = await E(`document.querySelector('#msgText').value`);
  T('Tin NCC nhiều mức VAT → ghi "(VAT x%)" từng dòng', /\(VAT 10%\)/.test(mm) && /\(VAT 7%\)/.test(mm), mm);
  await E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove())`);

  console.log('— 6. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/delivery/' + d0.id, 2800); await SUA();
  T('phiếu giao: không tràn ngang', await E(`document.documentElement.scrollWidth<=392`), await E(`document.documentElement.scrollWidth`));
  await NOTOAST(pg); await pg.shot(SHOT + '/ui68_5_dien_thoai.png');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });

  const errs = (pg.logs || []).filter(x => !/ERR_TUNNEL|favicon|fonts\.g/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
