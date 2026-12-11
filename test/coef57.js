// Lỗi báo 01/12: báo giá — "Hệ số riêng cho báo giá này" = 1,5, bấm "Áp cho tất cả dòng" → các dòng phải thành hệ số 1,5
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 800)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  const SUA = async () => { await pg.ev("(document.getElementById('btnEdit')||{click(){}}).click();1"); await new Promise(r => setTimeout(r, 300)); };      // bản 104: chứng từ đã lưu mở ở chế độ xem → bấm Sửa trước khi chỉnh
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await E(`(()=>{const ss=ss_();if(ss.getSheetByName('DuLieu_Chung'))return;const sh=ss.insertSheet('DuLieu_Chung');const v=[['STT','Thương hiệu','Nhóm hàng','Tên tiếng Việt','Model','ĐVT','Giá vốn','Giá bán tham chiếu','Trạng thái'],[1,'Tomoken','Bình','Bình chữa cháy bột ABC 4kg','MFZL4','Bình',250000,360000,'Đang bán']];sh.getRange(1,1,v.length,v[0].length).setValues(v);})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Xây dựng Minh Khang' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà xưởng Minh Khang', customer_id: cu.id } })).data;
  const L = (name, qty, cost, coef, extra) => Object.assign({ name, unit: 'Cái', qty, cost, coef, price: Math.round(cost * coef / 100) * 100, disc_pct: 0 }, extra || {});
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 10 }, items: [L('Tủ chữa cháy trong nhà', 10, 2800000, 1.2), L('Tủ chữa cháy ngoài nhà', 4, 3900000, 1.2), L('Kệ để 3 bình', 35, 380000, 1.2), L('Chi phí giao hàng', 1, 2000000, 1.5)] })).data.quote;
  await E(`HatoStore.syncNow()`); await E(`MEMO={};reloadLookups()`); await sleep(800);
  await E(`MEMO={};location.hash='#/quote/${q.id}'`); await sleep(2800); await SUA();
  const rows = () => E(`[...document.querySelectorAll('table.le tbody tr')].filter(t=>t.querySelector('input')).map(t=>{const g=l=>{const i=t.querySelector('input[aria-label^="'+l+'"]');return i?i.value:null};return {coef:g('Hệ số'),price:g('Đơn giá')}})`);
  console.log('trước:', JSON.stringify(await rows()));
  const coefInp = `[...document.querySelectorAll('#view label')].find(x=>/Hệ số riêng/.test(x.textContent)).querySelector('input')`;
  await E(`(()=>{const i=${coefInp};i.focus();i.value='1,5';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.blur();return 1})()`);
  console.log('ô hệ số .value =', await E(`${coefInp}.value`), ' hiện =', await E(`(${coefInp}).getAttribute('value')`));
  await E(`[...document.querySelectorAll('#view button')].find(b=>b.textContent==='Áp cho tất cả dòng').click()`); await sleep(600);
  const r = await rows(); console.log('sau:', JSON.stringify(r));
  if (process.env.SHOT_DIR) { await E(`document.querySelector('table.le').scrollIntoView({block:'center'})`); await sleep(300); await pg.shot(process.env.SHOT_DIR + '/coef57_ap_he_so.png'); }
  console.log('lỗi console:', JSON.stringify(pg.logs).slice(0, 300));
  T('bấm "Áp cho tất cả dòng" với 1,5 → mọi dòng hệ số 1,5', r.length === 4 && r.every(x => x.coef === '1,5' || x.coef === '1.5'), r);
  T('đơn giá = giá mua × 1,5 (làm tròn 100đ): 4.200.000 · 5.850.000 · 570.000 · 3.000.000', JSON.stringify(r.map(x => x.price)) === JSON.stringify(['4.200.000', '5.850.000', '570.000', '3.000.000']), r.map(x => x.price));
  // ca 2: báo giá có hệ số riêng 1,5 → thêm hàng từ Bảng giá phải ra giá mua × 1,5
  pg.logs.length = 0;
  await E(`(()=>{const q=document.querySelector('.pick input[type=search]');q.focus();q.value='MFZL4';q.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(1200);
  await E(`(()=>{const d=document.querySelector('.pick .dd > div:not(.mut)');if(d)d.click();return !!d})()`); await sleep(600);
  const r2 = await rows();
  T('thêm hàng từ Bảng giá khi có hệ số riêng 1,5 → dòng mới giá 375.000', r2.length === 5 && r2[4].price === '375.000', { r2, logs: pg.logs });
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
