// Bản 79: thanh quy trình bán hàng Khách hàng → Báo giá → PO/HĐ → Giao hàng (trang dự án) + thanh nhỏ trên BG / HĐ / PO / phiếu giao.
// Trạng thái lấy từ dữ liệu có sẵn (không thêm cột): ✓ xong, vàng làm dở, viền xanh + nút đỏ = bước cần làm tiếp, xám = chưa tới lượt.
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
    await sleep(w || 2500); };
  const NOTOAST = () => E(`document.querySelectorAll('#toasts .toast').forEach(x=>x.remove());1`);
  const sync = async () => { await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(600); };
  const bar = () => E(`[...document.querySelectorAll('#salesBar .sb-st')].map(e=>({k:e.dataset.step,st:(e.className.match(/sb-(done|part|todo|off)/)||[])[1],now:e.classList.contains('sb-now'),t:e.querySelector('b').textContent,s:e.querySelector('.sb-sum').textContent,btn:e.querySelector('button')?e.querySelector('button').textContent:'',pri:!!e.querySelector('button.pri')}))`);
  const steps = async pid => (await A('projectSteps', { id: pid })).data.steps;
  const mini = () => E(`[...document.querySelectorAll('#salesMini .sbm-p')].map(e=>({t:e.textContent,st:(e.className.match(/sb-(done|part|todo|off)/)||[])[1],me:e.getAttribute('aria-current')==='step',href:e.getAttribute('href')||''}))`);

  const cu0 = await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Hòa Bình An' } }); if (!cu0.data) console.log('save KH:', JSON.stringify(cu0)); const cu = cu0.data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Hòa Bình An', customer_id: cu.id } })).data;
  await sync();

  console.log('— 1. Dự án mới: khách thiếu MST/địa chỉ, chưa có báo giá');
  await go('#/project/' + pj.id);
  let b = await bar();
  T('thanh có đúng 4 bước theo thứ tự Khách hàng → Báo giá → PO / HĐ → Giao hàng', b.map(x => x.k).join() === 'customer,quote,doc,delivery' && /1\. Khách hàng/.test(b[0].t) && /4\. Giao hàng/.test(b[3].t), b);
  T('bỏ Mua hàng / Thu tiền khỏi thanh (không còn "5. Thu tiền")', !(await E(`/5\\. Thu tiền/.test(document.getElementById('view').textContent)`)) && !b.some(x => /Mua hàng|Thu tiền/.test(x.t)));
  T('Khách hàng vàng: "thiếu MST, địa chỉ", nút "Bổ sung MST, địa chỉ"', b[0].st === 'part' && /thiếu MST, địa chỉ/.test(b[0].s) && b[0].btn === 'Bổ sung MST, địa chỉ', b[0]);
  T('Báo giá là bước cần làm tiếp: viền xanh, nút đỏ "+ Tạo báo giá"', b[1].st === 'todo' && b[1].now && b[1].btn === '+ Tạo báo giá' && b[1].pri, b[1]);
  T('PO / HĐ, Giao hàng xám (chưa tới lượt), không nút', b[2].st === 'off' && b[3].st === 'off' && !b[2].btn && !b[3].btn && b[2].s === 'Cần báo giá trước' && b[3].s === 'Cần PO / HĐ trước', b);
  T('chỉ 1 bước "cần làm tiếp"', b.filter(x => x.now).length === 1);
  await NOTOAST(); await pg.shot(SHOT + '/s79_2_du_an_moi.png');
  await E(`document.querySelector('#salesBar [data-step="quote"] button').click()`); await sleep(1500);
  T('bấm "+ Tạo báo giá" → mở báo giá mới của đúng dự án', await E(`location.hash`) === '#/quote/new?project=' + pj.id, await E(`location.hash`));
  await go('#/project/' + pj.id);
  await E(`document.querySelector('#salesBar [data-step="customer"]').click()`); await sleep(1500);
  T('bấm ô Khách hàng → mở hồ sơ khách', await E(`location.hash`) === '#/customer/' + cu.id, await E(`location.hash`));

  console.log('— 2. Có báo giá chưa chốt; khách đủ MST, địa chỉ');
  const L = (name, qty, price) => ({ name, unit: 'Cái', qty, price, cost: Math.round(price * 0.8), disc_pct: 0 });
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, 3000000), L('Bình bột ABC 4kg', 20, 400000)] })).data.quote;
  await A('save', { table: 'customers', rec: Object.assign({}, cu, { tax_code: '0312345678', address: '12 Lê Lợi, Q.1, TP.HCM' }) });
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('Khách hàng ✓ "đủ MST, địa chỉ", không nút', b[0].st === 'done' && /✓/.test(b[0].t) && /đủ MST, địa chỉ/.test(b[0].s) && !b[0].btn, b[0]);
  T('Báo giá vàng "1 BG · chưa chốt", nút "Mở <mã BG>"', b[1].st === 'part' && b[1].s === '1 BG · chưa chốt' && b[1].btn === 'Mở ' + q.code, b[1]);
  T('PO / HĐ là bước cần làm tiếp, nút đỏ "Mở BG để chuyển HĐ / PO"', b[2].st === 'todo' && b[2].now && b[2].btn === 'Mở BG để chuyển HĐ / PO' && b[2].pri, b[2]);
  T('Giao hàng vẫn xám', b[3].st === 'off', b[3]);
  await E(`document.querySelector('#salesBar [data-step="doc"] button').click()`); await sleep(1500);
  T('bấm "Mở BG để chuyển HĐ / PO" → mở đúng báo giá', await E(`location.hash`) === '#/quote/' + q.id, await E(`location.hash`));

  console.log('— 3. Chuyển BG → PO đủ giá trị');
  const po = (await A('convertQuote', { quote_id: q.id, type: 'PO', doc_no: 'PO-7901' })).data.doc;
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('Báo giá ✓ "1 BG · <mã> đã chốt"', b[1].st === 'done' && b[1].s === '1 BG · ' + q.code + ' đã chốt', b[1]);
  T('PO / HĐ ✓ hiện mã PO và số PO', b[2].st === 'done' && b[2].s === po.code + ' (PO-7901)', b[2]);
  T('Giao hàng là bước cần làm tiếp: "Đã giao 0%", nút đỏ "+ Tạo phiếu giao"', b[3].st === 'todo' && b[3].now && b[3].s === 'Đã giao 0%' && b[3].btn === '+ Tạo phiếu giao' && b[3].pri, b[3]);

  console.log('— 4. PO thiếu 1 dòng so với BG đã chốt → vàng, theo % giá trị');
  const g = (await A('get', { table: 'docs', id: po.id })).data;
  await A('save', { table: 'docs', rec: g.doc, items: g.items.filter(x => /Tủ/.test(x.name)) });
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  // BG chốt: 30.000.000 + 8.000.000 = 38.000.000 trước VAT; PO còn 30.000.000 → 78,9%
  T('PO / HĐ vàng "… · 78,9% giá trị BG đã chốt", nút "Mở <mã PO>"', b[2].st === 'part' && /78,9% giá trị BG đã chốt/.test(b[2].s) && b[2].btn === 'Mở ' + po.code, b[2]);
  T('Giao hàng vẫn là bước cần làm tiếp (PO đã có)', b[3].now && b[3].st === 'todo', b[3]);
  const it1 = (await A('get', { table: 'docs', id: po.id })).data.items[0];
  const dv = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-08', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: it1.id, name: it1.name, unit: it1.unit, qty: 4 }], force: true })).data;
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('giao 4/10 tủ → Giao hàng vàng "Đã giao 40% · 1 phiếu", nút "+ Tạo phiếu giao"', b[3].st === 'part' && b[3].s === 'Đã giao 40% · 1 phiếu' && b[3].btn === '+ Tạo phiếu giao', b[3]);
  await NOTOAST(); await pg.shot(SHOT + '/s79_1_du_an.png');

  console.log('— 5. Thanh nhỏ trên chứng từ');
  await go('#/quote/' + q.id, 3200);
  let m = await mini();
  T('BG: thanh nhỏ 4 bước, "Báo giá (đang xem) ✓" đánh dấu bước hiện tại', m.length === 4 && m[1].me && m[1].t === 'Báo giá (đang xem) ✓' && m.filter(x => x.me).length === 1, m);
  T('BG: PO/HĐ "78,9%", Giao hàng "40%"; bấm được về tab của dự án', m[2].t === 'PO / HĐ 78,9%' && m[3].t === 'Giao hàng 40%' && m[3].href === '#/project/' + pj.id + '/deliveries', m);
  T('BG: có đường về dự án', await E(`document.querySelector('#salesMini .sbm-pj').getAttribute('href')`) === '#/project/' + pj.id);
  await NOTOAST(); await pg.shot(SHOT + '/s79_3_bao_gia.png');
  await go('#/doc/' + po.id, 3200); m = await mini();
  T('PO: "PO / HĐ (đang xem) 78,9%"', m[2] && m[2].me && m[2].t === 'PO / HĐ (đang xem) 78,9%', m);
  await go('#/delivery/' + dv.delivery.id, 3200).catch(() => 0); m = await mini();
  T('phiếu giao: "Giao hàng (đang xem) 40%"', m[3] && m[3].me && m[3].t === 'Giao hàng (đang xem) 40%', m);
  await go('#/quote/new?project=' + pj.id, 2500);
  T('báo giá mới (chưa lưu): không hiện thanh nhỏ', !(await E(`!!document.getElementById('salesMini')`)));

  console.log('— 6. Giao đủ → mọi bước ✓, không còn bước cần làm');
  await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-08', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: it1.id, name: it1.name, unit: it1.unit, qty: 6 }], force: true });
  const g2 = (await A('get', { table: 'docs', id: po.id })).data;
  let s = await steps(pj.id);
  T('giao đủ 10 → Giao hàng ✓ (PO vẫn vàng vì thiếu dòng so với BG)', s[3].state === 'done' && s[2].state === 'part' && s[3].n === 2, s);
  T('bước cần làm tiếp = PO / HĐ (bước xa nhất chưa xong)', s[2].now && !s[3].now, s);
  await A('save', { table: 'docs', rec: g2.doc, items: g2.items.concat([{ name: 'Bình bột ABC 4kg', unit: 'Cái', qty: 20, price: 400000 }]) });
  s = await steps(pj.id);
  T('thêm lại dòng bình vào PO → PO ✓; giao chưa đủ → Giao hàng vàng', s[2].state === 'done' && s[3].state === 'part', s);

  console.log('— 7. Dữ liệu cũ, ca đặc biệt');
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Cty TNHH Thương mại Sao Việt', tax_code: '0109998887', address: 'Hà Nội' } })).data;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Văn phòng Sao Việt', customer_id: cu2.id } })).data;
  await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj2.id, customer_id: cu2.id, vat_pct: 10, sign_date: '2026-12-01', doc_no: 'PO-CU' }, items: [{ name: 'Đầu báo khói', qty: 5, price: 250000, unit: 'Cái' }] });
  s = await steps(pj2.id);
  T('PO ký thẳng, không có BG (dữ liệu cũ) → Báo giá ✓ "ký thẳng", PO ✓, Giao là bước tiếp', s[1].state === 'done' && s[1].direct && s[2].state === 'done' && s[3].now, s);
  await sync(); await go('#/project/' + pj2.id); b = await bar();
  T('hiện "Ký thẳng, không qua BG"', b[1].s === 'Ký thẳng, không qua BG', b[1]);
  const pj3r = await A('save', { table: 'projects', rec: { name: 'Dự án khách đã xóa (dữ liệu cũ)', customer_id: 'KH_DA_XOA' } }); const pj3 = pj3r.data;
  s = await steps(pj3.id);
  T('dự án trỏ tới khách không còn (dữ liệu cũ) → Khách hàng là bước cần làm, các bước sau xám', s[0].state === 'todo' && s[0].now && s.slice(1).every(x => x.state === 'off'), s);
  // BG có VAT từng dòng khác nhau + giảm giá tổng: so theo giá trị TRƯỚC VAT sau giảm giá → chuyển nguyên BG vẫn ✓
  const pj4 = (await A('save', { table: 'projects', rec: { name: 'Nhà máy VAT hỗn hợp', customer_id: cu2.id } })).data;
  const q4r = await A('save', { table: 'quotes', rec: { project_id: pj4.id, vat_pct: 10, disc_mode: 'amt', disc_value: 123457 }, items: [Object.assign(L('Tủ điện', 3, 1234567), { vat_line: 8 }), L('Ống thép', 7, 98765), Object.assign(L('Dịch vụ lắp', 1, 0), { vat_line: 0 })] }); if (!q4r.data) console.log('save BG4:', JSON.stringify(q4r)); const q4 = q4r.data.quote;
  await A('convertQuote', { quote_id: q4.id, type: 'HD' });
  s = await steps(pj4.id);
  T('VAT 8%/10%/0%, giảm giá tổng, dòng giá 0 → chuyển nguyên BG thì PO / HĐ ✓', s[1].state === 'done' && s[2].state === 'done', s);
  const bad1 = await A('projectSteps', { id: 'KHONG_CO' });
  T('mã dự án sai → báo lỗi tiếng Việt, không treo', bad1 && !bad1.ok && /Không tìm thấy dự án/.test(bad1.error || bad1.message || JSON.stringify(bad1)), bad1);

  console.log('— 8. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await go('#/project/' + pj.id, 3000);
  T('điện thoại: thanh xếp dọc, không tràn ngang', await E(`(()=>{const b=document.getElementById('salesBar');const st=[...b.querySelectorAll('.sb-st')];return getComputedStyle(b).flexDirection==='column'&&st[1].getBoundingClientRect().top>st[0].getBoundingClientRect().top&&b.scrollWidth<=b.clientWidth+1})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s79_4_dien_thoai.png');

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
