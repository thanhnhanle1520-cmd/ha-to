// Bản 177: đồng bộ nhanh — gửi các bảng cùng lúc, không tải lại bản vừa gửi khi Drive chỉ tự tăng số phiên bản, vẫn gộp đúng khi máy khác sửa.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  // Drive giả chậm 150 ms mỗi lượt + đếm số lượt chạy cùng lúc
  await E(`(()=>{const D=window.__hatoDrive;window.__dc={n:0,cur:0,max:0,read:[]};['list','read','readText','version','meta','write'].forEach(k=>{const f=D[k];if(!f)return;D[k]=function(){const a=arguments;__dc.n++;__dc.cur++;__dc.max=Math.max(__dc.max,__dc.cur);if(k==='readText')__dc.read.push(a[0]);return new Promise(r=>setTimeout(r,150)).then(()=>f.apply(D,a)).finally(()=>{__dc.cur--})}});return 1})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'KH 177' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 177', customer_id: cu.id } })).data;
  await E(`HatoStore.syncNow()`); await sleep(800);
  await E(`__dc.n=0;__dc.max=0;__dc.read=[];1`);
  const t0 = Date.now();
  await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-12-01', doc_no: 'HĐ 177' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 5, price: 2350000 }] });
  const dirty = await E(`Object.keys(HatoStore.meta().dirty)`);
  await E(`HatoStore.syncNow()`); const ms = Date.now() - t0;
  const st = await E(`({n:__dc.n,max:__dc.max,dirty:Object.keys(HatoStore.meta().dirty),conf:!!HatoStore.state.conflict})`);
  console.log('  lưu HĐ: bảng gửi', dirty.join(','), '·', ms, 'ms ·', st.n, 'lượt gọi Drive · tối đa', st.max, 'lượt cùng lúc');
  T('gửi nhiều bảng cùng lúc (≥ 2 lượt song song)', dirty.length >= 3 && st.max >= 2, { dirty, st });
  T('không quá 4 lượt cùng lúc', st.max <= 4, st);
  T('gửi xong: không còn bảng chờ, không xung đột', st.dirty.length === 0 && !st.conf, st);
  T('nhanh hơn gửi lần lượt (< 1 lượt × số lượt gọi)', ms < st.n * 150, { ms, n: st.n });
  const m1 = await E(`HatoStore.meta().versions.DOCS`);
  T('nhớ mã kiểm tra bản vừa gửi', m1 && /^[0-9a-f]{64}$/.test(m1.sha || ''), m1);
  // Drive tự tăng số phiên bản, nội dung không đổi (như Google Drive thật) → không tải lại
  await E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();for(const n of ['DOCS.json','DOC_ITEMS.json','AUDIT.json']){const f=l.find(x=>x.name===n);await D.write(n,await D.read(f.id),f.id)}return 1})()`);
  await E(`__dc.read=[];1`); const sp0 = await E(`hatoSpeedList().length`);
  await E(`HatoStore.syncNow()`);
  const echo = await E(`({read:__dc.read,ver:HatoStore.meta().versions.DOCS,log:hatoSpeedList().slice(${sp0}).map(x=>x.k+' '+x.m)})`);
  T('Drive chỉ đổi số phiên bản → không tải lại (0 lượt đọc tệp)', echo.read.length === 0, echo);
  T('… và không "vẽ lại trang"', !echo.log.some(x => /^velai/.test(x)), echo.log);
  T('số phiên bản trong máy theo kịp Drive', echo.ver && echo.ver.version !== m1.version, { m1, v: echo.ver });
  // lưu tiếp ngay sau đó: không bị coi là "máy khác vừa ghi" → không gộp thừa
  await A('save', { table: 'customers', rec: { id: cu.id, name: 'KH 177 sửa' } });
  await E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();const f=l.find(x=>x.name==='CUSTOMERS.json');await D.write('CUSTOMERS.json',await D.read(f.id),f.id);return 1})()`);
  const sp1 = await E(`hatoSpeedList().length`); await E(`HatoStore.syncNow()`);
  const g = await E(`hatoSpeedList().slice(${sp1}).filter(x=>x.k==='dongbo').map(x=>x.m)`);
  T('Drive tăng số phiên bản rồi máy này lưu tiếp → ghi luôn, không "Gộp"', g.length && g.every(x => !/Gộp/.test(x)) && /Gửi: .*CUSTOMERS/.test(g.join(' ')), g);
  // máy khác sửa thật → vẫn nhận
  await E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();const f=l.find(x=>x.name==='CUSTOMERS.json');const p=await D.read(f.id);p.rows.push(['CB177','KB177','KH máy B 177']);await D.write('CUSTOMERS.json',p,f.id);return 1})()`);
  await E(`HatoStore.syncNow()`);
  let names = (await A('list', { table: 'customers' })).data.map(x => x.name);
  T('máy khác sửa nội dung → vẫn nhận về', names.includes('KH máy B 177'), names);
  // máy khác sửa trong lúc máy này cũng sửa → gộp, đủ cả hai
  await E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();const f=l.find(x=>x.name==='CUSTOMERS.json');const p=await D.read(f.id);p.rows.push(['CB178','KB178','KH máy B 178']);await D.write('CUSTOMERS.json',p,f.id);return 1})()`);
  await A('save', { table: 'customers', rec: { name: 'KH máy A 177' } });     // máy B đã ghi, máy này chưa nhận mà đã sửa tiếp
  await E(`HatoStore.syncNow()`); await sleep(300);
  names = (await A('list', { table: 'customers' })).data.map(x => x.name);
  const rem = await E(`(async()=>{const D=window.__hatoDrive;const l=await D.list();const f=l.find(x=>x.name==='CUSTOMERS.json');return JSON.stringify((await D.read(f.id)).rows.map(r=>r[2]))})()`);
  T('hai máy cùng sửa → máy này có đủ cả hai', names.includes('KH máy A 177') && names.includes('KH máy B 178'), names);
  T('… và Drive cũng chứa bản đã gộp', /KH máy A 177/.test(rem) && /KH máy B 178/.test(rem), rem);
  T('không còn bảng chờ gửi, không xung đột', await E(`Object.keys(HatoStore.meta().dirty).length===0&&!HatoStore.state.conflict`), await E(`JSON.stringify(HatoStore.meta().dirty)`));
  // xóa dòng: danh sách đã xóa vẫn gửi trước các bảng khác
  await E(`window.__ord=[];(()=>{const D=window.__hatoDrive,w=D.write;D.write=function(n){__ord.push(n);return w.apply(D,arguments)}})();1`);
  const tmp = (await A('save', { table: 'customers', rec: { name: 'KH sẽ xóa 177' } })).data; await E(`HatoStore.syncNow()`);
  await E(`__ord=[];1`); await A('remove', { table: 'customers', id: tmp.id }); await E(`HatoStore.syncNow()`);
  const ord = await E(`__ord`);
  T('xóa dòng: _deleted gửi trước các bảng khác', ord[0] === '_deleted.json' && ord.length >= 2, ord);
  names = (await A('list', { table: 'customers' })).data.map(x => x.name);
  T('dòng đã xóa không sống lại', !names.includes('KH sẽ xóa 177'), names);
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})();
