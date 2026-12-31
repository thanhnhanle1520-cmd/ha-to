// Bản 147: điều khoản thanh toán kiểu biểu mẫu — khối theo loại đợt, lớp con bấm mở (BLTU, khấu trừ, BLTT, hồ sơ TT…), mẫu = ô chọn nhanh,
// "+ Thêm đợt" là danh sách, Giữ lại / Quyết toán tự đổi "đến 100% ↔ 95%", chế độ xem cùng bố cục (lỗi "lúc thấy lúc không"), bỏ nút Ghi tạm ứng / Ghi thanh toán.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), addD = (n) => iso(new Date(Date.now() + n * 864e5));
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await sleep(400); };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2800); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const hub = () => E(`[...document.querySelectorAll('#hubTerms .pt-blk[data-kind]')].map(b=>b.dataset.kind)`);
  const blocks = () => E(`[...document.querySelectorAll('#payCondTerms .pt-blk[data-kind]')].map(b=>b.dataset.kind)`);
  const pctOf = k => E(`(()=>{const b=document.querySelector('#payCondTerms .pt-blk[data-kind="${k}"]');const i=b&&b.querySelector('input[aria-label^="Tỷ lệ %"]');return i?Number(i.value):null})()`);
  const pick = async (sel, v) => { await E(`document.querySelector(${JSON.stringify(sel)}).click();1`); await sleep(250); await E(`document.querySelector('.spf.qp .qp-i[data-v="${v}"]').click();1`); await sleep(400); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Xây dựng Biểu mẫu 147' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy 147', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 30, days: 7, base: 'sign', remind: 5, guar: 1, ded: 30, until: 100 }, { kind: 'DOT', name: 'Thanh toán theo từng đợt giao', pct: 100, days: 30, base: 'lot', remind: 7, docs_days: 10 }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: addD(-20), doc_no: 'HĐ-147', terms },
    items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 10000000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items;
  await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: addD(-10), status: 'DA_GIAO' }, items: [{ doc_id: hd.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 40 }] });

  console.log('— 1. Chế độ xem (chưa bấm Sửa): cùng bố cục khối, chỉ đọc');
  await go('#/doc/' + hd.id + '/money', 3500);
  T('xem: 2 khối Tạm ứng + Theo từng đợt giao', (await hub()).join(',') === 'TU,DOT', await hub());
  T('xem: không có ô nhập, không có ô mẫu', await E(`!document.querySelector('#hubTerms input:not([type=checkbox])')&&!document.getElementById('paySel')`));
  const v1 = await E(`document.querySelector('#hubTerms .pt-blk[data-kind="TU"]').textContent`);
  T('xem: tạm ứng ghi 30% = 324.000.000 đ, nút BLTU: có, Khấu trừ 30%/đợt', /30% giá trị HĐ/.test(v1) && /324\.000\.000 đ/.test(v1) && /BLTU: có/.test(v1) && /Khấu trừ: 30%\/đợt/.test(v1), v1);
  T('bỏ 2 nút "Ghi tạm ứng / Ghi thanh toán" ở đầu', await E(`!document.getElementById('btnHubAdv')&&!/Ghi thanh toán/.test(document.querySelector('#docMoney .bar2').textContent)`));
  T('dòng đợt giao nằm trong khối từng đợt, có + Thu', await E(`(()=>{const l=document.querySelector('#hubTerms .pt-blk[data-kind="DOT"] .lot-r');return !!l&&/\\+ Thu/.test(l.textContent)})()`));
  await E(`document.querySelector('#hubTerms .pt-blk[data-kind="TU"] .pt-tg[data-tg="guar"]').click();1`); await sleep(200);
  T('bấm BLTU → mở lớp con bảo lãnh tạm ứng', await E(`!document.querySelector('#hubTerms .pt-blk[data-kind="TU"] .pt-sub[data-sub="guar"]').hidden`));
  await NOTOAST(); await pg.shot(SHOT + '/s147_1_xem.png');

  console.log('— 2. Sửa: lớp con, % tự đổi, thêm đợt');
  await go('#/doc/' + hd.id, 3500);
  T('tổng: "Tạm ứng 30% (trừ dần) + từng đợt đến 100% → đủ 100%"', /Tạm ứng 30% \(trừ dần\) \+ từng đợt đến 100% → đủ 100%/.test(await E(`document.getElementById('termSum').textContent`)), await E(`document.getElementById('termSum').textContent`));
  await SUA();
  T('sửa: cùng 2 khối, có ô mẫu + "+ Thêm đợt"', (await blocks()).join(',') === 'TU,DOT' && await E(`!!document.getElementById('paySel')&&!!document.getElementById('btnTermAdd')`));
  T('sang trang HĐ, lớp con BLTU vẫn mở (nhớ trạng thái)', await E(`!document.querySelector('#payCondTerms .pt-blk[data-kind="TU"] .pt-sub[data-sub="guar"]').hidden`));
  T('lớp con khấu trừ đóng sẵn (gọn)', await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="TU"] .pt-sub[data-sub="ded"]').hidden`));
  await E(`(()=>{const i=document.querySelector('#payCondTerms .pt-blk[data-kind="TU"] input[aria-label^="Tỷ lệ %"]');i.value='20';i.dispatchEvent(new Event('input',{bubbles:true}))})();1`); await sleep(200);
  T('đổi tạm ứng 20% → số tiền tự tính 216.000.000 đ', /216\.000\.000 đ/.test(await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="TU"] .pt-amt').textContent`)));
  await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="TU"] .qv-b').click();1`); await sleep(250);
  T('▾ cạnh ô % mở bảng mẫu nhanh 10/20/30/50', (await E(`[...document.querySelectorAll('.spf.qp .qp-i')].map(b=>b.dataset.v)`)).join(',') === '10,20,30,50');
  await E(`document.querySelector('.spf.qp .qp-i[data-v="30"]').click();1`); await sleep(200);
  T('chọn 30 → ô % = 30', await pctOf('TU') === 30);
  await E(`document.getElementById('btnTermAdd').click();1`); await sleep(250);
  const menu = await E(`[...document.querySelectorAll('.spf.qp .qp-i')].map(b=>b.textContent+(b.disabled?'(x)':''))`);
  T('"+ Thêm đợt" là danh sách: Tạm ứng (đã có, mờ), Trước khi giao, Theo từng đợt (mờ), Quyết toán, Giữ lại, Đợt khác', menu.length === 6 && /Tạm ứng.*\(x\)/.test(menu[0]) && /trước khi giao/.test(menu[1]) && /\(x\)/.test(menu[2]) && /Quyết toán/.test(menu[3]) && /Giữ lại/.test(menu[4]) && /Đợt khác/.test(menu[5]), menu);
  await E(`document.querySelector('.spf.qp .qp-i[data-v="GL"]').click();1`); await sleep(400);
  T('thêm Giữ lại bảo hành 5% → từng đợt tự đổi đến 95%', (await blocks()).join(',') === 'TU,DOT,GL' && await pctOf('DOT') === 95 && await pctOf('GL') === 5, [await blocks(), await pctOf('DOT')]);
  T('tổng báo đủ 100%', /đủ 100%/.test(await E(`document.getElementById('termSum').textContent`)));
  await NOTOAST(); await pg.shot(SHOT + '/s147_2_sua_giu_lai.png');
  await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="GL"] .pt-x').click();document.querySelector('.pop.ask .pri').click();1`); await sleep(400);
  T('bỏ khối Giữ lại → từng đợt về đến 100%', (await blocks()).join(',') === 'TU,DOT' && await pctOf('DOT') === 100);

  console.log('— 3. Mẫu = ô chọn nhanh');
  await E(`document.getElementById('paySel').click();1`); await sleep(250);
  const pre = await E(`[...document.querySelectorAll('.spf.qp .qp-i')].map(b=>b.dataset.v)`);
  T('bảng mẫu có 100% trước giao, TƯ + còn lại trước giao, A–D', ['P:TRUOC', 'P:TU_TRUOC', 'P:A', 'P:B', 'P:C', 'P:D'].every(v => pre.includes(v)), pre);
  await E(`document.querySelector('.spf.qp .qp-i[data-v="P:TRUOC"]').click();1`); await sleep(400);
  T('chọn "100% trước khi giao hàng" → chỉ 1 khối Trước khi giao, không lớp con nhắc', (await blocks()).join(',') === 'TRUOC' && /trước khi giao hàng/.test(await E(`document.querySelector('#payCondTerms .pt-blk').textContent`)) && await E(`!document.querySelector('#payCondTerms .pt-tg')`));
  T('ô mẫu hiện tên mẫu đã chọn', /100% trước khi giao hàng/.test(await E(`document.getElementById('paySel').textContent`)));
  await pick('#paySel', 'P:C');
  T('chọn mẫu C → khối TU, DOT, QT, GL', (await blocks()).join(',') === 'TU,DOT,QT,GL', await blocks());
  const tg = await E(`[...document.querySelectorAll('#payCondTerms .pt-blk[data-kind="QT"] .pt-tg')].map(b=>b.textContent)`);
  T('quyết toán có lớp con: Không quá 90 ngày, BL bảo hành, Giá trị QT (bản 150: bỏ Nhắc)', /Không quá: 90 ngày/.test(tg.join('|')) && /BL bảo hành/.test(tg.join('|')) && /Giá trị QT/.test(tg.join('|')) && !/Nhắc/.test(tg.join('|')), tg);
  await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="QT"] .pt-tg[data-tg="cap"]').click();1`); await sleep(200);
  T('mở "Không quá" → "tùy mốc nào đến trước"', /đến trước/.test(await E(`document.querySelector('#payCondTerms .pt-blk[data-kind="QT"] .pt-sub[data-sub="cap"]').textContent`)));
  await NOTOAST(); await pg.shot(SHOT + '/s147_3_mau_C.png');
  // lưu và mở lại xem
  await E(`[...document.querySelectorAll('#acts button')].find(b=>b.textContent.trim()==='Lưu').click();1`); await sleep(2500);
  const saved = (await A('get', { table: 'docs', id: hd.id })).data.doc.terms.map(t => t.kind).join(',');
  T('lưu: điều khoản theo mẫu C', saved === 'TU,DOT,QT,GL', saved);

  console.log('— 4. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/doc/' + hd.id + '/money', 3500);
  T('điện thoại: không tràn ngang', await E(`document.querySelector('#hubTerms').scrollWidth<=document.querySelector('#hubTerms').clientWidth+2`), await E(`[document.querySelector('#hubTerms').scrollWidth,document.querySelector('#hubTerms').clientWidth]`));
  await NOTOAST(); await pg.shot(SHOT + '/s147_4_dien_thoai.png');
  T('không lỗi console', !pg.logs.length, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
