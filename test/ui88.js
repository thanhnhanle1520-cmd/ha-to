// Bản 88: tab Giao hàng & hồ sơ (mỗi đợt giao: TBGH / BBGH / BBGNCT cùng số GH, xuất xưởng, bảo hành; thiếu thì nhắc vàng, không bắt buộc)
// và tab Thu tiền (theo đợt điều khoản thanh toán: phải thu, đã thu, còn lại) trong HĐ / PO. Số liệu tính ở Code.gs docHub_. Không đổi cấu trúc dữ liệu.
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
    await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const tab = k => E(`(()=>{const b=document.querySelector('#docTabs .dtab[data-k="${k}"]');return b?{st:['ok','need','off'].find(c=>b.classList.contains(c))||'',n:b.querySelector('.dt-n').textContent,tip:b.title||''}:null})()`);
  const click = k => E(`document.querySelector('#docTabs .dtab[data-k="${k}"]').click()`);
  const modalBtn = t => E(`(()=>{const b=[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()===${JSON.stringify(t)});if(b)b.click();return !!b})()`);
  const closeModals = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`);

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Thử Thu Tiền 88' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy thử 88', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 88/2026', terms: [{ name: 'Tạm ứng', pct: 30, days: 7 }, { name: 'Thanh toán sau giao hàng', pct: 70, days: 30 }] },
    items: [{ name: 'Bình chữa cháy ABC 4kg', unit: 'Bình', qty: 10, price: 333333, vat_line: 10 }, { name: 'Tủ chữa cháy', unit: 'Cái', qty: 3, price: 1500000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const binh = its.find(x => /Bình/.test(x.name)), tu = its.find(x => /Tủ/.test(x.name));
  const sd1 = await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-04', status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: binh.id, name: binh.name, unit: binh.unit, qty: 10 }] });
  const dl1 = sd1.data.delivery;
  const dl2 = (await A('save', { table: 'deliveries', force: true, rec: { att_mode: 'RIENG', project_id: pj.id, date: '2026-12-08', status: 'NHAP' }, items: [{ doc_id: hd.id, doc_item_id: tu.id, name: tu.name, unit: tu.unit, qty: 3 }] })).data.delivery;

  console.log('— 1. Code.gs docHub_: đợt giao và thu tiền');
  let H = (await A('docHub', { id: hd.id })).data;
  const total = Math.round(10 * 333333 * 1.1 + 3 * 1500000 * 1.08);
  T('giá trị gồm VAT = tổng các dòng theo VAT từng dòng', Math.abs(H.total - total) <= 1, [H.total, total]);
  T('2 đợt giao theo ngày, % giao theo giá trị trước VAT (3.333.330 / 7.833.330), còn 1 dòng', H.deliv.list.map(x => x.code).join() === [dl1.code, dl2.code].join() && Math.abs(H.deliv.pct - 3333330 / 7833330) < 1e-9 && H.deliv.left === 1, H.deliv);
  T('đợt đã giao thiếu xuất xưởng, bảo hành, hồ sơ kèm theo → nhắc; đợt nháp không nhắc', H.deliv.list[0].missing.join() === 'xuất xưởng,bảo hành,hồ sơ kèm theo' && H.deliv.list[1].missing.length === 0, H.deliv.list);
  const due1 = Math.round(H.total * 0.3);
  T('phải thu đợt 1 = 30%, đợt cuối nhận phần lẻ (tổng 2 đợt = giá trị)', H.money.terms[0].due === due1 && H.money.terms[0].due + H.money.terms[1].due === H.total, H.money.terms);
  await A('save', { table: 'advances', rec: { project_id: pj.id, doc_id: hd.id, term_index: 1, vat: 'CO', pct: 30, amount: due1, date: '2026-12-05' } });
  await A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, kind: 'PHAI_TRA', amount: 999999, date: '2026-12-05' } });
  await A('save', { table: 'payments', rec: { project_id: pj.id, doc_id: hd.id, kind: 'PHAI_THU', term_index: 0, amount: 1000000, date: '2026-12-06' } });
  H = (await A('docHub', { id: hd.id })).data;
  T('tạm ứng đợt 1 đủ → đợt 1 còn 0', H.money.terms[0].got === due1 && H.money.terms[0].left === 0, H.money.terms[0]);
  T('thanh toán "Phải trả" không tính vào đã thu; thu chưa gắn đợt ghi riêng', H.money.got === due1 + 1000000 && H.money.other === 1000000 && H.money.left === H.total - due1 - 1000000, H.money);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-02', doc_no: 'PO-88' }, items: [{ name: 'Đầu báo khói', unit: 'Cái', qty: 4, price: 250000, vat_line: 10 }] })).data.doc;
  const Hp = (await A('docHub', { id: po.id })).data;
  T('PO không có điều khoản (dữ liệu cũ) → 1 dòng "Thanh toán" 100%', Hp.money.auto && Hp.money.terms.length === 1 && Hp.money.terms[0].due === Hp.total && Hp.total === 1100000, Hp.money);
  T('văn bản không tồn tại → báo lỗi tiếng Việt', /Không tìm thấy văn bản/.test(JSON.stringify(await A('docHub', { id: 'khong-co' }))));

  console.log('— 2. Tab Giao hàng & hồ sơ');
  await go('#/doc/' + hd.id + '/giao');
  let g = await tab('giao');
  T('nhãn vàng ghi rõ thiếu hồ sơ mấy đợt (bản 190)', g.st === 'need' && /^Thiếu .+ \d đợt$/.test(g.n) && /Nên bổ sung \(không bắt buộc\)/.test(g.tip) && g.tip.includes(dl1.code), g);
  const rows = await E(`[...document.querySelectorAll('#docDeliv tbody tr:not([data-ref="invoice"])')].map(r=>({c:r.className,t:r.textContent}))`);
  T('đợt 1 có đủ 5 dòng: TBGH, BBGH, BBGNCT, xuất xưởng, bảo hành (cùng số GH cho 3 biên bản)', rows.slice(0, 5).map(r => r.t).join('|').match(new RegExp(dl1.code, 'g')).length === 3 && /Thông báo giao hàng/.test(rows[0].t) && /BBGH/.test(rows[1].t) && /BBGNCT/.test(rows[2].t) && /xuất xưởng/.test(rows[3].t) && /bảo hành/i.test(rows[4].t), rows);
  T('đợt đã giao: BBGNCT thiếu hồ sơ, xuất xưởng, bảo hành chưa có → dòng vàng', rows[2].c === 'hub-miss' && rows[3].c === 'hub-miss' && rows[4].c === 'hub-miss', rows.map(r => r.c));
  T('đợt nháp: xuất xưởng / bảo hành xám "chưa cần"', rows[8].c === 'hub-off' && rows[9].c === 'hub-off' && /chưa cần/.test(rows[8].t), rows.slice(5).map(r => r.c + ':' + r.t));
  T('mỗi mẫu có nút PDF / Word', await E(`document.querySelectorAll('#docDeliv button[aria-label^="PDF "]').length`) === 6 && await E(`!!document.querySelector('#docDeliv button[aria-label="Word BBGH ${dl1.code}"]')`));
  T('còn link mở phiếu giao đầy đủ; hàng còn lại đã nằm trong đợt nháp nên không hiện bảng nhập nhanh', await E(`!!document.getElementById('lnkDlFull')&&!document.getElementById('quickDeliv')`));
  T('bản 159: khối hồ sơ kèm theo chuyển lên Thông tin chung', await E(`document.getElementById('pane-info').contains(document.getElementById('attFold'))`));
  await NOTOAST(); await pg.shot(SHOT + '/s88_1_giao_ho_so.png');
  await E(`document.querySelector('#docDeliv button[aria-label="PDF BBGH ${dl1.code}"]').click()`); await sleep(1500);
  T('bấm PDF → mở xem trước Biên bản giao hàng của đúng đợt', await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();return !!o&&!!o.querySelector('iframe')&&o.textContent.includes(${JSON.stringify(dl1.code)})})()`));
  await closeModals();

  console.log('— 3. Tạo bảo hành, xuất xưởng từ đợt giao (điền sẵn)');
  await E(`document.querySelectorAll('#docDeliv tbody tr')[4].querySelector('button.hub-add').click()`); await sleep(2500);
  const wm = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();const sel=[...o.querySelectorAll('select')].find(s=>[...s.options].some(x=>x.value===${JSON.stringify(dl1.id)}));return {sel:sel&&sel.value,rows:[...o.querySelectorAll('#bhList tr[data-i] b')].filter(i=>i.textContent==='Bình chữa cháy ABC 4kg').length,start:[...o.querySelectorAll('input')].map(i=>i.value).filter(v=>/04\\/12\\/2026|2026-12-04/.test(v)).length}})()`);
  T('phiếu bảo hành mới: chọn sẵn đợt giao, điền hàng và ngày bắt đầu theo ngày giao', wm.sel === dl1.id && wm.rows === 1 && wm.start >= 1, wm);
  await modalBtn('Lưu bảo hành'); await sleep(2500);
  T('lưu xong → bảng tự cập nhật, dòng bảo hành có số BH', await E(`(()=>{const r=document.querySelectorAll('#docDeliv tbody tr')[4];return r.className===''&&/BH\\d/.test(r.textContent)})()`), await E(`document.querySelectorAll('#docDeliv tbody tr')[4].textContent`));
  await E(`document.querySelectorAll('#docDeliv tbody tr')[3].querySelector('button.hub-add').click()`); await sleep(3000);
  const cm = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();const s=o.querySelector('select');return {sel:s&&s.value,lot:[...o.querySelectorAll('input')].map(i=>i.value).find(v=>/^XX/.test(v))||''}})()`);
  T('chứng nhận xuất xưởng mới: lấy đúng đợt giao, số theo số GH', cm.sel === dl1.id && cm.lot === 'XX' + dl1.code.replace(/^[A-Za-z]+/, ''), cm);
  await modalBtn('Lưu xuất xưởng'); await sleep(2500);
  g = await tab('giao');
  T('còn thiếu hồ sơ kèm theo → vẫn nhắc, gợi ý chỉ còn "hồ sơ kèm theo"', g.st === 'need' && /hồ sơ kèm theo/.test(g.tip) && !/xuất xưởng/.test(g.tip), g);
  await A('save', { table: 'docs', rec: Object.assign({}, (await A('get', { table: 'docs', id: hd.id })).data.doc, { attached: [{ name: 'CO', qty: 1 }] }), items: (await A('get', { table: 'docs', id: hd.id })).data.items });
  await go('#/doc/' + hd.id + '/giao');
  g = await tab('giao');
  T('khai hồ sơ kèm theo ở HĐ → hết nhắc (còn hàng chưa giao nên chưa ✓)', g.st === '' && /còn 1 dòng|Còn 1 dòng/.test(g.tip), g);
  T('BBGNCT nhãn "theo HĐ" khi đợt giao không khai riêng (bản 162: nhãn + Sửa riêng đợt)', await E(`document.querySelectorAll('#docDeliv tbody tr')[2].textContent.includes('theo HĐ')&&!!document.querySelectorAll('#docDeliv tbody tr')[2].querySelector('.att-src .badge')`));

  console.log('— 4. Tab Thu tiền');
  await click('money'); await sleep(300);
  const mr = await E(`[...document.querySelectorAll('#hubTerms .pt-blk[data-term]')].map(b=>({k:b.dataset.term,name:(b.querySelector('.pt-name')||{}).value||((b.querySelector('.pt-t div')||{}).textContent||''),m:(b.querySelector('.pt-m')||{}).textContent||'',t:b.textContent}))`);      // bản 147: mỗi đợt 1 khối
  T('đợt 1 tạm ứng 30% đã thu đủ "0 ✓"; đợt 2 còn lại; dòng "Đã thu chưa gắn đợt" (bản 96: bảng Điều khoản thanh toán)', /0 ✓/.test(mr[0].m) && mr[1].name === 'Thanh toán sau giao hàng' && /còn [\d.]+$/.test(mr[1].m) && mr[2].k === 'other' && /Đã thu chưa gắn đợt/.test(mr[2].t), mr);
  T('bảng "Đã ghi" có tạm ứng + thanh toán phải thu, không có phải trả; mỗi dòng có in ĐNTU / ĐNTT', await E(`document.querySelectorAll('#hubRecs tbody tr').length`) === 2 && await E(`document.querySelectorAll('#hubRecs button[aria-label^="PDF ĐNTU"]').length===1&&document.querySelectorAll('#hubRecs button[aria-label^="PDF ĐNTT"]').length===1`));
  let m = await tab('money');
  T('chưa giao đủ hàng → tab Thu tiền không nhắc, hiện "Còn …"', m.st === '' && /^Còn /.test(m.n), m);
  await NOTOAST(); await pg.shot(SHOT + '/s88_2_thu_tien.png');
  await E(`[...document.querySelectorAll('#hubTerms .pt-blk[data-term="2"] button')].find(b=>b.textContent==='+ Thu').click()`); await sleep(2500);
  const pm = await E(`(()=>{const o=[...document.querySelectorAll('#modals .ov')].pop();return {t:o.querySelector('h2,h3,.mt')?o.querySelector('h2,h3,.mt').textContent:o.textContent.slice(0,40),amt:([...o.querySelectorAll('input')].find(i=>i.closest('label')&&/Số tiền/.test(i.closest('label').textContent))||{}).value}})()`);
  T('"+ Ghi thu" đợt 2 → hộp Thanh toán, số tiền điền sẵn phần còn của đợt', /Thanh toán/.test(pm.t) && Number(String(pm.amt).replace(/\./g, '')) === H.money.terms[1].due, [pm, H.money.terms[1].due]);
  await closeModals();
  await A('save', { table: 'deliveries', force: true, rec: Object.assign({}, dl2, { status: 'DA_GIAO' }), items: [{ doc_id: hd.id, doc_item_id: tu.id, name: tu.name, unit: tu.unit, qty: 3 }] });
  await go('#/doc/' + hd.id + '/money');
  m = await tab('money');
  T('giao đủ hàng mà còn phải thu → Thu tiền vàng chấm đỏ', m.st === 'need' && /còn phải thu/.test(m.tip), m);
  g = await tab('giao');
  T('đợt 2 vừa giao xong thiếu xuất xưởng / bảo hành → Giao hàng nhắc lại', g.st === 'need' && g.tip.includes(dl2.code), g);

  console.log('— 5. PO mới chưa lưu');
  await go('#/doc/new?type=PO&project=' + pj.id);
  T('PO mới: Thu tiền xám', (await tab('money')).st === 'off');
  T('PO mới: không gọi bảng đợt giao (chưa lưu)', !(await E(`!!document.getElementById('docDeliv')`)));

  console.log('— 6. Nhập nhanh đợt giao ngay trong tab (anh chọn cách "bảng nhập nhanh theo dòng")');
  const hd2 = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-09', doc_no: 'PO-NHANH' }, items: [{ name: 'Đầu báo khói', unit: 'Cái', qty: 5, price: 250000, vat_line: 10 }, { name: 'Chuông báo cháy', unit: 'Cái', qty: 2, price: 300000, vat_line: 10 }] })).data.doc;
  await go('#/doc/' + hd2.id + '/giao');
  let q = await E(`[...document.querySelectorAll('#qdLines tbody tr')].map(r=>({t:r.cells[1].textContent,rem:r.cells[6].textContent,v:r.querySelector('input.qd-q').value}))`);
  T('bảng nhập nhanh: mỗi dòng PO một ô "SL giao đợt này", điền sẵn phần còn lại', q.length === 2 && q[0].v === '5' && q[1].v === '2' && q[0].rem === '5', q);
  T('có ngày giao, trạng thái (mặc định Nháp), nơi giao, người nhận', await E(`(()=>{const b=document.getElementById('quickDeliv');return !!b.querySelector('input[aria-label="Nơi giao"]')&&!!b.querySelector('input[aria-label="Người nhận"]')&&b.querySelector('select').value==='NHAP'})()`));
  await E(`(()=>{const i=document.querySelectorAll('#qdLines input.qd-q')[1];i.value='0';i.dispatchEvent(new Event('input',{bubbles:true}));const s=document.querySelector('#quickDeliv select');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}));const p=document.querySelector('#quickDeliv input[aria-label="Nơi giao"]');p.value='Kho công trình';p.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  T('gõ trong bảng nhập nhanh không làm HĐ / PO thành "có thay đổi chưa lưu"', !(await E(`!!(S.draftCtl&&S.draftCtl.changed&&S.draftCtl.changed())`)));
  await NOTOAST(); await pg.shot(SHOT + '/s88_4_nhap_nhanh.png');
  await E(`document.getElementById('btnQdSave').click()`); await sleep(3000);
  const dls = (await A('list', { table: 'deliveries', project_id: pj.id })).data.filter(x => x.doc_id === hd2.id);
  const gq = dls.length ? (await A('get', { table: 'deliveries', id: dls[0].id })).data : null;
  T('Lưu → tạo phiếu giao Đã giao, chỉ dòng có SL > 0, đúng nơi giao', dls.length === 1 && gq.delivery.status === 'DA_GIAO' && gq.delivery.place === 'Kho công trình' && gq.items.length === 1 && gq.items[0].qty == 5, gq);
  q = await E(`[...document.querySelectorAll('#qdLines tbody tr')].map(r=>r.cells[1].textContent+'|'+r.querySelector('input.qd-q').value)`);
  T('bảng tự cập nhật: đợt mới hiện trong danh sách, bảng nhập chỉ còn dòng chưa giao', q.length === 1 && q[0] === 'Chuông báo cháy|2' && await E(`document.getElementById('docDeliv').textContent.includes(${JSON.stringify(dls[0] ? dls[0].code : '?')})`), q);
  await E(`(()=>{const i=document.querySelector('#qdLines input.qd-q');i.value='4';i.dispatchEvent(new Event('input',{bubbles:true}));const s=document.querySelector('#quickDeliv select');s.value='DA_GIAO';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await E(`document.getElementById('btnQdSave').click()`); await sleep(2000);
  T('giao vượt còn lại → hỏi "Cảnh báo khi giao hàng" như phiếu giao', await E(`[...document.querySelectorAll('#modals .ov')].some(o=>/Cảnh báo khi giao hàng/.test(o.textContent)&&/còn lại 2/.test(o.textContent))`));
  await modalBtn('Vẫn lưu'); await sleep(2500);
  T('"Vẫn lưu" → lưu đợt 2, hết dòng cần giao nên ẩn bảng nhập', !(await E(`!!document.getElementById('quickDeliv')`)) && (await A('list', { table: 'deliveries', project_id: pj.id })).data.filter(x => x.doc_id === hd2.id).length === 2);
  await go('#/doc/' + hd2.id + '/giao');
  T('không còn dòng → chỉ còn danh sách đợt', !(await E(`!!document.getElementById('quickDeliv')`)));

  console.log('— 7. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/giao', 3200);
  T('điện thoại: bảng đợt giao cuộn trong khung, trang không tràn ngang', await E(`document.documentElement.scrollWidth`) <= 392);
  await NOTOAST(); await pg.shot(SHOT + '/s88_3_dien_thoai.png');

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
