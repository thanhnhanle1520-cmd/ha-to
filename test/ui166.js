// Bản 166: tăng tốc — định dạng số dùng chung (kết quả y như cũ), đo chiều cao ô nhiều dòng một lượt, một bộ theo dõi chung cho ô ngày.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  console.log('— định dạng số N / M / P: giống hệt cách cũ (toLocaleString)');
  const diff = await E(`(()=>{const vs=[0,-0,1,-1,0.5,-0.5,1.5,2.5,-2.5,12.3456,0.0004,0.0005,1234567.891,-1234567.891,999.9995,1e15,123456789012,16.5,8,10,0.1+0.2,NaN,Infinity,'',null,undefined,'1500000','abc','16,5',true,[],2350000,20809000.4999,-0.0001];
    const N0=n=>{n=Number(n)||0;return n.toLocaleString('vi-VN',{maximumFractionDigits:3})}, M0=n=>Math.round(Number(n)||0).toLocaleString('vi-VN'), P0=x=>(Math.round((Number(x)||0)*1000)/10).toLocaleString('vi-VN')+'%';
    const bad=[];vs.forEach(v=>{if(N(v)!==N0(v))bad.push(['N',String(v),N(v),N0(v)]);if(M(v)!==M0(v))bad.push(['M',String(v),M(v),M0(v)]);if(P(v)!==P0(v))bad.push(['P',String(v),P(v),P0(v)])});
    for(let i=0;i<3000;i++){const v=(Math.random()-0.5)*Math.pow(10,Math.floor(Math.random()*12));if(N(v)!==N0(v)||M(v)!==M0(v)||P(v)!==P0(v))bad.push(['rand',v]);}
    return bad})()`);
  T('N, M, P cho kết quả y hệt cách cũ (34 giá trị đặc biệt + 3.000 số ngẫu nhiên)', diff.length === 0, diff);
  T('ví dụ: N(1234567.891)=1.234.567,891 · M(2350000)=2.350.000 · P(0.08)=8%', await E(`N(1234567.891)==='1.234.567,891'&&M(2350000)==='2.350.000'&&P(0.08)==='8%'`));
  console.log('— chiều cao ô nhiều dòng');
  const fit = await E(`(()=>{const box=h('div',{style:'width:300px'});document.body.appendChild(box);const mk=t=>{const a=h('textarea',{class:'lta',rows:1,style:'width:280px;font:13px sans-serif;box-sizing:border-box'});a.value=t;box.appendChild(a);return a};
    const texts=['một dòng','hai\\ndòng','ba\\ndòng\\nnè','dài '.repeat(60),''];const A1=texts.map(mk),A2=texts.map(mk);A1.forEach(taFit);taFitAll(A2);
    const r=A1.map((a,i)=>[a.style.height,A2[i].style.height]);box.remove();return r})()`);
  T('taFitAll cho cùng chiều cao như taFit từng ô', fit.every(x => x[0] === x[1] && x[0] !== 'auto'), fit);
  T('taFitAll bỏ qua ô chưa gắn vào trang / danh sách rỗng, không lỗi', await E(`(()=>{taFitAll([h('textarea')]);taFitAll(null);taFitAll([]);return 1})()`) === 1);
  console.log('— ô ngày tạo trước khi gắn vào trang');
  const di = await E(`(async()=>{const n0=(window.DI_WAIT||[]).length;const els=[];for(let i=0;i<12;i++){const e=dateInput('2026-12-0'+(1+i%9));e.setAttribute('aria-label','Ngày thử '+i);els.push(e)}
    const w1=DI_WAIT.length, mo1=!!DI_MO; const box=h('div');els.forEach(e=>box.appendChild(e));document.body.appendChild(box);await new Promise(r=>setTimeout(r,50));
    const okAlt=els.every(e=>e._flatpickr&&e._flatpickr.altInput&&e._flatpickr.altInput.parentNode===box&&e.nextSibling===e._flatpickr.altInput&&e._flatpickr.altInput.getAttribute('aria-label')===e.getAttribute('aria-label'));
    const vis=els[3]._flatpickr.altInput.value;box.remove();return {fp:!!window.flatpickr,n0,w1,mo1,okAlt,vis,w2:DI_WAIT.length,mo2:!!DI_MO}})()`);
  T('có flatpickr (ô lịch)', di.fp, di);
  T('12 ô chờ dùng chung 1 bộ theo dõi', di.w1 - di.n0 === 12 && di.mo1, di);
  T('gắn vào trang → ô hiển thị dd/mm/yyyy chèn đúng chỗ, có nhãn', di.okAlt && di.vis === '04/12/2026', di);
  T('xong hết → thôi theo dõi', di.w2 === 0 && !di.mo2, di);
  console.log('— trang thật vẫn đúng');
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty 166' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 166', customer_id: cu.id } })).data;
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 166' }, items: [{ name: 'Tủ chữa cháy trong nhà\nThân tủ tôn 1.0 sơn tĩnh điện', unit: 'Cái', qty: 5, price: 2350000 }, { name: 'Bình bột ABC 8kg', unit: 'Bình', qty: 20, price: 365000, vat_line: 10 }] })).data.doc;
  await E(`MEMO={};reloadLookups();location.hash='#/doc/${hd.id}/lines';1`); await sleep(3500);
  await E(`(document.getElementById('btnEdit')||{click(){}}).click();1`); await sleep(500);      // bản 183: bấm Sửa mới có ô nhập
  const pgOk = await E(`(()=>{const tas=[...document.querySelectorAll('#view textarea.lta')].filter(t=>t.offsetParent);const fitOk=tas.every(t=>t.scrollHeight<=t.clientHeight+3);const t=document.body.innerText+[...document.querySelectorAll('#view input')].map(x=>x.value).join(' ');return {n:tas.length,fitOk,money:/2\\.350\\.000/.test(t)&&/11\\.750\\.000/.test(t)}})()`);
  T('HĐ: ô nhiều dòng đủ cao (không cắt chữ)', pgOk.n > 0 && pgOk.fitOk, pgOk);
  T('HĐ: số tiền hiện đúng định dạng (2.350.000, 11.750.000)', pgOk.money, pgOk);
  T('HĐ: ô ngày ký có ô hiển thị dd/mm/yyyy', await E(`location.hash='#/doc/${hd.id}';new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('#view input.flatpickr-input')].some(e=>e._flatpickr&&e._flatpickr.altInput&&e._flatpickr.altInput.isConnected&&e._flatpickr.altInput.value==='01/12/2026')),2500))`));
  await pg.shot(SHOT + '/s166_1_hd_dong_hang.png');
  T('không lỗi console', pg.logs.length === 0, pg.logs);
  console.log(`\n${ok} đạt, ${bad} lỗi`); await c.close?.(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
