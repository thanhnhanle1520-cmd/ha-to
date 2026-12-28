// Bản 67 — Xuất Excel: file .xlsx thật, số tiền / SL / % là SỐ có định dạng (Excel tự hiện dấu nghìn theo máy), khớp số trên bản in / màn hình.
// Đọc lại file bằng thư viện SheetJS (thư viện đọc Excel độc lập với bộ ghi của app).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const { build } = require('./giao63');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`new Promise(r=>{const s=document.createElement('script');s.src=XLSX_URL;s.onload=()=>r(1);s.onerror=()=>r('loi');setTimeout(()=>r('het gio'),15000);document.head.appendChild(s)})`).then(x => console.log('SheetJS:', x)); await sleep(300);
  // bắt file thay vì tải xuống; đọc lại bằng SheetJS → {name, type, sheets:{tên:{ref, cells:{A1:{t,v,z}}}}, xml}
  await E(`window.__F=[];saveBlob=function(n,b){__F.push({n:n,b:b})};XlsxWrite.download=function(n,s){__F.push({n:n,b:XlsxWrite.build(s)})}`);
  const grab = async (js) => E(`(async()=>{__F.length=0;await (${js});for(let i=0;i<40&&!__F.length;i++)await new Promise(r=>setTimeout(r,100));const f=__F[0];if(!f)return null;
    const ab=new Uint8Array(await f.b.arrayBuffer());const head=String.fromCharCode(ab[0],ab[1]);if(!/\\.xlsx$/.test(f.n))return {name:f.n,head};
    const wb=XLSX.read(ab,{type:'array',cellNF:true,cellStyles:true});const out={name:f.n,head,type:f.b.type,sheets:{}};
    wb.SheetNames.forEach(s=>{const ws=wb.Sheets[s],cells={};Object.keys(ws).filter(k=>k[0]!=='!').forEach(k=>{const x=ws[k];cells[k]={t:x.t,v:x.v,z:x.z||''}});out.sheets[s]={ref:ws['!ref'],cells,merges:(ws['!merges']||[]).length}});
    const txt=new TextDecoder().decode(ab);out.frozen=/state="frozen"/.test(txt);return out})()`);
  const col = (sh, letter) => Object.entries(sh.cells).filter(([k]) => k.replace(/\d+/g, '') === letter).sort((a, b) => +a[0].replace(/\D/g, '') - +b[0].replace(/\D/g, '')).map(([k, x]) => Object.assign({ k }, x));
  const find = (sh, re) => Object.entries(sh.cells).find(([k, x]) => re.test(String(x.v)));
  const right = (sh, key, n) => { const L = key.replace(/\d+/g, ''), R = +key.replace(/\D/g, ''); let ci = 0; for (const ch of L) ci = ci * 26 + ch.charCodeAt(0) - 64; let s = ''; let i = ci + n; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return sh.cells[s + R]; };
  const numLike = sh => Object.entries(sh.cells).filter(([k, x]) => x.t === 's' && /^-?\d{1,3}(\.\d{3})+$|^\d{1,3}\.\d{3}$/.test(String(x.v).trim()));

  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Minh Khang', tax_code: '0312345678' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Khang', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const L = (name, qty, price, cost, extra) => Object.assign({ name, unit: 'Cái', qty, price, cost, disc_pct: 0 }, extra || {});
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8, warranty_text: '12 tháng' }, items: [L('Bình CO2 3kg', 3, 450000, 380000), L('Đầu báo khói', 12, 185000, 150000), L('Tủ chữa cháy', 2, 2850000, 2300000), L('Dây cáp chống cháy', 2.5, 123457, 0, { spec: '2x1,5mm' })] })).data.quote;
  const q2 = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10, disc_mode: 'pct', disc_value: 5 }, items: [L('Bình bột 4kg', 10, 360000, 250000), L('Lắp đặt', 1, 1500000, 0, { vat_line: 8 })] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(600);
  const html = async (kind, id) => { const r = await A('export', { kind, id, format: 'html' }); return r.data.html; };
  const moneyIn = h => [...h.matchAll(/<td class="r">(?:<b>)?(-?[\d.]+)(?:<\/b>)?<\/td>/g)].map(m => Number(m[1].replace(/\./g, '')));

  console.log('— 1. Báo giá → Excel: file .xlsx thật, số tiền là số');
  let f = await grab(`doExport('quote',${JSON.stringify(q.id)},'xls')`);
  T('tải về file .xlsx (zip "PK"), không còn .xls dạng trang web', f && /^BaoGia_.*\.xlsx$/.test(f.name) && f.head === 'PK' && /spreadsheetml/.test(f.type), f && { name: f.name, head: f.head, type: f.type });
  let sh = f.sheets['Bao gia'];
  T('không còn ô chữ trông như số tiền ("450.000", "1.350.000")', numLike(sh).length === 0, numLike(sh));
  const hdr = find(sh, /^Đơn giá$/), amtH = find(sh, /^Thành tiền$/);
  const prices = col(sh, hdr[0].replace(/\d+/g, '')).filter(x => x.t === 'n'), amts = col(sh, amtH[0].replace(/\d+/g, '')).filter(x => x.t === 'n');
  T('Đơn giá là số đúng giá trị (450.000 không thành 450), định dạng nghìn', JSON.stringify(prices.map(x => x.v)) === JSON.stringify([450000, 185000, 2850000, 123457]) && prices.every(x => x.z === '#,##0'), prices);
  const pdfMoney = moneyIn(await html('quote', q.id));
  T('Thành tiền + các dòng tổng = đúng các số trên bản PDF (cùng thứ tự)', JSON.stringify(amts.map(x => x.v)) === JSON.stringify(pdfMoney.filter((x, i) => i < 8 ? i % 2 === 1 : true)), { xls: amts.map(x => x.v), pdf: pdfMoney });
  const qty = col(sh, find(sh, /^SL$/)[0].replace(/\d+/g, '')).filter(x => x.t === 'n');
  T('SL lẻ 2,5 giữ đúng 2.5, SL nguyên định dạng nghìn', qty.map(x => x.v).join() === '3,12,2,2.5' && qty[3].z === '#,##0.0##' && qty[0].z === '#,##0', qty);
  const tt = find(sh, /^Tổng thanh toán$/), ttv = right(sh, tt[0], amtH[0].replace(/\d+/g, '').charCodeAt(0) - tt[0].replace(/\d+/g, '').charCodeAt(0));
  T('Tổng thanh toán = tổng của app (Code.gs), là số', ttv && ttv.t === 'n' && ttv.v === pdfMoney[pdfMoney.length - 1], { ttv, last: pdfMoney[pdfMoney.length - 1] });
  T('dòng tiêu đề cột đứng yên khi cuộn; tên công ty + BÁO GIÁ gộp ô; có Bằng chữ, Bảo hành', f.frozen && sh.merges === 2 && !!find(sh, /^BÁO GIÁ$/) && !!find(sh, /^Bằng chữ: /) && !!find(sh, /^Bảo hành: 12 tháng$/), { frozen: f.frozen, merges: sh.merges });
  T('bản 84: không còn cột Quy cách, quy cách in dưới tên trong cùng ô', !find(sh, /^Quy cách$/) && !!find(sh, /\n2x1,5mm$/));

  console.log('— 2. Báo giá nhiều mức VAT + giảm giá tổng');
  f = await grab(`doExport('quote',${JSON.stringify(q2.id)},'xls')`); sh = f.sheets['Bao gia'];
  const vatC = col(sh, find(sh, /^VAT$/)[0].replace(/\d+/g, '')).filter(x => x.t === 'n');
  T('cột VAT là % (0,1 → 10%; 0,08 → 8%)', vatC.map(x => x.v).join() === '0.1,0.08' && vatC.every(x => x.z === '0%'), vatC);
  const p2 = moneyIn(await html('quote', q2.id)), a2 = Object.values(sh.cells).filter(x => x.t === 'n' && x.z === '#,##0').map(x => x.v);
  T('Giảm giá (số âm), Cộng sau giảm, VAT từng mức, Tổng: mọi số trên PDF đều có trong Excel', p2.every(v => a2.includes(v)) && a2.some(v => v < 0), { p2, a2 });
  T('không có ô chữ trông như số tiền', numLike(sh).length === 0, numLike(sh));

  console.log('— 3. Báo cáo báo giá (nội bộ, bản 200) → Excel');
  f = await grab(`xlsxExport({kind:'ptbg',id:${JSON.stringify(q.id)},plan:{pct:3}})`); sh = f && f.sheets['Bao cao BG'];
  T('file PTBG_….xlsx', f && /^PTBG_.*\.xlsx$/.test(f.name) && f.head === 'PK', f && f.name);
  const qg = (await A('get', { table: 'quotes', id: q.id })).data, an = await E(`quoteReport_(${JSON.stringify(qg.quote)},${JSON.stringify(qg.items)},{pct:3})`);
  const laiPct = Object.values(sh.cells).filter(x => x.t === 'n' && /%/.test(x.z));
  T('% lãi là tỷ lệ (Excel hiện %): ' + an.pct + '% có trong file', laiPct.some(x => Math.abs(x.v * 100 - an.pct) < 1e-3), { want: an.pct, got: laiPct.slice(0, 6) });
  const nsh = Object.values(sh.cells).filter(x => x.t === 'n').map(x => x.v);
  T('Giá bán / giá nhập / lãi cuối cùng = số của Code.gs', [an.sell, an.cost, an.profit].every(v => nsh.includes(Math.round(v))), an);
  T('không có ô chữ trông như số tiền', numLike(sh).length === 0, numLike(sh));

  console.log('— 4. Báo cáo dự án → Excel (1 và nhiều dự án)');
  const B = await build(A, n => E(`addD(today(),${n})`));
  await E(`HatoStore.syncNow()`); await E(`MEMO={}`);
  f = await grab(`exportWith('bcda','','xls',{ids:${JSON.stringify(B.pj.id)}})`); sh = f && f.sheets['Bao cao du an'];
  const rp = (await A('projectReport', { ids: B.pj.id })).data[0];
  const vv = find(sh, /^Giá trị ký \(có VAT\)$/), vvv = vv && right(sh, vv[0], 1);
  T('Giá trị ký (có VAT) = số của báo cáo, là số có dấu nghìn', vvv && vvv.t === 'n' && vvv.v === rp.sales.value_vat && vvv.z === '#,##0', { vvv, want: rp.sales.value_vat });
  const dg = find(sh, /^Đã giao \(theo giá trị\)$/), dgv = dg && right(sh, dg[0], 1);
  T('Đã giao % là tỷ lệ', dgv && dgv.t === 'n' && Math.abs(dgv.v * 100 - rp.progress.delivered_pct) < 1e-6 && /%/.test(dgv.z), { dgv, want: rp.progress.delivered_pct });
  f = await grab(`exportWith('bcda','','xls',{ids:${JSON.stringify(B.pj.id + ',' + pj.id)},hide:1})`); sh = f && f.sheets['Bao cao du an'];
  T('nhiều dự án: bảng tổng có 2 dòng; ẩn lãi thì không có chữ "Lãi"', f && /BaoCao_DuAn_2DA_/.test(f.name) && !!find(sh, /^STT$/) && !find(sh, /Lãi/), f && f.name);

  console.log('— 5. Chọn nhiều báo giá → Excel (zip)');
  await E(`(async()=>{__F.length=0;await bulkExport('quote',${JSON.stringify([q.id, q2.id])},'xls','Bao_gia_chon')})()`); await sleep(500);
  const z = await E(`(async()=>{const f=__F[0];if(!f)return null;const t=new TextDecoder('latin1').decode(new Uint8Array(await f.b.arrayBuffer()));return {n:f.n,files:[...t.matchAll(/BaoGia_[A-Za-z0-9._-]+?\\.xlsx/g)].map(m=>m[0])}})()`);
  T('zip gồm 2 file .xlsx', z && z.n === 'Bao_gia_chon.zip' && new Set(z.files).size === 2, z);

  console.log('— 6. Excel từ danh sách: tiền làm tròn như màn hình, có dấu nghìn; mã / MST giữ dạng chữ');
  await A('save', { table: 'payments', rec: { project_id: B.pj.id, doc_id: B.hd.id, kind: 'PHAI_THU', amount: 1234567.89, date: '2026-12-01' } });
  await E(`HatoStore.syncNow()`);
  const listX = async hash => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(2600); return grab(`[...document.querySelectorAll('#view button')].find(b=>/^Xuất Excel/.test(b.title||'')).click()`); };
  f = await listX('#/payments'); sh = f && Object.values(f.sheets)[0];
  const st = sh && find(sh, /^Số tiền$/), stc = st ? col(sh, st[0].replace(/\d+/g, '')).filter(x => x.t === 'n') : [];
  T('Thanh toán: 1.234.567,89 → 1234568 (như màn hình), định dạng nghìn', stc.some(x => x.v === 1234568 && x.z === '#,##0') && !stc.some(x => x.v === 1234567.89), stc);
  T('dòng tiêu đề đứng yên', f && f.frozen);
  f = await listX('#/customers'); sh = f && Object.values(f.sheets)[0];
  const mst = sh && find(sh, /^0312345678$/);
  T('Khách hàng: MST 0312345678 giữ số 0 đầu (dạng chữ)', !!mst && mst[1].t === 's', mst);
  f = await listX('#/projects'); sh = f && Object.values(f.sheets)[0];
  const pctC = sh && Object.values(sh.cells).filter(x => x.t === 'n' && /%/.test(x.z));
  T('Dự án: cột % là tỷ lệ có dấu %, tiền có dấu nghìn', pctC && pctC.length > 0 && Object.values(sh.cells).some(x => x.t === 'n' && x.z === '#,##0' && x.v > 1000000), pctC);
  T('Dự án: không có ô chữ trông như số tiền', numLike(sh).length === 0, numLike(sh));
  f = await listX('#/docs'); sh = f && Object.values(f.sheets)[0];
  const gv = sh && find(sh, /^Giá trị$/), gvc = gv ? col(sh, gv[0].replace(/\d+/g, '')).filter(x => x.t === 'n') : [];
  T('HĐ / PO: Giá trị là số có dấu nghìn; Mã giữ chữ', gvc.length > 3 && gvc.every(x => x.z === '#,##0' && Number.isInteger(x.v)) && col(sh, 'A').every(x => x.t === 's'), gvc.slice(0, 4));

  console.log('— 7. Thống kê giao hàng theo hạng mục HĐ (bản 63) → Excel');
  await E(`MEMO={};location.hash='#/project/${B.pj.id}/deliveries'`); await sleep(3000);
  f = await grab(`document.querySelector('.btnHdXls').click()`); sh = f && Object.values(f.sheets)[0];
  const sl = sh && find(sh, /^SL HĐ$/), slc = sl ? col(sh, sl[0].replace(/\d+/g, '')).filter(x => x.t === 'n') : [];
  T('SL HĐ là số, dòng tiêu đề đứng yên', slc.length >= 5 && slc[0].v === 100 && f.frozen, slc.slice(0, 3));
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.log('CRASH', e.message, e.stack); process.exit(1); });
