// Bản 49: giao diện tab "Lãi" trong dự án (lãi từng văn bản, mở xem từng dòng, cảnh báo thiếu giá vốn)
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 400)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), NOPOP = () => E(`document.querySelectorAll('#modals .ov').forEach(x=>x.remove());1`), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const add = n => E(`addD(today(),${n})`);
  const L = (name, unit, qty, price, cost, cost_list, extra) => Object.assign({ name, unit, qty, price, cost, cost_list, disc_pct: 0 }, extra || {});
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Kỹ thuật và Xây dựng Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'GRAND MERCURE HỘI AN', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, vat_pct: 8, doc_no: 'HĐ-49/2026', sign_date: await add(-20), terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [
    L('Bình chữa cháy bột ABC 4kg', 'Bình', 20, 360000, 250000, 250000),
    L('Đầu báo khói quang Hochiki SLR-24', 'Cái', 12, 520000, 0, 0),
    L('Tủ chữa cháy âm tường 600×900', 'Cái', 4, 1850000, 1300000, 1200000)] })).data.doc;
  const its = (await A('get', { table: 'docs', id: hd.id })).data.items, I = n => its.find(x => x.name === n);
  const pl = (await A('save', { table: 'docs', rec: { type: 'PLHD', status: 'DA_KY', project_id: pj.id, parent_id: hd.id, sign_date: await add(-8) }, items: [L('Kệ để bình 2 bình', 'Cái', 10, 180000, 110000, 110000)] })).data.doc;
  const pli = (await A('get', { table: 'docs', id: pl.id })).data.items[0];
  const dl = (n, q) => ({ doc_id: hd.id, doc_item_id: I(n).id, name: n, unit: I(n).unit, qty: q });
  await A('save', { table: 'deliveries', rec: { project_id: pj.id, date: await add(-3), status: 'DA_GIAO' }, items: [dl('Bình chữa cháy bột ABC 4kg', 20), dl('Đầu báo khói quang Hochiki SLR-24', 6), dl('Tủ chữa cháy âm tường 600×900', 2), { doc_id: pl.id, doc_item_id: pli.id, name: pli.name, unit: 'Cái', qty: 10 }], force: true });
  await A('save', { table: 'costs', rec: { project_id: pj.id, doc_id: hd.id, date: await add(-2), type: 'Vận chuyển', amount: 450000, payer: 'HATO' } });
  await A('save', { table: 'costs', rec: { project_id: pj.id, date: await add(-2), type: 'Khác', amount: 200000, payer: 'HATO' } });
  const pp = (await A('projectProfit', { id: pj.id })).data;
  await E(`HatoStore.syncNow()`); await sleep(1200); await E(`MEMO={};location.reload()`); await sleep(5000);

  console.log('— 1. Tab Lãi');
  await E(`location.hash='#/project/${pj.id}'`); await sleep(2000);
  T('bản 101: bước Tài chính có tab con Tổng hợp, Lãi gộp, Chi phí khác, Tạm ứng, Thanh toán', (await E(`location.hash='#/project/${pj.id}/costs'`), await sleep(2000), await E(`[...document.querySelectorAll('#pjSub a')].map(x=>x.textContent).join('|')`)) === 'Tổng hợp|Lãi gộp|Chi phí khác|Tạm ứng|Thanh toán' && await E(`document.querySelector('#pjTabs a.on').dataset.step`) === 'money');
  await E(`location.hash='#/project/${pj.id}/profit'`); await sleep(2000);
  T('cảnh báo "1 dòng chưa có giá vốn"', /1 dòng chưa có giá vốn, lãi đang cao hơn thực tế/.test(await E(`(document.querySelector('.profitbox .pwarn')||{}).textContent||''`)));
  const docs = await E(`[...document.querySelectorAll('.profitbox tr.pdoc')].map(r=>r.textContent)`);
  T('2 dòng văn bản: HĐ (có nhãn thiếu giá vốn) và Phụ lục', docs.length === 2 && /HĐ-49\/2026.*1 dòng thiếu giá vốn/.test(docs[0]), docs);
  T('có dòng chi phí chung 200.000', /Chi phí chung dự án.*200\.000/.test(await E(`(document.querySelector('.profitbox tr.pcommon')||{}).textContent||''`)));
  const foot = await E(`document.querySelector('.profitbox tfoot').textContent`);
  T('dòng Tổng dự án = lợi nhuận gộp dự án', foot.includes(Number(pp.total.profit_real).toLocaleString('vi-VN')), [foot, pp.total]);
  T('số tiền HĐ khớp máy chủ', docs[0].includes(Number(pp.docs[0].profit_real).toLocaleString('vi-VN')), [docs[0], pp.docs[0].profit_real]);
  T('chi tiết dòng ẩn lúc đầu', await E(`[...document.querySelectorAll('.profitbox tr.pdet')].every(r=>r.hidden)`));
  await NOPOP(); await pg.shot(SHOT + '/s49_1_tab_lai.png');
  await E(`document.querySelector('.profitbox tr.pdoc td:nth-child(2)').click()`); await sleep(300);
  T('bấm văn bản: mở bảng từng dòng, nút aria-expanded=true', await E(`!document.querySelector('.profitbox tr.pdet').hidden&&document.querySelector('.profitbox .pbtn').getAttribute('aria-expanded')==='true'`));
  const ln = await E(`[...document.querySelector('.profitbox tr.pdet').querySelectorAll('table.plines tbody tr')].map(r=>r.className+'|'+r.dataset.src+'|'+r.textContent)`);
  T('3 dòng hàng của HĐ', ln.length === 3, ln);
  T('Đầu báo: tô vàng, nhãn "Chưa có giá vốn"', ln.some(x => /^q-warn\|none\|Đầu báo.*Chưa có giá vốn/.test(x)), ln);
  T('Tủ: nguồn "Nhập tay" (1.300.000 khác bảng giá)', ln.some(x => /\|manual\|Tủ.*1\.300\.000.*Nhập tay/.test(x)), ln);
  T('Bình: nguồn "Bảng giá", lãi 20 × 110.000 = 2.200.000', ln.some(x => /\|list\|Bình.*Bảng giá.*2\.200\.000$/.test(x)), ln);
  T('link mở văn bản', await E(`!!document.querySelector('.profitbox tr.pdoc a[href="#/doc/${hd.id}"]')`));
  await pg.shot(SHOT + '/s49_2_lai_tung_dong.png');
  await E(`document.querySelector('.profitbox .pbtn').click()`); await sleep(200);
  T('bấm lại: đóng', await E(`document.querySelector('.profitbox tr.pdet').hidden`));

  console.log('— 2. Quyền, dự án trống');
  T('không xem được chi phí → không có tab Lãi', (await E(`S.perms.canCost=false;route();1`), await sleep(1500), !(await E(`[...document.querySelectorAll('#view .tabs a, #pjSub a')].some(x=>/^Lãi/.test(x.textContent))`))));
  await E(`S.perms.canCost=true;1`);
  const p0 = (await A('save', { table: 'projects', rec: { name: 'Dự án trống', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  await E(`MEMO={};location.hash='#/project/${p0.id}/profit'`); await sleep(1800);
  T('dự án chưa có văn bản: thông báo, không lỗi', /Chưa có văn bản nào/.test(await E(`document.querySelector('.profitbox').textContent`)));

  console.log('— 3. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await E(`location.hash='#/project/${pj.id}/profit'`); await sleep(2000);
  T('không tràn ngang cả trang (bảng cuộn trong khung)', await E(`document.documentElement.scrollWidth<=window.innerWidth+2`), await E(`[document.documentElement.scrollWidth,window.innerWidth]`));
  await NOPOP(); await E(`document.querySelector('.profitbox').scrollIntoView();1`); await sleep(300); await pg.shot(SHOT + '/s49_3_dien_thoai.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
