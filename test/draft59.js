// Bản 59 — (1) sửa chưa Lưu: mở lại luôn là bản đã lưu, nháp chỉ nhắc; rời trang hỏi Lưu / Bỏ thay đổi / Ở lại
//          (2) giữ đăng nhập: vé Google gần hết hạn → lần bấm kế tiếp tự xin vé mới (cửa sổ tự đóng), không tải lại trang
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2600); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  const SL = `document.querySelector('table.le tbody tr input[aria-label^="SL"]')`;
  const setSL = v => E(`(()=>{const i=${SL};i.focus();i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.blur();return 1})()`);
  const btn = l => E(`(()=>{const b=[...document.querySelectorAll('#modals button')].reverse().find(b=>b.textContent.trim()===${JSON.stringify(l)});if(b)b.click();return !!b})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Phú Thịnh' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà kho Phú Thịnh', customer_id: cu.id } })).data;
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10 }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, cost: 1000000, price: 1300000 }] })).data.quote;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, vat_pct: 10, sign_date: '2026-11-20', terms: [{ name: 'Đợt 1', pct: 100, days: 30 }] }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 1300000 }] })).data.doc;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  const qhash = '#/quote/' + q.id;

  console.log('— 1. Rời trang khi chưa lưu → hỏi Lưu / Bỏ thay đổi / Ở lại');
  await go(qhash); await setSL('7'); await sleep(900);
  await E(`location.hash='#/quotes'`); await sleep(700);
  T('hiện hộp "Thay đổi chưa lưu" có 3 nút', await E(`!!document.querySelector('#leaveBox') && ['Lưu','Bỏ thay đổi','Ở lại'].every(l=>[...document.querySelectorAll('#modals button')].some(b=>b.textContent.trim()===l))`));
  T('vẫn đứng ở báo giá, SL đang sửa = 7', await E(`location.hash===${JSON.stringify(qhash)} && ${SL}.value==='7'`), await E(`location.hash`));
  await NOTOAST(); await pg.shot(SHOT + '/draft59_roi_trang.png');
  await btn('Ở lại'); await sleep(300);
  T('Ở lại → giữ nguyên phần đang sửa', await E(`!document.querySelector('#leaveBox') && ${SL}.value==='7'`));
  await E(`location.hash='#/quotes'`); await sleep(600); await btn('Bỏ thay đổi'); await sleep(2200);
  T('Bỏ thay đổi → sang danh sách, xóa nháp', await E(`location.hash==='#/quotes' && !DR.all()['quote/${q.id}']`), await E(`[location.hash,Object.keys(DR.all())]`));
  await go(qhash);
  T('mở lại → bản đã lưu (SL 2), không có dòng nhắc nháp', await E(`${SL}.value==='2' && !document.querySelector('#draftHint') && !document.querySelector('#draftOn')`), await E(`${SL}.value`));

  console.log('— 2. Không sửa gì thì rời trang bình thường');
  await E(`document.querySelector('#view h3').click()`); await sleep(300);
  await E(`location.hash='#/quotes'`); await sleep(1500);
  T('chỉ bấm chuột, không đổi dữ liệu → không hỏi', await E(`location.hash==='#/quotes' && !document.querySelector('#leaveBox')`));

  console.log('— 3. Đóng tab / máy treo: nháp giữ lại nhưng mở lại vẫn là bản đã lưu');
  await go(qhash); await setSL('9'); await sleep(900);
  T('nháp được lưu phòng sự cố', await E(`!!DR.all()['quote/${q.id}'] && DR.all()['quote/${q.id}'].data.lines[0].qty==9`));
  await E(`S.draftCtl.dead=true;S.draftCtl=null;window.__redirecting=true;location.reload()`); await sleep(5000);
  await E(`window.__redirecting=false`); await go(qhash);
  T('mở lại sau sự cố → bản đã lưu SL 2 + dòng nhắc "Có bản nháp chưa lưu"', await E(`${SL}.value==='2' && /Có bản nháp chưa lưu/.test(document.querySelector('#draftHint').textContent)`), await E(`[${SL}.value,(document.querySelector('#draftHint')||{}).textContent]`));
  await NOTOAST(); await pg.shot(SHOT + '/draft59_nhac_nhap.png');
  await E(`document.querySelector('#btnDraftOpen').click()`); await sleep(400);
  T('bấm "Mở bản nháp" → SL 9, có khung "Đang mở bản nháp"', await E(`${SL}.value==='9' && !!document.querySelector('#draftOn') && !document.querySelector('#draftHint')`));
  await E(`route()`); await sleep(2200);
  T('trang tự vẽ lại (cùng trang) → giữ phần đang sửa SL 9', await E(`${SL}.value==='9'`), await E(`${SL}.value`));
  await E(`location.hash='#/quotes'`); await sleep(600); await btn('Lưu'); await sleep(2500);
  const g = (await A('get', { table: 'quotes', id: q.id })).data;
  T('Lưu trong hộp hỏi → lưu thật (SL 9), hết nháp', g.items[0].qty == 9 && !(await E(`!!DR.all()['quote/${q.id}']`)), g.items[0].qty);
  await go(qhash); await setSL('4'); await sleep(900); await E(`S.draftCtl.dead=true;S.draftCtl=null`);
  await go('#/quotes', 1200); await go(qhash);
  await E(`document.querySelector('#btnDraftDrop').click()`); await sleep(300);
  T('bấm "Bỏ" ở dòng nhắc → xóa nháp, vẫn SL đã lưu', await E(`!DR.all()['quote/${q.id}'] && ${SL}.value==='9' && !document.querySelector('#draftHint')`));

  console.log('— 4. Danh sách "Bản nháp" → Mở tiếp vẫn đắp nháp');
  await setSL('5'); await sleep(900); await E(`S.draftCtl.dead=true;S.draftCtl=null`); await go('#/quotes', 1200);
  await E(`draftOpen(DR.all()['quote/${q.id}'])`); await sleep(2800);
  T('mở từ danh sách Bản nháp → SL 5 (nháp)', await E(`location.hash===${JSON.stringify(qhash)} && ${SL}.value==='5' && !!document.querySelector('#draftOn')`), await E(`[location.hash, ${SL} && ${SL}.value]`));
  await E(`S.draftCtl.clear();S.draftCtl=null`);

  console.log('— 5. HĐ cũng vậy; nháp quá 7 ngày tự xóa');
  await go('#/doc/' + hd.id); await setSL('3'); await sleep(900);
  await E(`location.hash='#/docs'`); await sleep(700);
  T('HĐ: rời trang khi chưa lưu → hỏi', await E(`!!document.querySelector('#leaveBox') && /#\\/doc\\//.test(location.hash)`));
  await btn('Bỏ thay đổi'); await sleep(2000);
  await go('#/doc/' + hd.id);
  T('HĐ mở lại → SL đã lưu 2', await E(`${SL}.value==='2'`));
  await E(`(()=>{const a=DR.all();a['x/old']={id:'x/old',label:'cũ',ts:Date.now()-8*864e5,data:{}};a['x/new']={id:'x/new',label:'mới',ts:Date.now()-6*864e5,data:{}};DR.save(a);return 1})()`);
  T('nháp 8 ngày tự xóa, 6 ngày còn', await E(`!DR.all()['x/old'] && !!DR.all()['x/new']`));
  await E(`DR.del('x/new')`);

  console.log('— 6. Giữ đăng nhập (giả lập thư viện Google)');
  await E(`(()=>{window.__hatoAuthTest=1;window.__gsi={n:0,opts:null};window.google={accounts:{oauth2:{initTokenClient:function(o){window.__gsi.opts=o;return{requestAccessToken:function(r){window.__gsi.n++;window.__gsi.req=r;setTimeout(function(){window.__gsi.fail?o.error_callback({type:'popup_failed_to_open'}):o.callback({access_token:'tok'+window.__gsi.n,expires_in:3599});},50);}}}}}};return 1})()`);
  await E(`HatoStore.auth.set({v:'old',exp:Date.now()+30*60000})`);
  await E(`document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await sleep(200);
  T('vé còn 30 phút → bấm không xin vé mới', await E(`window.__gsi.n===0`));
  await E(`HatoStore.auth.set({v:'old',exp:Date.now()+5*60000})`);
  await E(`document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await sleep(300);
  const a1 = await E(`({n:window.__gsi.n,prompt:window.__gsi.opts&&window.__gsi.opts.prompt,req:window.__gsi.req,tok:JSON.parse(localStorage.getItem('hato_token')||'{}').v,left:JSON.parse(localStorage.getItem('hato_token')||'{}').exp-Date.now(),hash:location.hash,saved:JSON.parse(localStorage.getItem('hato_token')||'{}').v})`);
  T('vé còn 5 phút → lần bấm kế tiếp xin vé mới, không hỏi (prompt rỗng)', a1.n === 1 && a1.prompt === '' && a1.req && a1.req.prompt === '', a1);
  T('nhận vé mới ~1 giờ, lưu lại, không tải lại trang (máy thử tự thay vé "local" khi đồng bộ)', a1.tok === 'tok1' && a1.left > 55 * 60000 && a1.saved === 'tok1' && a1.hash === '#/doc/' + hd.id, a1);
  await E(`HatoStore.auth.set({v:'',exp:0});localStorage.removeItem('hato_token');window.__gsi.fail=true`);
  await E(`document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await sleep(300);
  await E(`document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await sleep(300);
  const a2 = await E(`({n:window.__gsi.n,fail:HatoStore.auth.get().failAt>0,log:(HatoStore.meta().log||[]).slice(-3).map(x=>x.m)})`);
  T('cửa sổ Google bị chặn → ghi nhật ký tiếng Việt, 1 phút sau mới thử lại (không lặp)', a2.n === 2 && a2.fail && a2.log.some(m => /Gia hạn đăng nhập: Không mở được cửa sổ đăng nhập Google/.test(m)), a2);
  await E(`delete window.google;window.__hatoAuthTest=0;1`);
  const errs = pg.logs.filter(x => !/ERR_TUNNEL|net::|favicon/.test(x));
  T('không có lỗi console', errs.length === 0, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
