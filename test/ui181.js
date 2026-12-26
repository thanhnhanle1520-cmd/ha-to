// Bản 181: mọi nút xóa hỏi đúng 1 bước (bong bóng ở dòng, hộp đỏ ở chứng từ), dòng trống xóa luôn, nút Hủy sửa.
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
  const cu = (await A('save', { table: 'customers', rec: { name: 'CÔNG TY CỔ PHẦN CƠ ĐIỆN MẪU A' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'Nhà ga hành khách', customer_id: cu.id } })).data;
  const items = [{ name: 'Tủ chữa cháy vách tường', unit: 'Cái', qty: 24, price: 3250000 }, { name: 'Bình chữa cháy bột ABC 4kg', unit: 'Bình', qty: 120, price: 415000 }];
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 10, base: 'sign' }, { kind: 'DOT', name: 'Theo từng đợt giao', pct: 90, days: 30, base: 'lot' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, doc_no: '10/2026/HĐMB-HATO', sign_date: '2026-12-01', terms }, items })).data.doc;
  const qt = (await A('save', { table: 'quotes', force: true, rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items })).data.quote;
  await E(`MEMO={};reloadLookups()`); await sleep(300);
  const rows = () => E(`document.querySelectorAll('#docLines .le-del').length`), ask = () => E(`(document.querySelector('.pop.ask')||{}).textContent||''`), press = k => pg.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: k === 'Escape' ? 27 : 13 });
  const edit = async () => { await E(`document.getElementById('btnEdit').click()`); await sleep(400); };

  console.log('— Xóa dòng hàng');
  await go('#/doc/' + hd.id); T('chế độ xem: không có Hủy sửa', !await E(`(b=>b&&!b.hidden)(document.getElementById('btnCancelEdit'))`)); await edit();
  T('bấm Sửa: Hủy sửa hiện, đứng ngay trước Lưu', await E(`(b=>!b.hidden&&/^Lưu/.test(b.nextElementSibling.textContent))(document.getElementById('btnCancelEdit'))`));
  await E(`(document.querySelector('#tab-lines')||[...document.querySelectorAll('.dtab')].find(b=>/Dòng hàng/.test(b.textContent))).click()`); await sleep(200);
  await E(`document.querySelectorAll('#docLines .le-del')[1].scrollIntoView({block:'center'});1`); await sleep(200); await E(`document.querySelectorAll('#docLines .le-del')[1].click()`); await sleep(350);
  T('bong bóng ghi tên dòng, chưa xóa, con trỏ ở "Không"', /Xóa dòng 2 “Bình chữa cháy bột ABC 4kg”\?/.test(await ask()) && await rows() === 2 && await E(`document.activeElement.textContent`) === 'Không', await ask());
  T('bong bóng nằm gọn trong màn hình', await E(`(r=>r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight)(document.querySelector('.pop.ask').getBoundingClientRect())`)); await pg.shot(SHOT + '/s181_1_xoa_dong.png');
  await press('Escape'); await sleep(100); T('Esc: đóng, không xóa', !await ask() && await rows() === 2);
  await E(`document.querySelectorAll('#docLines .le-del')[1].click()`); await sleep(60); await E(`document.querySelectorAll('#docLines .le-del')[1].click()`); await sleep(60); T('bấm lại chính nút đó: đóng bong bóng', !await ask());
  await E(`document.querySelectorAll('#docLines .le-del')[1].click()`); await sleep(60); await E(`document.querySelector('.pop.ask .pri').click()`); await sleep(300);
  T('Xóa dòng: còn 1 dòng, có Hoàn tác', await rows() === 1 && /Hoàn tác/.test(await E(`document.querySelector('#toasts').textContent`)));

  console.log('— Hủy sửa');
  await sleep(900); await E(`document.getElementById('btnCancelEdit').click()`); await sleep(350);
  T('có thay đổi: hỏi 1 bước, nút đỏ', await E(`document.querySelector('.md .mh b').textContent`) === 'Hủy sửa?' && await E(`document.querySelector('.md .pri.del').textContent`) === 'Bỏ thay đổi'); await pg.shot(SHOT + '/s181_2_huy_sua.png');
  await E(`document.querySelector('.md .pri.del').click()`); await sleep(1800);
  T('về chế độ xem, đủ 2 dòng, không còn nháp', await E(`document.getElementById('btnEdit').hidden`) === false && await E(`document.querySelectorAll('#docLines tbody tr [data-k=qty], #docLines tbody tr .le-no').length`) >= 2 && !await E(`!!document.getElementById('draftHint')`) && (await A('get', { table: 'docs', id: hd.id })).data.items.length === 2);
  await edit(); await E(`document.getElementById('btnCancelEdit').click()`); await sleep(1500); T('không thay đổi: về xem ngay, không hỏi', !await E(`!!document.querySelector('.md')`) && !await E(`document.getElementById('btnEdit').hidden`));

  console.log('— Đợt thanh toán, dòng trống');
  await edit(); await E(`(b=>{b.scrollIntoView({block:'center'});b.click()})(document.querySelectorAll('.pt-x')[1])`); await sleep(100);
  T('✕ bỏ đợt thanh toán: hỏi trước', /Bỏ đợt 2/.test(await ask()) && await E(`document.querySelectorAll('.pt-x').length`) === 3, await ask()); await E(`document.querySelector('.pop.ask button').click()`);
  const n0 = await rows(); await E(`[...document.querySelectorAll('#docLines button')].find(b=>/Dòng trống|dòng trống/.test(b.textContent)).click()`); await sleep(300); const n1 = await rows();
  await E(`(a=>a[a.length-1].click())(document.querySelectorAll('#docLines .le-del'))`); await sleep(200); T('dòng còn trống: xóa luôn, không hỏi', n1 === n0 + 1 && await rows() === n0 && !await ask(), [n0, n1]);
  await E(`S.draftCtl.clear();1`);

  console.log('— Xóa chứng từ');
  await go('#/doc/' + hd.id); await E(`document.getElementById('btnDocMore').click();document.getElementById('miDocDel').click()`); await sleep(350);
  const md = () => E(`(m=>({t:m.querySelector('.mh b').textContent,b:m.querySelector('.mb').textContent,n:[...m.querySelectorAll('.mf button')].map(x=>x.textContent),c:getComputedStyle(m.querySelector('.mf .pri')).backgroundColor,f:document.activeElement.textContent}))(document.querySelector('.md'))`);
  let m = await md(); T('HĐ: tiêu đề là câu hỏi, ghi mất gì, nút đỏ "Xóa <mã>", con trỏ ở Hủy', m.t.endsWith((hd.doc_no || hd.code) + '?') && /2 dòng hàng/.test(m.b) && /Không khôi phục/.test(m.b) && m.n.includes('Xóa ' + (hd.doc_no || hd.code)) && m.n.includes('Hủy') && m.c === 'rgb(185, 28, 28)' && m.f === 'Hủy', m); await pg.shot(SHOT + '/s181_3_xoa_hd.png');
  await go('#/quote/' + qt.id); await E(`quoteDelete(${JSON.stringify(qt)},[]);1`); await sleep(350); m = await md(); T('báo giá: cùng một kiểu hộp', m.t === 'Xóa báo giá ' + qt.code + '?' && m.n.includes('Xóa ' + qt.code) && m.n.includes('Hủy') && m.f === 'Hủy' && m.c === 'rgb(185, 28, 28)', m);
  await NOPOP(); await size(390, 800, true); await go('#/doc/' + hd.id); await edit(); await E(`(b=>{b.scrollIntoView({block:'center',inline:'end'});b.click()})(document.querySelector('.pt-x'))`); await sleep(300);
  T('điện thoại 390: bong bóng không tràn', await E(`(r=>r.left>=0&&r.right<=390)(document.querySelector('.pop.ask').getBoundingClientRect())`));
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
