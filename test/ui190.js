// Bản 190: dọn giao diện — đầu trang dự án một khối, tab một nhãn vàng nói rõ thiếu gì, một số % giao, "Chưa đủ giá vốn" thay lãi ảo, màu + cỡ nút / ô thống nhất.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`), t = s => E(`(e=>e?e.textContent:'')(document.querySelector(${JSON.stringify(s)}))`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const size = (w, h, m) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: process.env.SHOT_DIR ? 1.5 : 1, mobile: !!m }); await size(1366, 800);
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast,.spf').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2000); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A', tax_code: '0312345678', address: '12 Lê Lợi' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Chung cư mẫu CH-03', customer_id: cu.id } })).data;
  const its = [{ name: 'Tủ chữa cháy vách tường', model: 'HT-1200', unit: 'Cái', qty: 100, price: 2000000, cost: 1500000 }, { name: 'Cuộn vòi chữa cháy D50 20m', model: 'D50-20', unit: 'Cuộn', qty: 50, price: 1000000, cost: 0 }, { name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 10, price: 500000, cost: 300000 }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '15/2026/HĐ', sign_date: '2026-12-01', vat_pct: 10 }, items: its })).data.doc, hi = (await A('get', { table: 'docs', id: hd.id })).data.items;
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, parent_id: hd.id, doc_no: 'PO-A', sign_date: '2026-12-03', vat_pct: 10 }, items: [Object.assign({}, its[0], { qty: 80 }), its[1], its[2]] })).data.doc, pi = (await A('get', { table: 'docs', id: po.id })).data.items;
  const giao = (qs, d) => A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: d, status: 'DA_GIAO' }, items: qs.map((q, i) => q ? { doc_id: po.id, doc_item_id: pi[i].id, name: pi[i].name, unit: pi[i].unit, qty: q } : null).filter(Boolean) });
  await giao([30, 20, 10], '2026-12-10'); await E(`MEMO={};reloadLookups()`); await sleep(400);

  console.log('— 1. Đầu trang dự án');
  await go('#/project/' + pj.id, 2600);
  T('một khối: không còn dải số cũ, không còn thẻ Tài chính', await E(`!!document.getElementById('pjHead')&&!document.getElementById('kpibar')&&!/Tài chính dự án|Liên kết HĐ/.test(document.getElementById('view').textContent)`));
  const row = await E(`[...document.querySelectorAll('#pjFin tr')].map(r=>[...r.children].map(c=>c.textContent))`);
  T('bảng 2 dòng Chưa VAT / Có VAT đúng số', row[1][1] === '215.000.000' && row[1][2] === '85.000.000' && row[2][1] === '236.500.000' && row[2][2] === '93.500.000' && row[2][4] === '93.500.000', row);
  T('mỗi số lớn chỉ hiện một lần ở đầu trang', (await E(`document.getElementById('pjHead').textContent.split('215.000.000').length-1`)) <= 2);
  T('có dòng chưa có giá vốn → "Chưa đủ giá vốn", không hiện lãi', /Chưa đủ giá vốn/.test(row[1][5]) && /Chưa đủ giá vốn/.test(row[1][6]) && !/%/.test(row[1][5]), row[1]);
  T('dòng HĐ – PO: gốc, PO, chưa ra PO', /HĐ gốc 255\.000\.000 · PO 215\.000\.000 · chưa ra PO 40\.000\.000/.test(await t('.pjh-lk')), await t('.pjh-lk'));
  T('thẻ trống tự ẩn, bỏ chữ "Chưa có."', !(await E(`/Chưa có\\./.test(document.getElementById('view').textContent)`)));
  T('tên khách hiện đúng 1 lần', await E(`document.getElementById('view').innerText.split(${JSON.stringify(cu.name)}).length-1`) === 1);
  T('đúng 1 nút xanh: + Phiếu giao hàng', await E(`[...document.querySelectorAll('button.pri')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).join('|')`) === '+ Phiếu giao hàng' || /^\+? ?Phiếu giao hàng$/.test(await E(`[...document.querySelectorAll('button.pri')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).join('|')`)), await E(`[...document.querySelectorAll('button.pri')].filter(b=>b.offsetParent).map(b=>b.textContent.trim())`));
  T('bước Giao hàng đang làm, chú thích ghi 40%', await E(`document.querySelector('[data-step=delivery]').classList.contains('st-part')`) && / 40%\)$/.test(await E(`document.querySelector('[data-step=delivery]').title`)), await t('[data-step=delivery]'));
  await pg.shot(SHOT + '/s190_1_du_an.png');
  await go('#/project/' + pj.id + '/deliveries'); T('tab Giao hàng của dự án: chỉ 1 nút xanh', await E(`[...document.querySelectorAll('#view button.pri,#acts button.pri')].filter(b=>b.offsetParent).length`) <= 1, await E(`[...document.querySelectorAll('button.pri')].filter(b=>b.offsetParent).map(b=>b.textContent)`));

  console.log('— 2. Trang HĐ / PO');
  await go('#/doc/' + po.id, 3000);
  T('tiêu đề không lặp "PO PO…"', await t('#title') === (po.doc_no || po.code), await t('#title'));
  T('bỏ chấm đỏ trên tab', await E(`[...document.querySelectorAll('#docTabs .dtab')].every(b=>getComputedStyle(b,'::before').content==='none')`));
  const stt = () => E(`(e=>({n:e.textContent,need:e.classList.contains('need'),bg:getComputedStyle(e).backgroundColor}))(document.getElementById('scpState'))`);
  await go('#/doc/' + po.id + '/buy', 3000); let K = await stt(); T('bước Mua hàng của PO: "Thiếu giá vốn 1 dòng"', K.n === 'Thiếu giá vốn 1 dòng' && K.need, K);
  await go('#/doc/' + po.id + '/giao', 3000); K = await stt(); T('bước Giao hàng của PO: nhãn vàng nói rõ thiếu gì', K.need && /^Thiếu .* 1 đợt$/.test(K.n) && K.bg === 'rgb(254, 243, 199)', K);
  const rep = await t('#docReport'); T('báo cáo giao: % giao một số ở tiêu đề bảng', /đã giao 40% theo/.test(rep), rep.slice(0, 300));
  T('dòng đã giao đủ không còn nút "Không giao…"', await E(`[...document.querySelectorAll('#repDelivT tbody tr')].map(r=>!!r.querySelector('.btnSkip')).join()`) === 'true,true,false', await E(`[...document.querySelectorAll('#repDelivT tbody tr')].map(r=>!!r.querySelector('.btnSkip')).join()`));
  await go('#/doc/' + po.id + '/report', 3000); T('báo cáo: ô Đã giao cùng số 40%', /Đã giao40%/.test(await t('#docReport')), (await t('#docReport')).slice(0, 300));
  T('báo cáo: Lãi gộp ghi "Chưa đủ giá vốn"', /Chưa đủ giá vốn/.test(await t('#pkProf')) && !/%/.test(await t('#pkProf .v')), await t('#pkProf'));
  await pg.shot(SHOT + '/s190_2_bao_cao_po.png');
  await go('#/doc/' + hd.id, 3000); T('chú thích bước Giao hàng trên HĐ là số của dự án', /40%/.test(await E(`document.querySelector('#pjTabs [data-step=delivery]').title`)), await E(`document.querySelector('#pjTabs [data-step=delivery]').title`));
  T('đang xem HĐ: ẩn khối Hồ sơ tạm ứng trống và câu hướng dẫn', await E(`!(e=>e&&e.offsetParent)(document.getElementById('advDocs'))&&![...document.querySelectorAll('.vl-tip')].some(e=>e.offsetParent)`));
  await pg.shot(SHOT + '/s190_3_hd_xem.png');
  await E(`document.getElementById('btnEdit').click()`); await sleep(500); T('bấm Sửa: hiện lại đủ để nhập', await E(`!!document.getElementById('advDocs').offsetParent`)); await pg.shot(SHOT + '/s190_4_hd_sua.png');

  console.log('— 3. Đủ giá vốn thì hiện lãi');
  await E(`S.draftCtl&&S.draftCtl.clear();1`);
  await A('save', { table: 'docs', rec: po, items: pi.map(x => Object.assign({}, x, { cost: x.cost || 700000 })) }); await go('#/project/' + pj.id, 2600);
  const r2 = await E(`[...document.querySelectorAll('#pjFin tr')].map(r=>[...r.children].map(c=>c.textContent))`);
  T('lãi gộp = 85.000.000 − 45.000.000 − 14.000.000 − 3.000.000 = 23.000.000 (27,1%)', r2[1][5] === '23.000.000 (27,1%)', r2[1]);

  console.log('— 4. Cỡ nút, ô nhập');
  const H = {}; const mea = async (tag) => { const r = await E(`(()=>{const o={};[...document.querySelectorAll('#acts button,#view button,#view input,#view select,#modals button,#modals input,#modals select')].filter(e=>e.offsetParent&&!/^(checkbox|radio|file|hidden)$/.test(e.type)).forEach(e=>{const k=e.tagName==='BUTTON'?'B':'I',h=Math.round(e.getBoundingClientRect().height),c=k+h;(o[c]=o[c]||{n:0,s:{}}).n++;o[c].s[(e.closest('table')?'T:':'')+(e.className||e.id||e.textContent.slice(0,12))]=1});return o})()`); for (const k in r) { H[k] = H[k] || {}; Object.keys(r[k].s).forEach(s => H[k][s] = tag); } };
  for (const u of ['#/docs', '#/tasks', '#/config', '#/stock', '#/doc/' + hd.id, '#/doc/' + hd.id + '/giao', '#/doc/' + hd.id + '/costs', '#/quote/new?project=' + pj.id, '#/delivery/new?project=' + pj.id, '#/purchase/new']) { await go(u, 1500); await E(`(b=>b&&!b.hidden&&b.click())(document.getElementById('btnEdit'))`); await sleep(250); await mea(u); await E(`S.draftCtl&&S.draftCtl.clear();1`); }
  const ic = /^(T:)?(qtog|spf-b|linkbtn|le-grip|✕|le-del|dtab|ss-sel)/, odd = Object.keys(H).filter(k => !/^[BI](26|28)$/.test(k)).map(k => [k, Object.keys(H[k]).filter(x => !ic.test(x))]).filter(x => x[1].length);
  T('10 màn: nút và ô nhập chỉ còn 2 cỡ 28 và 26 px (bản 216) (trừ biểu tượng nhỏ trong ô, tab)', !odd.length, odd);
  if (process.env.MEASURE) for (const k of Object.keys(H).sort()) console.log(k, JSON.stringify(H[k]).slice(0, 1500));
  await size(390, 844, true); await go('#/project/' + pj.id, 2500); T('điện thoại: không tràn ngang', await E(`document.documentElement.scrollWidth<=391`)); await pg.shot(SHOT + '/s190_5_dien_thoai.png');
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
