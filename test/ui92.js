// Bản 92–94: menu trái gọn (Giao/Xuất xưởng/Bảo hành/Chi phí/Tạm ứng/Thanh toán vào qua tab PO/HĐ); tab ít cột thì hẹp;
// phiếu giao gọn (nguồn hàng gập khi đủ, ẩn cột Quy cách khi trống); chứng từ kèm theo thêm mới lấy số bản Bên B giữ. Không đổi cấu trúc dữ liệu.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};if(location.hash===${JSON.stringify(hs)})route();else location.hash=${JSON.stringify(hs)}`); await sleep(600);
    if (await E(`!!document.getElementById('leaveBox')`)) { await E(`[...document.querySelectorAll('#modals .ov button')].find(b=>b.textContent.trim()==='Bỏ thay đổi').click()`); }
    await sleep(w || 2800); };

  console.log('— 92. Menu trái');
  const keys = await E(`[...document.querySelectorAll('#nav a[data-k]')].map(a=>a.dataset.k)`);
  T('menu không còn Giao hàng, Xuất xưởng, Bảo hành, Chi phí dự án, Tạm ứng, Thanh toán', !['deliveries', 'certs', 'warranties', 'costs', 'advances', 'payments'].some(k => keys.includes(k)), keys);
  T('menu vẫn có Kho, HĐ/PO, Mua hàng, Tờ khai', ['stock', 'docs', 'purchases', 'imports'].every(k => keys.includes(k)), keys);
  T('nhóm "Tài chính" bỏ, nhóm Kho còn', await E(`(()=>{const g=[...document.querySelectorAll('#nav .grp')].map(e=>e.textContent);return !g.includes('Tài chính')&&g.includes('Kho')})()`));

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Thử Bản 92' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy thử 92', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-05', doc_no: 'PO-92', attached: [{ name: 'Biên bản giao hàng', qty: 6, form: 'Bản gốc' }] },
    items: [{ name: 'Bảng nội quy PCCC', unit: 'Cái', qty: 41, price: 265000, vat_line: 8 }, { name: 'Bảng tiêu lệnh PCCC', unit: 'Cái', qty: 41, price: 65000, vat_line: 8 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-08', status: 'DA_GIAO', copies: 10, copies_a: 2, copies_b: 8 }, items: its.map(x => ({ doc_id: po.id, doc_item_id: x.id, name: x.name, unit: x.unit, qty: 41 })) })).data.delivery;

  console.log('— 92. Phiếu giao, chi phí, thu tiền vẫn mở được bằng đường dẫn; menu sáng mục HĐ/PO');
  for (const hs of ['#/deliveries', '#/costs', '#/payments', '#/advances', '#/certs', '#/warranties']) { await go(hs, 1500); T(hs + ' vẫn mở được, menu sáng HĐ/PO', await E(`!!document.querySelector('#view').children.length && (document.querySelector('#nav a.on')||{}).dataset?.k==='docs'`), hs); }

  console.log('— 93. Tab ít cột thì hẹp');
  await go('#/doc/' + po.id + '/giao'); await SUA();
  const wGiao = await E(`document.getElementById('pane-giao').getBoundingClientRect().width`), wLines = await E(`document.getElementById('pane-lines').style.maxWidth`);
  T('tab Giao hàng & hồ sơ rộng tối đa 1100px (màn 1600px)', wGiao <= 1100 && wGiao > 600, wGiao);
  T('tab Dòng hàng không giới hạn rộng', wLines === '', wLines);
  await E(`document.querySelectorAll('details.fold').forEach(d=>d.open=true)`); await sleep(300);
  await E(`(document.querySelector('#docTabs .dtab[data-k="info"]')||{click(){}}).click()`); await sleep(300);
  const at = await E(`(()=>{const t=document.querySelector('#pane-info #attFold table.le-fit');if(!t)return null;const i=t.querySelector('tbody input');return {tw:t.getBoundingClientRect().width,iw:i.getBoundingClientRect().width,cw:i.closest('td').getBoundingClientRect().width}})()`);
  T('bảng Chứng từ kèm theo co theo cột (< 950px), ô nhập lấp đầy ô bảng', at && at.tw < 950 && at.iw >= at.cw - 8, at);
  for (const k of ['costs', 'money']) { await go('#/doc/' + po.id + '/' + k, 2000); const w = await E(`document.getElementById('pane-${k}').getBoundingClientRect().width`); const mx = 1280;      // bản 152: Chi phí 1000 → 1280 (bảng không tràn ngang)
 T('tab ' + k + ' rộng tối đa ' + mx + 'px (bản 96: Điều khoản thanh toán 1280)', w <= mx && w > 500, w); }

  console.log('— 94. Phiếu giao gọn');
  await go('#/delivery/' + dl.id, 3500); await SUA();
  T('ẩn cột Quy cách khi các dòng trống, có nút "+ Cột Quy cách"', await E(`![...document.querySelectorAll('#dlLines table.le thead th')].some(t=>/Quy cách/.test(t.textContent)) && !!document.getElementById('btnShowSpec')`));
  await E(`document.getElementById('btnShowSpec').click()`); await sleep(300);
  T('bấm "+ Cột Quy cách" → cột hiện lại, nút mất', await E(`[...document.querySelectorAll('#dlLines table.le thead th')].some(t=>/Quy cách/.test(t.textContent)) && !document.getElementById('btnShowSpec')`));
  const s1 = await E(`(()=>{const d=document.querySelector('#dlSupply details');return d?{open:d.open,h:d.querySelector('summary').textContent,n:[...d.querySelectorAll('tbody tr')].filter(r=>!r.hidden).length}:null})()`);
  T('chưa có nguồn: khối nguồn hàng TỰ MỞ, báo "2/2 dòng chưa có nguồn", chỉ liệt kê dòng thiếu', s1 && s1.open && /2 dòng chưa có nguồn/.test(s1.h) && s1.n === 2, s1);
  const ncc = (await A('supplierSave', { rec: { name: 'NCC thử 92' } })).data;
  const pu = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-06', vat_pct: 8, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: po.id, doc_item_id: its[0].id, name: its[0].name, unit: 'Cái', qty: 41, price: 200000 }] })).data;
  const pid = (pu.purchase || pu).id, pit = (await A('purchaseGet', { id: pid })).data.items[0];
  await A('receiptSave', { rec: { purchase_id: pid, date: '2026-12-07' }, items: [{ purchase_item_id: pit.id, qty: 41 }] });
  await go('#/delivery/' + dl.id, 3500); await SUA();
  const s2 = await E(`(()=>{const d=document.querySelector('#dlSupply details');return {open:d.open,h:d.querySelector('summary').textContent,n:[...d.querySelectorAll('tbody tr')].filter(r=>!r.hidden).length}})()`);
  T('1 dòng thiếu: mở, chỉ liệt kê 1 dòng thiếu', s2.open && /1 dòng chưa có nguồn/.test(s2.h) && s2.n === 1, s2);
  await E(`document.getElementById('btnSupAll').click()`); await sleep(200);
  T('bấm "Xem cả 1 dòng đủ nguồn" → hiện đủ 2 dòng', await E(`[...document.querySelectorAll('#dlSupply tbody tr')].filter(r=>!r.hidden).length`) === 2);
  const pu2 = (await A('purchaseSave', { rec: { supplier_id: ncc.id, order_date: '2026-12-06', vat_pct: 8, status: 'DA_DAT' }, items: [{ project_id: pj.id, doc_id: po.id, doc_item_id: its[1].id, name: its[1].name, unit: 'Cái', qty: 41, price: 50000 }] })).data;
  const pid2 = (pu2.purchase || pu2).id, pit2 = (await A('purchaseGet', { id: pid2 })).data.items[0];
  await A('receiptSave', { rec: { purchase_id: pid2, date: '2026-12-07' }, items: [{ purchase_item_id: pit2.id, qty: 41 }] });
  await go('#/delivery/' + dl.id, 3500); await SUA();
  const s3 = await E(`(()=>{const d=document.querySelector('#dlSupply details');return {open:d.open,h:d.querySelector('summary').textContent,n:[...d.querySelectorAll('tbody tr')].filter(r=>!r.hidden).length}})()`);
  T('đủ nguồn: gập thành 1 dòng "✓ 2/2 dòng có nguồn hàng", bấm mở xem đủ 2 dòng', !s3.open && /2\/2 dòng có nguồn hàng/.test(s3.h) && s3.n === 2, s3);

  console.log('— 94. Ô chỉ nhập số / ngày thì gọn');
  await E(`document.querySelector('#dlPrint details').open=true`); await sleep(200);
  const wc = await E(`['copies','copies_a','copies_b'].map(k=>{const l=[...document.querySelectorAll('#dlPrint label')].find(x=>x.classList.contains('f-num')&&x.querySelector('input')&&x.textContent.includes(k==='copies'?'lập thành':k==='copies_a'?'Bên A':'Bên B'));return l?Math.round(l.querySelector('input').getBoundingClientRect().width):0})`);
  T('ô Biên bản lập thành / Bên A / Bên B rộng ≤ 110px', wc.every(w => w > 40 && w <= 110), wc);
  const wd = await E(`Math.max(...[...document.querySelectorAll('#dlHead label.f-date>input')].filter(i=>i.offsetParent).map(i=>i.getBoundingClientRect().width))`);
  T('ô Ngày giao rộng ≤ 150px', wd > 60 && wd <= 150, wd);
  console.log('— 94. Số bản chứng từ kèm theo');
  await E(`document.querySelector('#dlPrint details').open=true;document.getElementById('attCard').open=true`); await sleep(200);
  const addRow = () => E(`[...document.querySelectorAll('#attCard button')].find(b=>/Thêm dòng/.test(b.textContent)).click()`);
  const qtys = () => E(`[...document.querySelectorAll('#attCard tbody tr')].map(t=>t.querySelectorAll('input')[1].value)`);
  await addRow(); await sleep(200);
  T('thêm dòng → số bản = Bên B giữ (8)', JSON.stringify(await qtys()) === '["8"]', await qtys());
  await E(`(()=>{const i=document.querySelector('[data-k="copies_b"]')||document.querySelector('#dlPrint input[name="copies_b"]');return i})()`);
  const setB = v => E(`(()=>{const l=[...document.querySelectorAll('#dlPrint label')].find(x=>/Bên B giữ/.test(x.textContent));const i=l.querySelector('input')||document.getElementById(l.htmlFor);i.value='${v}';i.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  await E(`(()=>{const r=document.querySelector('#attCard tbody tr');const i=r.querySelectorAll('input');i[0].value='Biên bản giao hàng';i[0].dispatchEvent(new Event('input'));})()`);
  await addRow(); await sleep(200);
  await E(`(()=>{const r=document.querySelectorAll('#attCard tbody tr')[1];const i=r.querySelectorAll('input')[1];i.value='3';i.dispatchEvent(new Event('input'));})()`);
  await setB(6); await sleep(300);
  T('đổi Bên B giữ 8 → 6: dòng đang 8 đổi thành 6, dòng gõ tay 3 giữ nguyên', JSON.stringify(await qtys()) === '["6","3"]', await qtys());
  await addRow(); await sleep(200);
  T('thêm dòng sau khi đổi → 6', (await qtys())[2] === '6', await qtys());
  await setB(''); await sleep(200); await addRow(); await sleep(200);
  T('Bên B trống → dòng mới lấy theo dòng trên (6)', (await qtys())[3] === '6', await qtys());

  console.log('— 94. Chứng từ trong PO: thêm dòng lấy theo dòng trên');
  await go('#/doc/' + po.id); await SUA();      // bản 159: chứng từ ở Thông tin chung
  await E(`[...document.querySelectorAll('#attFold button')].find(b=>/Thêm dòng/.test(b.textContent)).click()`); await sleep(200);
  const pq = await E(`[...document.querySelectorAll('#attFold table.le-fit tbody tr')].map(t=>t.querySelectorAll('input')[1].value)`);
  T('PO có dòng 6 bản → dòng thêm mới = 6', JSON.stringify(pq) === '["6","6"]', pq);

  const errs = pg.logs.filter(x => !/ERR_TUNNEL|Failed to load resource|sheet bảng giá/.test(x));
  T('không có lỗi JavaScript', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); pg.close(); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
