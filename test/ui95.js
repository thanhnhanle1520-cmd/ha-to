// Bản 95: lưu trong trang soạn (phiếu giao, HĐ/PO) → quay về đúng chỗ đã mở (tab PO/HĐ, trang dự án), không ra danh sách ngoài
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button, .acts button, button')].find(b=>b.textContent.trim()==='Lưu').click()`); await sleep(2500);
    if (await E(`!![...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Vẫn lưu')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Vẫn lưu').click()`); await sleep(2500); } };
  const H = () => E('location.hash');
  // bản 206: lưu xong ở lại chứng từ (ô mờ); nút "Quay lại" trên thông báo về đúng chỗ đã mở
  const back = async () => { const stay = /^#\/(delivery|doc)\//.test(await H()) && await E(`!!(S.viewLock&&S.viewLock.locked)`); T('lưu xong ở lại chứng từ, đã khóa mờ', stay, await H()); await E(`[...document.querySelectorAll('.toast .ta')].filter(b=>b.textContent==='Quay lại').pop().click()`); await sleep(2500); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Thử 95' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Dự án thử 95', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-05', doc_no: 'PO-95' }, items: [{ name: 'Bình ABC 4kg', unit: 'Bình', qty: 10, price: 250000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-08', status: 'NHAP' }, items: [{ doc_id: po.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Bình', qty: 4 }] })).data.delivery;

  console.log('— Dự án → PO (tab Giao hàng) → phiếu giao → Lưu');
  await go('#/project/' + pj.id); await go('#/doc/' + po.id, 3000); await E(`document.querySelector('#pjTabs a[data-step="delivery"]').click()`); await sleep(2500);
  T('PO, bấm bước Giao hàng → phần giao hàng của riêng PO', await H() === '#/project/' + pj.id + '/deliveries/' + po.id, await H());
  await go('#/delivery/' + dl.id, 3000); await save(); await back();
  T('lưu phiếu giao → về lại phần giao hàng của PO', await H() === '#/project/' + pj.id + '/deliveries/' + po.id, await H());
  await go('#/project/' + pj.id); await go('#/doc/' + po.id, 3000); await save(); await back();
  T('lưu PO → về lại trang dự án (không phải chính phiếu giao)', (await H()).indexOf('#/project/' + pj.id) === 0, await H());
  console.log('— Mở phiếu giao từ trang dự án → Lưu');
  await go('#/project/' + pj.id + '/deliveries'); await go('#/delivery/' + dl.id, 3000); await save(); await back();
  T('lưu phiếu giao → về lại tab Giao hàng của dự án', await H() === '#/project/' + pj.id + '/deliveries', await H());
  console.log('— Mở thẳng (không có chỗ trước) → như cũ, về danh sách');
  await E(`S.editFrom={};S.lastList='#/deliveries'`); await go('#/delivery/' + dl.id, 3000); await E(`S.editFrom={}`); await save(); await back();
  T('không biết mở từ đâu → về danh sách phiếu giao như cũ', await H() === '#/deliveries', await H());
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|Failed to load resource|sheet bảng giá/.test(x));
  T('không có lỗi JavaScript', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); pg.close(); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
