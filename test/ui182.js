// Bản 182: nút chính xanh, đỏ chỉ cho xóa / lỗi; thanh nút một thứ tự; Xóa trong ⋯; một kiểu tab gạch chân; không emoji.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: process.env.SHOT_DIR ? 1.5 : 1, mobile: !!m }); await size(1366, 768);
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast,.spf').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 1800); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Nhà ga hành khách', customer_id: cu.id } })).data;
  const items = [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 24, price: 3250000 }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '10/2026/HĐMB-HATO', sign_date: '2026-12-01' }, items })).data, it = hd.items ? hd.items[0] : (await A('get', { table: 'docs', id: hd.doc.id })).data.items[0];
  const qt = (await A('save', { table: 'quotes', force: true, rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items })).data.quote;
  const dl = (await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: '2026-12-10' }, items: [{ doc_id: hd.doc.id, doc_item_id: it.id, name: it.name, unit: 'Cái', qty: 4 }] })).data;
  const su = (await A('supplierSave', { rec: { name: 'NCC Mẫu' } })).data, pu = (await A('purchaseSave', { rec: { supplier_id: su && (su.id || (su.supplier || {}).id), date: '2026-12-05' }, items: [{ project_id: pj.id, doc_id: hd.doc.id, doc_item_id: it.id, name: it.name, unit: 'Cái', qty: 4, price: 2000000 }] })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(300);
  const bar = () => E(`[...document.querySelectorAll('#acts > button:not([hidden])')].map(b=>({t:b.textContent.replace('▾','').trim(),pri:b.classList.contains('pri'),dng:b.classList.contains('dng'),bg:getComputedStyle(b).backgroundColor}))`);
  const EMO = /[\u{1F300}-\u{1FAFF}]/u, BLUE = 'rgb(11, 92, 168)';
  const pages = [['HĐ', '#/doc/' + hd.doc.id], ['Báo giá', '#/quote/' + qt.id], ['Phiếu giao', '#/delivery/' + dl.delivery.id], ['Đơn mua', '#/purchase/' + pu.purchase.id]];
  for (const [n, u] of pages) {
    await go(u); let b = await bar(); const last = b[b.length - 1] || {};
    T(n + ': Sửa ngoài cùng phải, màu xanh, không nút Xóa / Danh sách trên thanh', last.t === (n === 'Phiếu giao' ? 'Giao hàng' : 'Sửa') && last.pri && last.bg === BLUE && !b.some(x => x.dng || /^(Xóa|⟵|Danh sách)/.test(x.t)), b);
    if (n === 'Phiếu giao') { T('bản 218, phiếu nháp: Sửa đứng trước Giao hàng, là nút phụ', b[b.length - 2].t === 'Sửa' && !b[b.length - 2].pri, b); b.pop(); } const im = b.findIndex(x => x.t === '⋯'), ip = b.findIndex(x => /^In/.test(x.t)); T(n + ': In / Xuất đứng ngay trước ⋯, ⋯ ngay trước Sửa', im === b.length - 2 && (ip < 0 || ip === im - 1), b.map(x => x.t));
    await E(`[...document.querySelectorAll('#acts > button')].find(b=>b.textContent.trim()==='⋯').click()`); await sleep(100); const mn = await E(`[...document.querySelectorAll('.pop button')].map(b=>[b.textContent,b.className])`);
    T(n + ': Xóa là mục cuối của ⋯, chữ đỏ', /^Xóa /.test(mn[mn.length - 1][0]) && mn[mn.length - 1][1].startsWith('dng'), mn); if (n === 'HĐ') await pg.shot(SHOT + '/s182_1_hd_menu.png');
    await E(`document.querySelector('.pop')._close();document.getElementById('btnEdit').click()`); await sleep(300); b = await bar(); T(n + ': khi sửa có ⋯, Hủy sửa, Lưu', b.filter(x => x.t !== 'Giao hàng').slice(-3).map(x => x.t).join('|') === '⋯|Hủy sửa|Lưu', b.map(x => x.t));
    if (n === 'Đơn mua') await pg.shot(SHOT + '/s182_2_don_mua.png'); await E(`S.draftCtl&&S.draftCtl.clear();1`);
  }
  await E(`document.querySelector('#acts > button:nth-last-child(1)')&&1`); await go('#/purchase/' + pu.purchase.id); await E(`[...document.querySelectorAll('#acts > button')].find(b=>b.textContent.trim()==='⋯').click();document.querySelector('.pop button.dng').click()`); await sleep(300);
  T('Xóa trong ⋯ mở đúng hộp hỏi', /Xóa đơn mua .*\?/.test(await E(`(document.querySelector('.md .mh b')||{}).textContent||''`)));
  const tab = s => E(`(e=>{const c=getComputedStyle(e);return [c.color,c.borderBottomColor,c.borderBottomWidth,c.backgroundColor,c.fontSize].join('/')})(document.querySelector('${s}'))`);
  await go('#/doc/' + hd.doc.id); const t1 = await tab('.dtab.on'); await go('#/project/' + pj.id); const t2 = await tab('.tabs a.on'); T('tab trong HĐ và tab dự án cùng một kiểu: gạch chân xanh, nền trong', t1 === t2 && t1.startsWith(BLUE + '/' + BLUE + '/2px/rgba(0, 0, 0, 0)'), [t1, t2]); await pg.shot(SHOT + '/s182_3_du_an.png');
  const emo = []; for (const u of ['#/tasks', '#/dashboard', '#/customers', '#/projects', '#/quotes', '#/docs', '#/settles', '#/pricelist', '#/purchases', '#/imports', '#/stock', '#/config', '#/doc/' + hd.doc.id, '#/delivery/' + dl.delivery.id]) { await go(u, 900); const x = await E(`(document.body.innerText.match(/.{0,15}[\\u{1F300}-\\u{1FAFF}].{0,15}/u)||[''])[0]`); if (x) emo.push([u, x]);
    if (await E(`[...document.querySelectorAll('button.pri')].some(b=>b.offsetParent&&!b.classList.contains('del')&&getComputedStyle(b).backgroundColor!=='${BLUE}')`)) emo.push([u, 'nút chính không xanh']); }
  T('14 trang: không còn emoji, nút chính đều xanh', !emo.length, emo);
  await size(390, 800, true); await go('#/doc/' + hd.doc.id); T('điện thoại: không tràn ngang', await E(`document.documentElement.scrollWidth<=391`));
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
