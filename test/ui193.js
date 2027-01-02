// Bản 193: văn bản đã nhập số thì chỉ hiện số đó (mã app vẫn lưu, vẫn tìm được); mọi ô chọn / lọc khách hàng gõ chữ để tìm
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 900)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = async (a, p) => { const r = await E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`); return r && r.ok ? r.data : { ERR: r }; };
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && !r0.ERR) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 2, mobile: false });
  const shot = f => pg.shot(SHOT + '/' + f);
  await E('window.$$=q=>[...document.querySelectorAll(q)];1');
  const go = async (h, w) => { await E(`location.hash='${h}'`); await sleep(w || 1300); };
  const cu = await A('save', { table: 'customers', rec: { name: 'Công ty TNHH Đại Phát Mẫu', short_name: 'DPMAU', tax_code: '0309998887' } }), c2 = await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây dựng Bình An', short_name: 'BINHAN', tax_code: '0312223334' } });
  const pj = await A('save', { table: 'projects', rec: { name: 'Nhà máy mẫu 193', customer_id: cu.id, status: 'Đang thực hiện' } }); const pB = await A('save', { table: 'projects', rec: { name: 'Kho Bình An', customer_id: c2.id } });
  const sv = async (rec, items) => { const r = await A('save', { table: 'docs', rec: Object.assign({ project_id: pj.id, vat_pct: 8 }, rec), items }); if (!r.doc) console.log('LƯU LỖI', JSON.stringify(r)); return r.doc; };
  const hd = await sv({ type: 'HD', doc_no: 'D.21.012-01/CC/HT-DN', sign_date: '2026-12-01' }, [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 100, price: 1000000 }]);
  const hi = (await A('get', { table: 'docs', id: hd.id })).items[0];
  const po = await sv({ type: 'PO', parent_id: hd.id, doc_no: '4500991', sign_date: '2026-12-05' }, [{ ref_item_id: hi.id, name: 'Tủ chữa cháy', unit: 'Cái', qty: 40, price: 1000000 }]);
  const p0 = await sv({ type: 'PO', parent_id: hd.id, sign_date: '2026-12-06' }, [{ ref_item_id: hi.id, name: 'Tủ chữa cháy', unit: 'Cái', qty: 5, price: 1000000 }]);
  await sv({ type: 'HD', project_id: pB.id, doc_no: 'BA-07/2026', sign_date: '2026-12-02' }, [{ name: 'Vòi chữa cháy', unit: 'Cuộn', qty: 10, price: 100000 }]);
  for (const [c0, p0] of [[cu, pj], [c2, pB]]) await A('save', { table: 'quotes', rec: { customer_id: c0.id, project_id: p0.id, quote_date: '2026-12-01' }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000 }] });
  await E(`call('bootstrap').then(b=>{S.customers=b.customers;S.projects=b.projects;MEMO={};return 1})`);
  const main = `(document.querySelector('main')||document.body).innerText`;
  const seen = t => [hd.code, po.code].map(k => { const i = t.indexOf(k); return i < 0 ? '' : t.slice(Math.max(0, i - 80), i + 40); }).filter(Boolean);
  T('mã app vẫn được cấp và lưu ngầm', !!hd.code && hd.code !== hd.doc_no && !!po.code, [hd.code, po.code]);
  console.log('— 1. Trang văn bản và danh sách');
  await go('#/doc/' + hd.id, 1800); const t1 = await E(`({t:$('#title').textContent,tip:$('#title').title})`);
  T('tiêu đề trang HĐ chỉ hiện số của khách, rê chuột thấy mã app', /D\.21\.012-01\/CC\/HT-DN/.test(t1.t) && t1.t.indexOf(hd.code) < 0 && t1.tip.indexOf(hd.code) >= 0, t1);
  let t = await E(main); T('trang HĐ không còn hiện mã app của văn bản đã có số', !seen(t).length, seen(t));
  await go('#/doc/' + p0.id, 1800); T('PO chưa nhập số vẫn hiện mã app', (await E(`$('#title').textContent`)).indexOf(p0.code) >= 0);
  await E('MEMO={};1'); await go('#/docs', 1800); const heads = await E(`$$('table thead th').map(x=>x.textContent.trim())`), body = await E(`(document.querySelector('table tbody')||{}).innerText||''`);
  T('danh sách HĐ/PO: một cột Số văn bản, không còn cột Mã riêng', heads.filter(x => /^Số văn bản/.test(x)).length === 1 && !heads.some(x => /^Mã$/.test(x)), heads);
  T('dòng HĐ hiện số khách, không hiện mã app', /D\.21\.012-01/.test(body) && !seen(body).length, body.slice(0, 500));
  await shot('s193_ds.png');
  const filt = async q => { await E(`(()=>{const i=document.querySelector('#view input[type=search]');if(!i)return 0;i.value=${JSON.stringify(q)};i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()`); await sleep(700); return E(`(document.querySelector('table tbody')||{}).innerText||''`); };
  T('gõ mã app ở ô tìm vẫn ra đúng HĐ', /D\.21\.012-01/.test(await filt(hd.code)), hd.code); T('gõ số không có thì không ra', !/D\.21\.012-01/.test(await filt('khongcoso99'))); T('gõ số của khách ra đúng HĐ', /D\.21\.012-01/.test(await filt('21.012'))); await filt('');
  for (const r of ['deliveries', 'payments', 'project/' + pj.id, 'projects']) { await go('#/' + r, 1500); t = await E(main); T('trang ' + r.split('/')[0] + ' không hiện mã app của văn bản đã có số', !seen(t).length, seen(t)); }
  console.log('— 2. Ô chọn văn bản');
  const dl = await E(`drefD(${JSON.stringify({ code: hd.code, doc_no: hd.doc_no, sign_date: hd.sign_date })})`); T('nhãn ô chọn gồm số và ngày ký', dl === 'D.21.012-01/CC/HT-DN · ký 01/12/2026', dl);
  console.log('— 3. Gõ để tìm khách ở bộ lọc');
  for (const r of ['projects', 'docs', 'quotes', 'dashboard']) {
    await go('#/' + r, 1600);
    const res = await E(`(async()=>{(b=>b&&b.click())(document.querySelector('.flt>button'));const cb=$$('.cb.pjsel').find(x=>/khách/i.test([...x.querySelectorAll('select')].map(s=>s.options[0]&&s.options[0].text).join(' ')+' '+[...x.querySelectorAll('input')].map(i=>(i.placeholder||'')+(i.getAttribute('aria-label')||'')+i.value).join(' ')));if(!cb)return {no:$$('.cb').map(x=>x.outerHTML.slice(0,250))};const i=cb.querySelector('input');const go=async q=>{i.focus();i.value=q;i.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,350));return $$('[role=option]').filter(x=>x.offsetParent).map(x=>x.innerText).join('|')||'(trống) '+cb.innerHTML.slice(0,300)};return {a:await go('dai phat'),b:await go('BINHAN'),c:await go('0309998887')}})()`);
    T('#/' + r + ': gõ không dấu, tên viết tắt, MST đều ra khách', res && /Đại Phát/.test(res.a || '') && !/Bình An/.test(res.a || '') && /Bình An/.test(res.b || '') && /Đại Phát/.test(res.c || ''), res);
    if (r === 'docs') await shot('s193_loc.png');
  }
  T('không có lỗi console', pg.logs.length === 0, pg.logs.slice(0, 3));
  console.log(`\n${ok} đạt, ${bad} lỗi`); c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
