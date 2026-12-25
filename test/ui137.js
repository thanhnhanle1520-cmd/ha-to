// Bản 137: xuất xưởng lấy Độ dày theo quy cách viết liền vật liệu ("tôn 1.0" → Vật liệu Thép (tôn, bản 186), Độ dày 1.0 mm). Trước: Vật liệu "tôn 1.0", Độ dày mẫu 1.2 mm (mâu thuẫn).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const P = spec => E(`(()=>{const d=certAutoDevice({name:'Tủ chữa cháy',spec:${JSON.stringify(spec)},qty:1,unit:'Cái'});const o={};d.params.forEach(p=>{o[p.desc.split(' /')[0]]=p.value});return o})()`);
  let r = await P('1200x700x220 mm, tôn 1.0');
  T('"tôn 1.0": Vật liệu Thép (tôn, bản 186), Độ dày 1.0 mm', r['Vật liệu'] === 'Thép' && r['Độ dày'] === '1.0 mm', r);
  r = await P('tôn dày 1,2mm');
  T('"tôn dày 1,2mm": Vật liệu Thép (tôn, bản 186), Độ dày 1,2 mm', r['Vật liệu'] === 'Thép' && r['Độ dày'] === '1,2 mm', r);
  r = await P('inox 304');
  T('"inox 304" → Thép không gỉ 304, Độ dày để trống (bản 185: không tự điền số mẫu)', r['Vật liệu'] === 'Thép không gỉ 304' && r['Độ dày'] === '', r);
  r = await P('H1200 x W700 x D220 (mm), tôn, dày 1.5 mm, sơn tĩnh điện đỏ');
  T('quy cách theo trường (bản 129) như cũ: Thép, 1.5 mm, màu', r['Vật liệu'] === 'Thép' && r['Độ dày'] === '1.5 mm' && /đỏ/.test(r['Màu sơn']) && /H1200/.test(r['Kích thước']), r);
  r = await P('');
  T('không có quy cách: để trống, không tự điền Tole / 1.2 mm (bản 185)', r['Vật liệu'] === '' && r['Độ dày'] === '', r);
  T('không lỗi console', pg.logs.length === 0, pg.logs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
