// Bản 180: giao diện chép từ HĐ khác không đè chữ khi danh sách dài; hộp Chuyển báo giá và hộp Cập nhật hỏi cân chi phí.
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
  const till = async (s, n) => { for (let i = 0; i < (n || 30); i++) { if (await E(s)) return true; await sleep(150); } return false; };
  const its = async id => (await A('get', { table: 'docs', id })).data.items.map(x => [x.name, +x.price]);
  const cu = [], pj = []; const NM = ['CÔNG TY CỔ PHẦN DỊCH VỤ KỸ THUẬT CƠ ĐIỆN MẪU A', 'CÔNG TY TNHH CƠ ĐIỆN MẪU B'];
  for (let i = 0; i < 2; i++) cu.push((await A('save', { table: 'customers', rec: { name: NM[i] } })).data);
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 10, base: 'sign' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 30, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const items = [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 24, price: 3250000 }, { name: 'Bình chữa cháy bột ABC 4kg', unit: 'Bình', qty: 120, price: 415000 }, { name: 'Cuộn vòi chữa cháy D50 20m', unit: 'Cuộn', qty: 48, price: 980000 }], VC = { name: 'Vận chuyển đến công trình', unit: 'Gói', qty: 1, price: 7000000 };
  const hd = [];
  for (let i = 0; i < 14; i++) { const k = i < 11 ? 0 : 1, p = (await A('save', { table: 'projects', rec: { name: 'Đầu tư mở rộng cảng hàng không quốc tế (khu nhà ga hành khách và công trình phụ trợ) ' + i, customer_id: cu[k].id } })).data; pj.push(p);
    hd.push((await A('save', { table: 'docs', rec: { type: 'HD', project_id: p.id, customer_id: cu[k].id, doc_no: (10 + i) + '/2026/HĐMB-HATO', sign_date: '2026-12-' + String(i + 1).padStart(2, '0'), terms, attached: [{ name: 'CO', qty: 1 }] }, items })).data.doc); }
  await E(`MEMO={};reloadLookups()`); await sleep(300);

  console.log('— Chép từ HĐ khác');
  await go('#/doc/' + hd[13].id); await E(`document.getElementById('btnEdit').click()`); await sleep(400);
  await E(`document.getElementById('btnPayCopy').scrollIntoView({block:'center'});document.getElementById('btnPayCopy').click()`); await till(`!!document.querySelector('.pc')`);
  const over = () => E(`(()=>{const r=[...document.querySelectorAll('#pcList > *')].map(x=>x.getBoundingClientRect());let n=0;for(let i=1;i<r.length;i++)if(r[i].top<r[i-1].bottom-1)n++;const inn=[...document.querySelectorAll('#pcList .qp-i')].filter(b=>b.scrollHeight>b.clientHeight+1).length;return [r.length,n,inn]})()`);
  let o = await over(); T('danh sách dài: không dòng nào đè nhau', o[0] >= 12 && o[1] === 0 && o[2] === 0, o);
  T('chọn sẵn HĐ mới nhất cùng khách, nút ghi mã HĐ', await E(`document.querySelector('#pcList .on').dataset.id`) === hd[12].id && await E(`document.getElementById('btnPcGo').textContent.trim()`) === 'Chép từ ' + hd[12].code);
  T('khách khác: 8 HĐ mới nhất, nói rõ còn HĐ', /8 HĐ mới nhất, gõ để tìm 3 HĐ còn lại/.test(await E(`document.getElementById('pcList').textContent`)));
  await sleep(350); await pg.shot(SHOT + '/s180_1_chep_hd.png');
  await E(`(()=>{const q=document.getElementById('pcQ');q.value='12/2026';q.dispatchEvent(new Event('input'));return 1})()`); await sleep(100);
  T('gõ lọc mất HĐ đang chọn → bỏ chọn, nút mờ', await E(`document.getElementById('btnPcGo').disabled&&document.querySelectorAll('#pcList .qp-i').length===1`));
  await E(`(()=>{const q=document.getElementById('pcQ');q.value='';q.dispatchEvent(new Event('input'));return 1})()`); await sleep(100);
  await size(390, 800, true); await sleep(300); o = await over(); T('điện thoại 390: không đè, không tràn ngang', o[1] === 0 && o[2] === 0 && await E(`document.querySelector('.pc').getBoundingClientRect().right<=391`), o); await size(1366, 768);
  await NOPOP(); await E(`window.onbeforeunload=null;S.draftCtl&&S.draftCtl.clear&&S.draftCtl.clear();1`);

  console.log('— Chuyển báo giá');
  const mkQ = async (it, rec) => (await A('save', { table: 'quotes', force: true, rec: Object.assign({ project_id: pj[0].id, customer_id: cu[0].id, vat_pct: 8 }, rec), items: it })).data.quote;
  const q = await mkQ(items.concat([VC])); await go('#/quote/' + q.id);
  await E(`document.querySelector('#btnQNew').click();document.querySelector('#miConvert').click();document.querySelector('#miConvert')&&document.querySelector('#miConvert').click()`); await till(`!!document.querySelector('.balask')`); await sleep(200);
  T('mở đúng 1 hộp, hỏi cân dòng "Vận chuyển đến công trình" 7.000.000', await E(`document.querySelectorAll('.md').length`) === 1 && /Vận chuyển đến công trình.*7\.000\.000 đ\. Cân vào đơn giá không/.test(await E(`document.querySelector('.balask').textContent`)));
  T('nút "Cân chi phí và tạo PO", có bảng đơn giá mới', await E(`document.getElementById('cvGo').textContent.trim()`) === 'Cân chi phí và tạo PO' && await E(`document.querySelectorAll('.balt tbody tr').length`) === 3);
  await sleep(350); await pg.shot(SHOT + '/s180_2_hoi_can.png');
  await E(`document.querySelector('.balask input[value=N]').click()`); T('chọn giữ riêng: nút đổi "Tạo PO", ẩn bảng', await E(`document.getElementById('cvGo').textContent.trim()`) === 'Tạo PO' && !await E(`!!document.querySelector('.balt')`));
  await E(`document.querySelector('.balask input[value=Y]').click();document.getElementById('cvGo').click()`); await till(`/#\\/doc\\//.test(location.hash)`); await sleep(1200);
  const did = (await E(`location.hash`)).split('/')[2]; const l1 = await its(did); T('PO: 3 dòng, không còn dòng vận chuyển, đơn giá tăng', l1.length === 3 && l1[0][1] > 3250000, l1);

  console.log('— Cập nhật theo báo giá');
  await NOPOP(); const qx = (await A('get', { table: 'quotes', id: q.id })).data; await E(`syncDocModal(${JSON.stringify(qx.quote)},${JSON.stringify(qx.linked_docs)});1`); await till(`!!document.querySelector('.syncr .balask')`);
  T('hộp Cập nhật: PO đã cân → chọn sẵn Cân', await E(`document.querySelector('.syncr .balask input[value=Y]').checked`)); await sleep(200); await sleep(350); await pg.shot(SHOT + '/s180_3_cap_nhat.png');
  await E(`document.querySelector('.syncr .pri').click()`); await sleep(2000); T('cập nhật xong đơn giá đã cân giữ nguyên', JSON.stringify(await its(did)) === JSON.stringify(l1), await its(did));

  console.log('— VAT khác mức, báo giá không có chi phí');
  const q3 = await mkQ([Object.assign({}, items[1], { vat_line: 10 }), Object.assign({}, VC, { vat_line: 8 })]); await NOPOP(); await E(`convertModal(${JSON.stringify(q3)});1`); await till(`!!document.querySelector('.balask')`);
  T('VAT 8% với hàng 10%: báo tổng có thuế tăng', /Chi phí chịu VAT 8%.*10%.*tăng/.test(await E(`(document.querySelector('.balw')||{}).textContent||''`)), await E(`document.querySelector('.balask').textContent`)); await sleep(350); await pg.shot(SHOT + '/s180_4_vat_lech.png');
  const q4 = await mkQ(items); await NOPOP(); await E(`convertModal(${JSON.stringify(q4)});1`); await till(`!!document.getElementById('cvGo')`);
  T('không có dòng chi phí: không hỏi, vẫn có lối chọn dòng cần cân', !await E(`!!document.querySelector('.balask')`) && await E(`!!document.getElementById('cvBal')`));
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
