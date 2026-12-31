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
  const bar = () => E(`[...document.querySelectorAll('#pjTabs a[data-step]')].map(e=>({k:e.dataset.step,st:(e.className.match(/st-(done|part|todo|off)/)||[])[1],t:e.querySelector('.st-t').textContent,tip:e.title,me:e.getAttribute('aria-current')==='step',href:e.getAttribute('href')}))`);      // bản 207: 5 bước
  const go1 = () => E(`(()=>{const b=document.getElementById('sbGo');return b?{t:b.textContent.trim(),pri:b.classList.contains('pri')}:null})()`);
  const B = (b, k) => b.find(x => x.k === k) || {};
  const steps = async pid => (await A('projectSteps', { id: pid })).data.steps;

  const cu0 = await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Hòa Bình An' } }); if (!cu0.data) console.log('save KH:', JSON.stringify(cu0)); const cu = cu0.data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Kho lạnh Hòa Bình An', customer_id: cu.id } })).data;
  await sync();

  console.log('— 1. Dự án mới: khách thiếu MST/địa chỉ, chưa có báo giá');
  await go('#/project/' + pj.id);
  let b = await bar();
  T('thanh có đúng 5 bước: Báo giá → Đơn hàng → Mua hàng → Giao hàng → Tài chính', b.map(x => x.k).join() === 'quote,doc,buy,delivery,money' && b.map(x => x.t).join('|') === 'Báo giá|Đơn hàng|Mua hàng|Giao hàng|Tài chính', b);
  T('không còn "5. Thu tiền"', !(await E(`/5\\. Thu tiền/.test(document.getElementById('view').textContent)`)));
  T('cạnh tên khách: nhãn vàng "thiếu MST, địa chỉ"', /thiếu MST, địa chỉ/.test(await E(`(document.getElementById('pjMiss')||{}).textContent||''`)));
  T('Báo giá là bước cần làm tiếp: nút xanh "+ Báo giá"', B(b, 'quote').st === 'todo' && /^\+? ?Báo giá$/.test((await go1()).t) && (await go1()).pri, [b, await go1()]);
  T('4 bước sau xám (chưa tới lượt)', b.slice(1).every(x => x.st === 'off' && /chưa tới/.test(x.tip)), b);
  T('chỉ 1 nút "việc tiếp theo"', await E(`document.querySelectorAll('#sbGo').length`) === 1);
  await NOTOAST(); await pg.shot(SHOT + '/s79_2_du_an_moi.png');
  await E(`document.getElementById('sbGo').click()`); await sleep(1500);
  T('bấm "+ Báo giá" → mở báo giá mới của đúng dự án', await E(`location.hash`) === '#/quote/new?project=' + pj.id, await E(`location.hash`));
  await go('#/project/' + pj.id);
  await E(`document.getElementById('pjMiss').click()`); await sleep(1500);
  T('bấm nhãn thiếu MST → mở hồ sơ khách', await E(`location.hash`) === '#/customer/' + cu.id, await E(`location.hash`));

  console.log('— 2. Có báo giá chưa chốt; khách đủ MST, địa chỉ');
  const L = (name, qty, price) => ({ name, unit: 'Cái', qty, price, cost: Math.round(price * 0.8), disc_pct: 0 });
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, 3000000), L('Bình bột ABC 4kg', 20, 400000)] })).data.quote;
  await A('save', { table: 'customers', rec: Object.assign({}, cu, { tax_code: '0312345678', address: '12 Lê Lợi, Q.1, TP.HCM' }) });
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('khách đủ MST, địa chỉ → hết nhãn', !(await E(`!!document.getElementById('pjMiss')`)));
  T('Báo giá đang làm (chưa chốt); bấm vào mở danh sách BG của dự án', B(b, 'quote').st === 'part' && B(b, 'quote').href === '#/project/' + pj.id + '/quotes', b);
  T('Đơn hàng là bước cần làm tiếp, nút "Mở BG để chuyển HĐ / PO"', B(b, 'doc').st === 'todo' && (await go1()).t === 'Mở BG để chuyển HĐ / PO' && (await go1()).pri, [b, await go1()]);
  T('Giao hàng vẫn xám', B(b, 'delivery').st === 'off', b);
  await E(`document.getElementById('sbGo').click()`); await sleep(1500);
  T('bấm "Mở BG để chuyển HĐ / PO" → mở đúng báo giá', await E(`location.hash`) === '#/quote/' + q.id, await E(`location.hash`));

  console.log('— 3. Chuyển BG → PO đủ giá trị');
  const po = (await A('convertQuote', { quote_id: q.id, type: 'PO', doc_no: 'PO-7901' })).data.doc;
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('Báo giá ✓, Đơn hàng ✓', B(b, 'quote').st === 'done' && B(b, 'doc').st === 'done', b);
  T('Mua hàng, Tài chính chưa làm', B(b, 'buy').st === 'todo' && B(b, 'money').st === 'todo', b);
  T('Giao hàng là bước cần làm tiếp: nút xanh "+ Phiếu giao hàng"', B(b, 'delivery').st === 'todo' && /^\+? ?Phiếu giao hàng$/.test((await go1()).t) && (await go1()).pri, [b, await go1()]);

  console.log('— 4. PO thiếu 1 dòng so với BG đã chốt → vàng, theo % giá trị');
  const g = (await A('get', { table: 'docs', id: po.id })).data;
  await A('save', { table: 'docs', rec: g.doc, items: g.items.filter(x => /Tủ/.test(x.name)) });
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  // BG chốt: 30.000.000 + 8.000.000 = 38.000.000 trước VAT; PO còn 30.000.000 → 78,9%
  T('Đơn hàng đang làm, chú thích 79% giá trị BG đã chốt', B(b, 'doc').st === 'part' && /đang làm 79%/.test(B(b, 'doc').tip), b);
  T('Giao hàng vẫn là bước cần làm tiếp (PO đã có)', B(b, 'delivery').st === 'todo' && /Phiếu giao hàng/.test((await go1()).t), b);
  const it1 = (await A('get', { table: 'docs', id: po.id })).data.items[0];
  const dv = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-08', status: 'DA_GIAO' }, items: [{ doc_id: po.id, doc_item_id: it1.id, name: it1.name, unit: it1.unit, qty: 4 }], force: true })).data;
  await sync(); await go('#/project/' + pj.id);
  b = await bar();
  T('giao 4/10 tủ → Giao hàng đang làm 40%; Tài chính đang làm (đã có hàng để thu tiền)', B(b, 'delivery').st === 'part' && /đang làm 40%/.test(B(b, 'delivery').tip) && B(b, 'money').st === 'part', b);
  await NOTOAST(); await pg.shot(SHOT + '/s79_1_du_an.png');

  console.log('— 5. Thanh nhỏ trên chứng từ');
  await go('#/quote/' + q.id, 3200);
  let m = await bar();
  T('BG: cùng thanh 5 bước, Báo giá là bước đang mở', m.length === 5 && m[0].me && m.filter(x => x.me).length === 1 && m[0].st === 'done', m);
  T('BG: Đơn hàng 79%, Giao hàng 40%; bấm được về bước của dự án', /79%/.test(m[1].tip) && /40%/.test(m[3].tip) && m[3].href === '#/project/' + pj.id + '/deliveries', m);
  T('BG: có đường về dự án', await E(`document.querySelector('#pjTabs .st-pj').getAttribute('href')`) === '#/project/' + pj.id);
  await NOTOAST(); await pg.shot(SHOT + '/s79_3_bao_gia.png');
  await go('#/doc/' + po.id, 3200); m = await bar();
  T('PO: Đơn hàng là bước đang mở; Giao hàng mở phần của riêng PO', m[1].me && m[3].href === '#/project/' + pj.id + '/deliveries/' + po.id, m);
  await go('#/delivery/' + dv.delivery.id, 3200).catch(() => 0); m = await bar();
  T('phiếu giao: Giao hàng là bước đang mở', m[3] && m[3].me, m);
  await go('#/quote/new?project=' + pj.id, 2500);
  T('báo giá mới (chưa lưu): không hiện trạng thái đã làm sai', (await bar()).every(x => x.k !== 'quote' || x.me), await bar());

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
  T('ký thẳng: Báo giá ✓, Đơn hàng ✓', B(b, 'quote').st === 'done' && B(b, 'doc').st === 'done', b);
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
  T('điện thoại: thanh bước 1 hàng, vuốt ngang trong thanh, trang không tràn', await E(`(()=>{const b=document.getElementById('pjTabs'),r=[...b.querySelectorAll('a')].map(x=>x.getBoundingClientRect());return r.every(x=>Math.abs(x.top-r[0].top)<3)&&b.scrollWidth>b.clientWidth&&document.documentElement.scrollWidth<=392})()`));
  await NOTOAST(); await pg.shot(SHOT + '/s79_4_dien_thoai.png');

  T('Lỗi console: không có', !pg.logs.length, pg.logs);
  if (pg.logs.length) console.log('Lỗi console: ' + JSON.stringify(pg.logs));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
