// Bản 71 — báo giá lại cho cùng khách: hiện giá đã báo lần trước ngay dưới ô Đơn giá (3 lần gần nhất, đã chốt hay chưa, "Dùng giá này")
// Phần 1 ghi lại hành vi bản 70 cần giữ (PART1=1 chạy được trên bản 70).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp', PART1 = process.env.PART1 === '1';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), NOPOP = () => E(`document.querySelectorAll('#modals .ov,.toast').forEach(x=>x.remove());1`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','Kích cỡ','Xuất xứ','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],
    [1,'Tyco','Sprinkler','Đầu phun sprinkler hướng lên 74°C K5.6','TY7126','','Mỹ','Cái',450000,600000,'Đang bán'],
    [2,'Mitsuboshi','Bình','Bình chữa cháy bột ABC','MFZ4','4kg','Trung Quốc','Bình',180000,260000,'Đang bán'],
    [3,'Ha To','Tủ','Tủ chữa cháy trong nhà','TCC-01','','Việt Nam','Cái',1500000,2500000,'Đang bán']];
    sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Hòa Bình' } })).data;
  const cu2 = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Cơ điện Lạnh REE' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư Sunrise Q7', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const pj2 = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Bình Dương', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  const it = (o) => Object.assign({ unit: 'Cái', qty: 10, cost: 450000, vat_line: 10 }, o);
  const SQ = async (rec, items) => { const r = await A('save', { table: 'quotes', rec: Object.assign({ vat_pct: 10, status: 'Đã gửi' }, rec), items }); if (!r.ok) console.log('save quote', r); return r.data.quote; };
  // Lịch sử cho khách Hòa Bình: BG1 (01/09) 620.000 · BG2 (01/10) 600.000 CK 5% (= 570.000) · BG3 (01/11) 580.000 đã chuyển HĐ
  const q1 = await SQ({ project_id: pj.id, customer_id: cu.id, date: '2026-09-01' }, [it({ code: 'SP0001', name: 'Đầu phun sprinkler hướng lên 74°C K5.6', model: 'TY7126', price: 620000 }), it({ name: 'Ống thép mạ kẽm D100', unit: 'Mét', qty: 50, price: 185000, cost: 0 })]);
  const q2 = await SQ({ project_id: pj2.id, customer_id: cu.id, date: '2026-10-01' }, [it({ code: 'SP0001', name: 'Đầu phun sprinkler hướng lên 74°C K5.6', model: 'TY7126', price: 600000, disc_pct: 5 })]);
  const q3 = await SQ({ project_id: pj.id, customer_id: cu.id, date: '2026-11-01' }, [it({ code: 'SP0001', name: 'Đầu phun sprinkler hướng lên 74°C K5.6', model: 'TY7126', price: 580000, qty: 120 }), it({ code: 'SP0002', name: 'Bình chữa cháy bột ABC', model: 'MFZ4', unit: 'Bình', price: 250000, cost: 180000 })]);
  const cv = await A('convertQuote', { quote_id: q3.id, type: 'HD' });
  T('dữ liệu thử: BG3 chuyển HĐ', cv.ok, cv);
  // BG gửi khách khác (REE) trong cùng dự án Sunrise, ngày mới nhất, giá thấp hơn → KHÔNG được hiện cho Hòa Bình
  const qx = await SQ({ project_id: pj.id, customer_id: cu2.id, date: '2026-11-20' }, [it({ code: 'SP0001', name: 'Đầu phun sprinkler hướng lên 74°C K5.6', model: 'TY7126', price: 450000 })]);

  console.log('— 1. Hành vi bản 70 giữ nguyên');
  let lp = (await A('lastPrices', { customer_id: cu.id, keys: ['SP0001', 'Ống thép mạ kẽm D100'], exclude_id: '' })).data;
  T('lastPrices: theo tên → 185.000', lp && lp['ong thep ma kem d100'] && lp['ong thep ma kem d100'].price === 185000, lp);
  if (PART1) { console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0); }
  // bản 70 lấy khách theo dự án → BG gửi REE (450.000) trong dự án của Hòa Bình bị tính cho Hòa Bình
  T('lastPrices (sửa gốc): Hòa Bình → BG3 580.000, không lấy BG của REE', lp && lp.sp0001 && lp.sp0001.price === 580000 && /v1/.test(lp.sp0001.ref), lp);
  lp = (await A('lastPrices', { customer_id: cu2.id, keys: ['SP0001'], exclude_id: '' })).data;
  T('lastPrices (sửa gốc): BG gửi khách REE trong dự án của Hòa Bình → tính cho REE', lp && lp.sp0001 && lp.sp0001.price === 450000, lp);

  console.log('— 2. Máy chủ: quotePriceHistory');
  const PH = async (lines, ex, cid) => (await A('quotePriceHistory', { customer_id: cid || cu.id, exclude_id: ex || '', lines })).data;
  let h = await PH([{ code: 'SP0001', name: 'Đầu phun' }, { name: 'Ống thép mạ kẽm  D100' }, { code: 'SP0003', name: 'Tủ chữa cháy' }, { name: '' }]);
  T('theo mã: 3 lần, mới nhất trước (BG3 → BG2 → BG1)', h[0].length === 3 && h[0][0].quote_id === q3.id && h[0][1].quote_id === q2.id && h[0][2].quote_id === q1.id, h[0].map(x => x.code));
  T('BG3 đã chốt (won = mã HĐ), SL 120', h[0][0].won && /^HD/.test(h[0][0].won) && h[0][0].status === 'Đã chốt' && h[0][0].qty === 120, h[0][0]);
  T('giá = đơn giá sau CK dòng (600.000 − 5% = 570.000)', h[0][1].price === 570000 && !h[0][1].won && h[0][1].status === 'Đã gửi', h[0][1]);
  T('không lấy BG của khách khác (REE 450.000)', !h[0].some(x => x.quote_id === qx.id));
  T('theo tên không dấu / khoảng trắng thừa vẫn khớp', h[1].length === 1 && h[1][0].price === 185000, h[1]);
  T('chưa từng báo → trống; dòng trống → trống', h[2].length === 0 && h[3].length === 0);
  h = await PH([{ code: 'SP0001' }], q3.id);
  T('bỏ BG đang soạn (mở lại BG3 → chỉ BG2, BG1)', h[0].length === 2 && h[0][0].quote_id === q2.id, h[0].map(x => x.code));
  // BG3 sửa thành v2 (giá 560.000, chưa chốt) → vẫn lấy bản đã chốt v1
  const rv = await A('reviseQuote', { id: q3.id });
  T('dữ liệu thử: BG3 tạo v2', rv.ok, rv);
  const q3v2 = (await A('get', { table: 'quotes', id: rv.data.id })).data;
  await A('save', { table: 'quotes', rec: q3v2.quote, items: q3v2.items.map(x => Object.assign({}, x, x.code === 'SP0001' ? { price: 560000 } : {})) });
  h = await PH([{ code: 'SP0001' }]);
  T('mã BG có bản đã chốt → lấy bản đã chốt (580.000), không lấy v2 mới hơn', h[0][0].code === q3.code && h[0][0].price === 580000 && h[0][0].version === 1 && h[0][0].won, h[0][0]);
  h = await PH([{ code: 'SP0001' }], rv.data.id);
  T('đang soạn v2 của BG3 → bỏ mọi phiên bản BG3', h[0].length === 2 && !h[0].some(x => x.code === q3.code), h[0].map(x => x.code));
  // dòng nhập không có mã, chỉ model + hãng đã nhớ (ITEM_ALIAS) → khớp theo mã
  await A('quoteAliasSave', { pairs: [{ code: 'SP0001', name: 'Sprinkler TY7126 quay lên', code_in: 'TY7126', brand: 'Tyco' }] });
  h = await PH([{ name: 'Sprinkler TY7126 quay lên' }, { model: 'TY7126', brand: 'Tyco', name: 'tên khác' }]);
  T('khớp qua mã đã nhớ (tên / model+hãng)', h[0].length === 3 && h[1].length === 3, [h[0].length, h[1].length]);
  h = (await A('quotePriceHistory', { customer_id: '', lines: [{ code: 'SP0001' }] })).data;
  T('không có khách → trống, không lỗi', Array.isArray(h) && h[0].length === 0, h);
  const many = await A('quotePriceHistory', { customer_id: cu.id, lines: Array.from({ length: 1001 }, () => ({ name: 'x' })) });
  T('quá 1000 dòng → báo lỗi tiếng Việt', many.ok === false && /Tối đa 1000/.test(many.error || JSON.stringify(many)), many);
  const tabs = await E(`Object.keys(TABLES).join(',')`);
  T('không thêm bảng / cột mới (QUOTES, QUOTE_ITEMS giữ nguyên)', !/PRICE_Q|QHIST/.test(tabs) && (await E(`TABLES.QUOTES.length`)) === 27);

  console.log('— 3. Giao diện báo giá mới');
  const q = `document.querySelector('.pick input[type=search]')`;
  const typeQ = async v => { await E(`(()=>{const q=${q};q.focus();q.value=${JSON.stringify(v)};q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(900); };
  const ph = () => E(`[...document.querySelectorAll('table.le .phist')].map(b=>({t:b.hidden?'':b.textContent,c:b.className}))`);
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500); await NOPOP();
  await typeQ('TY7126'); await E(`document.querySelector('.pick .dd > div:not(.mut)').click()`); await sleep(1200);
  let P = await ph();
  T('thêm SP0001 (giá bảng 600.000) → dưới Đơn giá hiện "Lần trước 580.000 · 01/11/2026 · ✓ chốt"', P.length === 1 && /Lần trước 580\.000 · 01\/11\/2026 · ✓ chốt/.test(P[0].t) && /▲/.test(P[0].t) && !/down/.test(P[0].c), P);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click()`); await sleep(400);
  await E(`(()=>{const i=document.querySelector('table.le tbody tr:nth-child(2) input[aria-label^="Tên hàng"]');i.value='Ống thép mạ kẽm D100';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(1200);
  P = await ph();
  T('dòng gõ tay tên đã từng báo → hiện 185.000 (giá đang 0: không tô cam)', P[1] && /Lần trước 185\.000/.test(P[1].t) && !/down/.test(P[1].c), P);
  const setPrice = async (n, v) => { await E(`(()=>{const i=document.querySelector('table.le tbody tr:nth-child(${n}) input[aria-label^="Đơn giá"]');i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(200); };
  await setPrice(1, '550.000');
  P = await ph();
  T('gõ giá 550.000 < 580.000 → chữ cam ▼ ngay khi gõ', /down/.test(P[0].c) && /^▼/.test(P[0].t), P[0]);
  await E(`(()=>{const i=document.querySelector('table.le tbody tr:nth-child(1) input[aria-label^="Đơn giá"]');i.dispatchEvent(new Event('change',{bubbles:true}));i.blur();return 1})()`); await sleep(400);
  await NOPOP(); await E(`document.querySelector('table.le').scrollIntoView({block:'center'})`); await sleep(200);
  await pg.shot(SHOT + '/ph71_1_gia_cu.png');
  await E(`document.querySelector('table.le .phist').click()`); await sleep(500);
  const md = await E(`(()=>{const t=document.querySelector('#phistTbl');return t?[...t.querySelectorAll('tbody tr')].map(r=>r.textContent):null})()`);
  T('bấm → hộp 3 lần báo, lần đầu "Đã chốt HD…", giá sau CK 570.000, 620.000', md && md.length === 3 && /Đã chốt HD/.test(md[0]) && /570\.000/.test(md[1]) && /620\.000/.test(md[2]), md);
  await pg.shot(SHOT + '/ph71_2_hop_gia_cu.png');
  await E(`[...document.querySelectorAll('#phistTbl button')][1].click()`); await sleep(500);
  const pv = await E(`document.querySelector('table.le tbody tr:nth-child(1) input[aria-label^="Đơn giá"]').value`);
  T('"Dùng giá này" (BG2) → đơn giá 570.000, hộp đóng', pv === '570.000' && !(await E(`!!document.querySelector('#phistTbl')`)), pv);
  T('có thông báo Hoàn tác cho bước "Dùng giá"', await E(`[...document.querySelectorAll('.toast')].some(t=>/Đã dùng giá 570\\.000/.test(t.textContent)&&/Hoàn tác/.test(t.textContent))`));
  await E(`LE_ACTIVE.undo()`); await sleep(300);
  T('Ctrl+Z → về lại 550.000', (await E(`document.querySelector('table.le tbody tr:nth-child(1) input[aria-label^="Đơn giá"]').value`)) === '550.000');
  await NOPOP();
  // đổi khách nhận báo giá sang REE → tra lại theo khách mới
  await E(`(()=>{const s=document.querySelector('select.ss-sel[name=customer_id]')||[...document.querySelectorAll('select')].find(x=>x.options&&[...x.options].some(o=>o.value===${JSON.stringify(cu2.id)}));s.value=${JSON.stringify(cu2.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(1200);
  P = await ph();
  T('đổi khách sang REE → dòng 1 hiện 450.000 của REE, dòng ống thép không còn', /Lần trước 450\.000/.test(P[0].t) && P[1].t === '', P);
  // lưu báo giá → kiểm khi xuất vẫn báo giá thấp hơn lần trước (khách nhận báo giá)
  const errs = await E(`(window.__errs||[]).length`);
  T('không lỗi console', !errs, errs);

  console.log('— 4. Điện thoại');
  await E(`S.draftCtl&&S.draftCtl.clear()`); await E(`location.hash='#/quotes'`); await sleep(800);
  await E(`location.hash='#/quote/new?project=${pj.id}'`); await sleep(2500); await NOPOP();
  await typeQ('TY7126'); await E(`document.querySelector('.pick .dd > div:not(.mut)').click()`); await sleep(1200);
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const vis = await E(`(()=>{const b=document.querySelector('table.le .phist');const r=b.getBoundingClientRect();return !b.hidden&&r.width>40&&r.height>8})()`);
  T('điện thoại: dòng giá cũ vẫn hiện dưới đơn giá', vis);
  await E(`document.querySelector('table.le .phist').scrollIntoView({block:'center'})`); await sleep(300);
  await NOPOP(); await pg.shot(SHOT + '/ph71_3_dien_thoai.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
