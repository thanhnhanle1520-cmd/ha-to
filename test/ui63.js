// Bản 63 — giao diện: bảng giao hàng theo hạng mục HĐ (nhiều PO), nối tay dòng PO cũ, Xuất Excel, nút "Tạo PO" từ HĐ
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 600)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const add = n => E(`addD(today(),${n})`), go = async (hs, w) => { await E(`MEMO={};location.hash=${JSON.stringify(hs)}`); await sleep(w || 2400); };
  const NOTOAST = () => E(`document.querySelectorAll('.toast').forEach(x=>x.remove());1`);
  const FI = l => `([...document.querySelectorAll('#view label')].find(x=>x.querySelector('.fl')&&x.querySelector('.fl').textContent.trim()===${JSON.stringify(l)})||{querySelector:()=>({})}).querySelector('input,select,textarea')`;
  const B = await build(A, add);
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);

  console.log('— 1. Tab Giao hàng của dự án: bảng theo hạng mục HĐ');
  await go('#/project/' + B.pj.id + '/deliveries', 3000);
  const head = await E(`[...document.querySelectorAll('.hdit-t thead tr:last-child th')].map(t=>t.textContent)`);
  T('cột tổng hợp trước: SL HĐ · Đã ra PO · Chưa ra PO · Đã giao · Còn lại so với PO / HĐ; sau đó PO-001..003 và 3 đợt giao',
    head.length === 14 && head.slice(2, 8).join('|') === 'SL HĐ|Đã ra PO|Chưa ra PO|Đã giao|Còn lại so với PO|Còn lại so với HĐ' && /^PO-001/.test(head[8]) && /^PO-003/.test(head[10]) && /^Giao/.test(head[11]) && /nháp/.test(head[13]), head);
  T('dòng nhóm cột "Theo PO" / "Theo đợt giao"', await E(`[...document.querySelectorAll('.hdit-t thead tr:first-child th.grp')].map(t=>t.textContent+':'+t.colSpan).join()`) === 'Theo PO:3,Theo đợt giao:3');
  const rowB = await E(`[...document.querySelectorAll('.hdit-t tbody tr')].map(t=>[...t.children].map(x=>x.textContent)).find(r=>/^Bình chữa cháy/.test(r[0]))`);
  T('dòng Bình: HĐ 100 · đã ra PO 70 · chưa ra 30 · đã giao 50 · còn 20 / 50 · PO 30, 40 · giao 20, 30 · ghi "tự khớp"', rowB && rowB.slice(2, 8).join() === '100,70,30,50,20,50' && rowB[8] === '30' && rowB[9] === '40' && rowB[11] === '20' && rowB[12] === '30' && /tự khớp/.test(rowB[0]), rowB);
  const rowD = await E(`[...document.querySelectorAll('.hdit-t tbody tr')].map(t=>[...t.children].map(x=>x.textContent)).find(r=>/dự phòng/.test(r[0]))`);
  T('hạng mục chưa có PO: ô "Còn lại so với PO" ghi "chưa có PO"', rowD && rowD[6] === 'chưa có PO' && rowD[7] === '2', rowD);
  T('khung "2 dòng PO thuộc HĐ chưa khớp hạng mục" có ô chọn cho từng dòng', await E(`(()=>{const b=document.querySelector('.hdit .loose');return !!b&&/2 dòng PO thuộc HĐ chưa khớp hạng mục/.test(b.textContent)&&b.querySelectorAll('select').length===2})()`));
  T('bảng cũ từng HĐ / PO nằm trong mục thu gọn', await E(`!!document.querySelector('details.olddocs') && !document.querySelector('details.olddocs').open && document.querySelectorAll('details.olddocs table').length===5`));
  T('có nút Xuất Excel và "+ PO từ HĐ này"', await E(`!!document.querySelector('.btnHdXls') && !!document.querySelector('.btnPoNew')`));
  await NOTOAST(); await E(`document.querySelector('.hdit').scrollIntoView({block:'center'})`); await sleep(300);
  await pg.shot(SHOT + '/s63_1_theo_hang_muc.png');

  console.log('— 2. Xuất Excel');
  await E(`window.__x=null; XlsxWrite.__d=XlsxWrite.download; XlsxWrite.download=function(n,s){window.__x={n:n,s:s}}; document.querySelector('.btnHdXls').click(); XlsxWrite.download=XlsxWrite.__d; 1`);
  const X = await E(`window.__x`);
  T('file Giao_hang_<mã HĐ>_<ngày>.xlsx, dòng tiêu đề + cột giống bảng', X && /^Giao_hang_HD.*\.xlsx$/.test(X.n) && /THỐNG KÊ GIAO HÀNG/.test(X.s[0].rows[0][0]) && X.s[0].rows[1].slice(6, 9).join('|') === 'Đã giao|Còn lại so với PO|Còn lại so với HĐ', X && [X.n, X.s[0].rows.slice(0, 2)]);
  const xb = X && X.s[0].rows.find(r => /^Bình chữa cháy/.test(r[0]));
  T('Excel dòng Bình là số (không phải chữ): 100, 70, 30, 50, 20, 50, PO 30, 40', xb && xb.slice(3, 9).every(v => typeof v === 'number') && xb.slice(3, 11).join() === '100,70,30,50,20,50,30,40', xb);

  console.log('— 3. Nối tay dòng PO chưa khớp');
  const tgt = await E(`(()=>{const ss=[...document.querySelectorAll('.hdit .loose select')];const a=ss.find(s=>/quang/.test(s.getAttribute('aria-label')||s.closest('.loose-r').textContent));const b=ss.find(s=>s!==a);
    const o=[...a.options].find(o=>/^Đầu báo khói · |^Đầu báo khói \\(/.test(o.textContent));a.value=o?o.value:'';b.value='-';return [a.value,[...a.options].map(o=>o.textContent).slice(0,3)]})()`);
  T('ô chọn của "Đầu báo khói quang" đưa 2 hạng mục cùng mã lên đầu', tgt[0] && /Đầu báo khói/.test(tgt[1][1]) && /Đầu báo khói/.test(tgt[1][2]), tgt);
  await E(`document.querySelector('#btnPoLink').click()`); await sleep(2800);
  T('bấm Nối: hết khung chưa nối, Đầu báo khói nhận 4 ở cột PO-002, ghi chú "không thuộc hạng mục HĐ"', await E(`(()=>{const r=[...document.querySelectorAll('.hdit-t tbody tr')].map(t=>[...t.children].map(x=>x.textContent)).find(r=>/^Đầu báo khói/.test(r[0])&&!/dự phòng/.test(r[0]));
    return !document.querySelector('.hdit .loose') && r && r[9]==='4' && /không thuộc hạng mục HĐ: Hàng lạ/.test(document.querySelector('.hdit').textContent)})()`));

  console.log('— 4. Nút "Tạo PO" trên HĐ → PO mới, SL điền sẵn phần chưa ra PO');
  await go('#/doc/' + B.hd.id, 2800);
  T('trang HĐ có nút "Tạo PO"', await E(`(()=>{const m=document.getElementById('btnDocMore');if(!m)return false;m.click();const r=!!document.getElementById('miPoFromHd');m.click();return r})()`));
  await E(`(document.getElementById('btnDocMore').click(),document.getElementById('miPoFromHd').click())`); await sleep(3500);
  T('mở trang Tạo PO thuộc đúng HĐ', await E(`/doc\\/new\\?project=.*type=PO&parent=/.test(location.hash) && /Tạo PO/.test(document.querySelector('#title').textContent)`), await E(`location.hash`));
  const pk = await E(`(()=>{const b=document.querySelector('details.pobox');return {open:b&&b.open,sum:b&&b.querySelector('summary').textContent,rows:b?[...b.querySelectorAll('tbody tr')].map(t=>[t.children[1].textContent,t.children[4].textContent,t.children[6].textContent,(t.querySelector('input[data-num],input[type=number]')||{}).value]):[]}})()`);
  const pr = n => pk.rows.find(r => r[0].indexOf(n) === 0) || [];
  T('"Lấy dòng hàng từ HĐ" mở sẵn, có cả dòng mới của Phụ lục (Kệ để bình)', pk.open && pk.rows.length === 6 && !!pr('Kệ để bình').length, pk);
  T('Bình: đã ở PO khác 70 (tính cả PO cũ tự khớp), còn lại 30, ô "Đưa vào PO" điền 30', pr('Bình chữa cháy')[1] === '70' && pr('Bình chữa cháy')[2] === '30' && String(pr('Bình chữa cháy')[3]).replace(/\./g, '') === '30', pr('Bình chữa cháy'));
  T('Kệ để bình: đã ở PO 10, còn 20; Đầu báo khói (đã nối tay 4) còn 6', pr('Kệ để bình')[1] === '10' && pr('Kệ để bình')[2] === '20' && pr('Đầu báo khói · ').length === 0 && pk.rows.some(r => /^Đầu báo khói$/.test(r[0]) && r[2] === '6'), pk.rows);
  await NOTOAST(); await E(`document.querySelector('details.pobox').scrollIntoView({block:'start'})`); await sleep(300);
  await pg.shot(SHOT + '/s63_2_tao_po_tu_hd.png');
  await E(`[...document.querySelectorAll('details.pobox button')].find(b=>/Đưa dòng đã chọn/.test(b.textContent)).click()`); await sleep(1200);
  await E(`(()=>{const i=${FI('Số PO')};i.value='PO-006';i.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Lưu').click()`); await sleep(3000);
  const st = (await A('deliveryStats', { project_id: B.pj.id })).data.by_hd[0], R = n => st.rows.find(r => r.name === n);
  T('lưu PO-006: mọi hạng mục "chưa ra PO" về 0, dòng PO mới nối thẳng (không phải tự khớp)', st.pos.length === 4 && st.rows.every(r => r.no_po === 0) && R('Bình chữa cháy bột ABC 8kg').auto === 1, st.rows.map(r => [r.name, r.no_po, r.auto]));

  console.log('— 5. Điện thoại');
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/project/' + B.pj.id + '/deliveries', 3000);
  T('điện thoại: bảng cuộn ngang trong khung, trang không tràn ngang', await E(`document.documentElement.scrollWidth<=window.innerWidth+1 && document.querySelector('.hdit .tw').scrollWidth>document.querySelector('.hdit .tw').clientWidth`), await E(`[document.documentElement.scrollWidth,window.innerWidth]`));
  await NOTOAST(); await E(`(()=>{const k=document.querySelector('#kpibar'),t=document.querySelector('.hdit');t.scrollIntoView({block:'start'});let p=t.parentElement;while(p&&p!==document.body&&!(p.scrollHeight>p.clientHeight&&/auto|scroll/.test(getComputedStyle(p).overflowY)))p=p.parentElement;const sc=(p&&p!==document.body)?p:document.scrollingElement;sc.scrollTop+=t.getBoundingClientRect().top-(k?k.getBoundingClientRect().bottom:60)-6;return 1})()`); await sleep(300);
  await pg.shot(SHOT + '/s63_3_dien_thoai.png');
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });
