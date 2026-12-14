// Bản 119: gợi ý Thương hiệu gọn — không còn "Ha To - Việt Nam" (dòng cũ gộp), hoa/thường gộp 1; chọn Ha To vẫn tự điền Việt Nam.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách TH 119' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Tân Uyên', customer_id: cu.id } })).data;
  const it = (name, brand, origin) => ({ name, brand, origin, unit: 'Cái', qty: 1, price: 1 });
  await A('save', { table: 'quotes', rec: { project_id: pj.id, vat_pct: 8 }, items: [it('Tủ chữa cháy', 'Ha To', 'Việt Nam'), it('Tủ cũ', 'Ha To - Việt Nam', ''), it('Kệ bình', 'HA TO - Việt Nam', 'Việt Nam'), it('Hộp', 'ha to', 'Việt Nam'), it('Đầu báo', 'Tomoken', 'Malaysia'), it('Chuông', 'Tomoken - Malaysia', ''), it('Bình bột', 'Dragon', 'Trung Quốc')] });
  await E(`SUG_LOADED=0;MEMO={};location.hash='#/quote/new?project=${pj.id}'`); await sleep(3000);
  await E(`[...document.querySelectorAll('button')].find(b=>b.textContent==='+ Dòng trống').click();1`); await sleep(1200);
  const bl = await E(`[...document.querySelectorAll('#brandList option')].map(o=>o.value)`);
  T('gợi ý Thương hiệu không còn dạng "Hãng - Nước"', bl.length && !bl.some(v => / - /.test(v)), bl);
  T('Ha To chỉ 1 lần, đứng đầu', bl.filter(v => v.toLowerCase() === 'ha to').length === 1 && bl[0] === 'Ha To', bl);
  T('đủ hãng: Ha To, Tomoken, Dragon', ['Ha To', 'Tomoken', 'Dragon'].every(v => bl.indexOf(v) >= 0), bl);
  const cell = k => `document.querySelector('table.le tbody [data-k="${k}"][data-i="0"]')`;
  await E(`(()=>{const e=${cell('brand')};e.focus();e.value='Ha To';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(400);
  T('chọn Ha To → Xuất xứ tự điền Việt Nam', (await E(`${cell('origin')}.value`)) === 'Việt Nam');
  // ảnh duyệt: datalist của trình duyệt không chụp được → hiện tạm danh sách gợi ý cạnh ô Thương hiệu
  await E(`(()=>{const e=${cell('brand')},r=e.getBoundingClientRect(),d=document.createElement('div');d.id='shot119';d.style.cssText='position:fixed;z-index:99999;left:'+r.left+'px;top:'+(r.bottom+2)+'px;background:#fff;border:1px solid #94a3b8;border-radius:6px;box-shadow:0 6px 18px rgba(0,0,0,.18);font:13px system-ui;min-width:180px';d.innerHTML='<div style="padding:6px 10px;background:#f1f5f9;color:#334155;font-weight:600">Gợi ý Thương hiệu</div>'+[...document.querySelectorAll('#brandList option')].map(o=>'<div style="padding:5px 10px">'+o.value+'</div>').join('');document.body.appendChild(d);return 1})()`); await sleep(300);
  await pg.shot(SHOT + '/s119_1_goi_y_thuong_hieu.png');
  await E(`document.getElementById('shot119').remove();1`);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
