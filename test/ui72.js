// Bản 72 — sắp xếp lại form chứng từ: nhóm ô, ô rộng theo nội dung, "* bắt buộc", ghi chú tự giãn, trạng thái là hàng nút,
// mục gập (Chứng từ kèm theo, Thông tin in biên bản), Tệp đính kèm cuối trang (HĐ / PO / phiếu giao / BG / đơn mua). Không đổi dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
let PGL = null;
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  PGL = pg;
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  await pg.ev(`(()=>{const v=viewLock;viewLock=function(o){const c=v(o);if(c&&c.locked)c.unlock();return c};return 1})()`);      // bản 104: bài này kiểm chức năng sửa → chứng từ đã lưu mở sẵn chế độ sửa (như bấm Sửa)
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, hgt, mobile) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: hgt, deviceScaleFactor: 1, mobile: !!mobile });
  await size(1440, 900);
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2600); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  const full = async (file, w) => {      // chụp cả trang: kéo cao khung bằng nội dung
    await NOTOAST(); const hgt = await E(`Math.max(900,document.querySelector('#view').scrollHeight+120)`);
    await size(w || 1440, Math.min(hgt, 4000), (w || 1440) < 500); await sleep(500);
    const r = await pg.send('Page.captureScreenshot', { format: 'png' }); require('fs').writeFileSync(SHOT + '/' + file, Buffer.from(r.result.data, 'base64'));
    await size(1440, 900); await sleep(200);
  };
  const FI = l => `([...document.querySelectorAll('#view label, #view .flab')].find(x=>x.querySelector('.fl')&&x.querySelector('.fl').textContent.trim()===${JSON.stringify(l)})||{querySelector:()=>null}).querySelector('input,select,textarea')`;
  // bản 87: PO / HĐ chia tab — thứ tự khối tính theo thứ tự tab (khối trong tab đang ẩn vẫn tính, trừ khối tự ẩn vì không có nội dung)
  const order = () => E(`[...document.querySelectorAll('#view > .card, #view > details.card, #view .dpane > .card, #view .dpane > details.card')].filter(x=>x.offsetParent||x.tagName==='DETAILS'||(x.closest('.dpane')&&x.style.display!=='none'&&!x.classList.contains('dp-empty'))).map(x=>x.id||(x.querySelector('h3')||{}).textContent||'?')`);
  const B = await build(A, n => E(`addD(today(),${n})`));
  await E('reloadLookups()'); await sleep(500);

  console.log('— 1. PO: khối Thông tin có nhóm, độ rộng theo nội dung, chú thích bắt buộc');
  await go('#/doc/' + B.po1.id, 3200);
  const h1 = await E(`(()=>{const c=document.querySelector('#docHead');
    const lb=t=>[...c.querySelectorAll('label')].find(x=>x.querySelector('.fl').textContent.trim()===t);
    return {t:c.querySelector('h3').textContent, req:!!c.querySelector('.freq'), grp:[...c.querySelectorAll('.fgrp')].map(x=>x.textContent),
      wPj:lb('Dự án').offsetWidth, vatHid:![...c.querySelectorAll('label')].some(x=>x.offsetParent&&/^VAT/.test(x.querySelector('.fl')?x.querySelector('.fl').textContent.trim():'')), wNo:lb('Số PO').offsetWidth, fg12:c.querySelector('.fg').classList.contains('fg12')}})()`);
  T('tiêu đề "Thông tin PO" + chú thích "* bắt buộc"', /Thông tin PO/.test(h1.t) && /\* bắt buộc/.test(h1.t) && h1.req, h1);
  T('nhóm "Bên mua", "Số và ngày"', h1.grp.join('|') === 'Bên mua|Số và ngày', h1.grp);
  T('ô VAT chung đã ẩn (bản 83: VAT từng dòng), ô Số PO hẹp hơn ô Dự án', h1.fg12 && h1.vatHid && h1.wNo < h1.wPj, h1);
  const ta = await E(`(()=>{const t=${FI('Ghi chú')};return {cls:t.className,h:t.offsetHeight}})()`);
  T('Ghi chú là ô 1 dòng (cao < 46px)', /grow/.test(ta.cls) && ta.h < 46, ta);
  await E(`(()=>{const t=${FI('Ghi chú')};t.value='dòng 1\\ndòng 2\\ndòng 3\\ndòng 4\\ndòng 5';t.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  T('gõ 5 dòng → ô tự giãn (> 80px)', await E(`${FI('Ghi chú')}.offsetHeight`) > 80);
  await E(`(()=>{const t=${FI('Ghi chú')};t.value='';t.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(1500);
  let o = await order();
  T('thứ tự (bản 207): tab Thông tin chung có Thông tin → … → Chứng từ → Tệp đính kèm ở cuối; tab Dòng hàng', o[0] === 'docHead' && o.indexOf('docChung') > 0 && o.indexOf('docFiles') === o.indexOf('docChung') + 1 && o[o.length - 1] === 'docLines', o);
  T('kho / chi phí nằm trên Tệp đính kèm', o.indexOf('docCosts') < 0 || o.indexOf('docCosts') < o.indexOf('docFiles'), o);
  const af = await E(`(()=>{const d=document.querySelector('#attFold');return {s:d.querySelector('h4').textContent}})()`);
  T('bản 159: Chứng từ giao hàng (khối Chứng từ), tóm tắt "chưa khai báo"', /Chứng từ giao hàng/.test(af.s) && /chưa khai báo/.test(af.s), af);
  await E(`(()=>{const d=document.querySelector('#attFold');[...d.querySelectorAll('button')].find(b=>/Thêm dòng/.test(b.textContent)).click();})()`); await sleep(200);
  await E(`(()=>{const i=document.querySelector('#attFold tbody input');i.value='Biên bản giao hàng';i.dispatchEvent(new Event('input',{bubbles:true}))})()`); await sleep(200);
  T('thêm 1 chứng từ → tóm tắt "1 chứng từ…"', /1 chứng từ/.test(await E(`document.querySelector('#attFold h4').textContent`)));
  T('Tệp đính kèm không còn biểu tượng 📎, nút "Tải lên" không tô đỏ', await E(`(()=>{const c=document.querySelector('#docFiles');const b=[...c.querySelectorAll('button')].find(x=>x.textContent==='Tải lên');return !/📎/.test(c.querySelector('h3').textContent)&&b&&!b.classList.contains('pri')})()`));
  await E(`document.querySelector('#acts button.pri').click()`); await sleep(2500);
  let dd = (await A('get', { table: 'docs', id: B.po1.id })).data;
  T('Lưu → attached ghi đúng như cũ (cấu trúc dữ liệu không đổi)', dd.doc.attached.length === 1 && dd.doc.attached[0].name === 'Biên bản giao hàng' && dd.items.length === 2, [dd.doc.attached, await E(`[...document.querySelectorAll('.toast,.ov')].map(x=>x.textContent).join(' | ')+' / '+location.hash+' / '+document.querySelector('#acts button.pri').textContent`)]);
  await go('#/doc/' + B.po1.id, 3200);
  T('mở lại: tóm tắt "1 chứng từ"', /1 chứng từ/.test(await E(`document.querySelector('#attFold h4').textContent`)));
  await full('s72_1_po.png');

  console.log('— 2. HĐ: thêm nhóm Thanh toán; dòng hàng lên trên nội dung HĐ');
  await go('#/doc/' + B.hd.id, 3500);
  const g2 = await E(`[...document.querySelectorAll('#docHead .fgrp')].map(x=>x.textContent)`);
  T('HĐ: nhóm "Bên mua", "Số và ngày", "Thanh toán"', g2.join('|') === 'Bên mua|Số và ngày|Thanh toán', [g2, await E(`document.querySelector('#docHead h3').textContent+' / '+location.hash+' / '+[...document.querySelectorAll('#docHead .fl')].map(x=>x.textContent).join(',')`)]);
  o = await order();
  T('HĐ: tab Thông tin chung kết thúc bằng Tệp đính kèm, rồi tab Dòng hàng', o.filter(x => ['hdText', 'payCond', 'payWay', 'docChung'].indexOf(x) < 0).join() === 'docHead,docFiles,docLines', o);
  await full('s72_2_hd.png');

  console.log('— 3. Phiếu giao: nhóm, trạng thái 3 nút, chọn văn bản trong khối Hàng giao, mục in gập');
  const dl = (await A('list', { table: 'deliveries', project_id: B.pj.id })).data.find(x => x.status === 'DA_GIAO');
  await go('#/delivery/' + dl.id, 3200);
  const g3 = await E(`(()=>{const c=document.querySelector('#dlHead');return {grp:[...c.querySelectorAll('.fgrp')].map(x=>x.textContent),seg:[...c.querySelectorAll('.seg[aria-label^="Trạng thái"] button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')),
    sel:${FI('Trạng thái')}&&${FI('Trạng thái')}.value, role:c.querySelector('.seg[aria-label^="Trạng thái"]').getAttribute('role')}})()`);
  T('nhóm "Đợt giao", "Người và nơi giao"', g3.grp.join('|') === 'Đợt giao|Người và nơi giao', g3);
  T('Trạng thái: 3 nút, "Đã giao" đang chọn (dữ liệu cũ đọc đúng)', g3.seg.join('|') === 'Nháp|Đã giao*|Hủy' && g3.sel === 'DA_GIAO' && g3.role === 'radiogroup', g3);
  const row = await E(`(()=>{const i=${FI('Thời gian giao dự kiến')},b=document.querySelector('#btnEtaDate');const a=i.getBoundingClientRect(),c=b.getBoundingClientRect();return Math.abs(a.top-c.top)<6&&c.left>a.left})()`);
  T('nút "Lấy ngày giao" nằm cùng hàng với ô (không lơ lửng bên dưới)', row);
  o = await order();
  T('thứ tự: Thông tin → Hàng giao (có số bản, chứng từ kèm theo ngay dưới bảng, bản 213) → Thông tin in biên bản → Tệp đính kèm cuối', o[0] === 'dlHead' && o[1] === 'dlLines' && o[2] === 'dlPrint' && !o.includes('attCard') && await E(`!!document.querySelector('#dlLines #attCard')`) && /Tệp đính kèm/.test(o[o.length - 1]), o);
  T('ô "Giao theo HĐ / PO" đứng đầu phiếu giao (bản 209)', await E(`(()=>{const c=document.querySelector('#dlHead');const p=c.querySelector('.pickbar');return !!p&&/Giao theo/.test(p.textContent)&&!!(p.compareDocumentPosition(c.querySelector('.fgrp'))&4)})()`));
  T('tiêu đề Hàng giao đếm dòng', /\d+ dòng, tổng SL/.test(await E(`document.querySelector('#dlLines h3').textContent`)));
  T('mục in biên bản gập sẵn, có ngày in TBGH', await E(`(()=>{const d=document.querySelector('#dlPrint details.fmore');return !d.open&&/Ngày trên TBGH/.test(d.textContent)})()`));
  await E(`[...document.querySelectorAll('#dlHead .seg[aria-label^="Trạng thái"] button')].find(b=>b.textContent==='Nháp').click()`); await sleep(150);
  T('bấm "Nháp" → ô chọn gốc = NHAP, nút sáng đúng', await E(`${FI('Trạng thái')}.value==='NHAP'&&document.querySelector('#dlHead .seg[aria-label^="Trạng thái"] button.on').textContent==='Nháp'`));
  await E(`(()=>{const b=document.querySelector('#dlHead .seg[aria-label^="Trạng thái"] button.on');b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))})()`); await sleep(150);
  T('phím mũi tên phải → "Đã giao"', await E(`${FI('Trạng thái')}.value==='DA_GIAO'&&document.activeElement.textContent==='Đã giao'`));
  await E(`[...document.querySelectorAll('#dlHead .seg[aria-label^="Trạng thái"] button')].find(b=>b.textContent==='Hủy').click()`); await sleep(150);
  await E(`document.querySelector('#acts button.pri').click()`); await sleep(1800);
  T('Lưu → trạng thái HUY ghi đúng cột status', (await A('get', { table: 'deliveries', id: dl.id })).data.delivery.status === 'HUY');
  await A('save', { table: 'deliveries', rec: Object.assign({}, (await A('get', { table: 'deliveries', id: dl.id })).data.delivery, { status: 'DA_GIAO' }), items: (await A('get', { table: 'deliveries', id: dl.id })).data.items, force: true });
  await go('#/delivery/' + dl.id, 3200);
  T('nháp khôi phục / gán lại giá trị (setVal) → nút sáng theo', await E(`(()=>{setVal(${FI('Trạng thái')},'HUY');return document.querySelector('#dlHead .seg[aria-label^="Trạng thái"] button.on').textContent==='Hủy'})()`));
  await E(`setVal(${FI('Trạng thái')},'DA_GIAO');S.draftCtl&&S.draftCtl.clear()`);
  await full('s72_3_phieu_giao.png');
  await go('#/delivery/new?project=' + B.pj.id + '&doc=' + B.po3.id, 3500);
  T('phiếu mới từ "Tạo phiếu giao": hàng điền sẵn, trạng thái Nháp sáng', await E(`document.querySelectorAll('#dlLines table.le tbody tr').length>0&&document.querySelector('#dlHead .seg[aria-label^="Trạng thái"] button.on').textContent==='Nháp'`));
  await E(`S.draftCtl&&S.draftCtl.clear()`);

  console.log('— 4. Báo giá, đơn mua: cùng kiểu');
  const qt = (await A('save', { table: 'quotes', rec: { project_id: B.pj.id, date: await E('today()'), vat_pct: 10, status: 'Đã gửi' }, items: [{ name: 'Bình chữa cháy bột ABC 4kg', unit: 'Bình', qty: 4, price: 453000 }] })).data;
  await go('#/quote/' + (qt.quote || qt).id, 3200);
  const g4 = await E(`(()=>{const c=document.querySelector('#qtHead');return {t:c.querySelector('h3').textContent,seg:c.querySelector('.seg')?[...c.querySelectorAll('.seg button')].map(b=>b.textContent+(b.classList.contains('on')?'*':'')):[...(([...c.querySelectorAll('label')].find(l=>/Trạng thái/.test(l.textContent))||{querySelector:()=>null}).querySelector('select')||{options:[]}).options].map(o=>o.textContent+(o.selected?'*':'')),grp:[...c.querySelectorAll('.fgrp')].map(x=>x.textContent)}})()`);
  T('BG: "Thông tin báo giá * bắt buộc", trạng thái ô chọn 3 mục (bản 86, Đã gửi chọn)', /Thông tin báo giá/.test(g4.t) && /bắt buộc/.test(g4.t) && g4.seg.join('|') === 'Nháp|Đã gửi*|Không chốt', g4);
  o = await order();
  T('BG: Tệp đính kèm cuối', /Tệp đính kèm/.test(o[o.length - 1]), o);
  await full('s72_4_bao_gia.png');
  await go('#/purchase/new', 3000);
  const g5 = await E(`(()=>{const c=document.querySelector('#puHead');return {t:c.querySelector('h3').textContent,seg:[...c.querySelectorAll('.seg button')].map(b=>b.textContent+(b.classList.contains('on')?'*':''))}})()`);
  T('Đơn mua: "Thông tin đơn mua", trạng thái 3 nút (Đã đặt sáng)', /Thông tin đơn mua/.test(g5.t) && g5.seg.join('|') === 'Nháp (chưa đặt)|Đã đặt*|Hủy', g5);
  await E(`S.draftCtl&&S.draftCtl.clear()`);

  console.log('— 5. Điện thoại 390px: ô xếp 1 cột, không tràn ngang');
  await size(390, 844, true); await go('#/doc/' + B.po1.id, 3200);
  const m = await E(`(()=>{const c=document.querySelector('#docHead');const a=[...c.querySelectorAll('label')].filter(x=>x.offsetParent);const pj=a.find(x=>/Dự án/.test(x.textContent)),vat=a.find(x=>x.querySelector('.fl')&&x.querySelector('.fl').textContent==='VAT');return {pj:pj.offsetWidth,card:c.clientWidth,vat:vat?vat.offsetWidth:0,sw:document.querySelector('#view').scrollWidth,vw:document.querySelector('#view').clientWidth}})()`);
  T('Dự án rộng hết thẻ, không còn ô VAT chung, không tràn ngang', m.pj > m.card * 0.85 && m.vat === 0 && m.sw <= m.vw + 1, m);
  await full('s72_5_dien_thoai_po.png', 390);
  await go('#/delivery/' + dl.id, 3200);
  T('phiếu giao trên điện thoại không tràn ngang', await E(`document.querySelector('#view').scrollWidth<=document.querySelector('#view').clientWidth+1`));
  await full('s72_6_dien_thoai_giao.png', 390);
  await size(1440, 900);

  console.log('Lỗi console:', JSON.stringify(pg.logs.filter(x => !/favicon|config\.js|jsdelivr|ERR_TUNNEL|net::/.test(x))));
  console.log(ok + ' đạt, ' + bad + ' lỗi');
  pg.close(); c.proc.kill(); process.exit(0);
})().catch(e => { console.log("CRASH", e.message, JSON.stringify(PGL && PGL.logs)); process.exit(1); });
