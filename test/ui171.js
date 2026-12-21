// Bản 171: khối Chứng từ ở Thông tin chung có 3 bảng: Chứng từ giao hàng | Hồ sơ tạm ứng | Hồ sơ thanh toán; tab Hồ sơ thanh toán tích hồ sơ tạm ứng ở đợt Tạm ứng.
// Thêm khóa DOCS.ext.adv_list (HĐ cũ trống = như trước).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2500); await NOPOP(); };
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); await NOPOP(); };
  const inp = t => `[...document.querySelectorAll('#payWay label')].find(l=>l.firstChild&&l.firstChild.textContent.trim()===${JSON.stringify(t)}).querySelector('input')`;
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty 171' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 171', customer_id: cu.id } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const terms = [{ kind: 'TU', name: 'Tạm ứng', pct: 20, days: 15, base: 'sign' }, { kind: 'QT', name: 'Quyết toán', pct: 100, days: 45, base: 'deliv' }];
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-30', doc_no: 'HĐ 171', terms, ext: { pay_list: [{ name: 'Giấy đề nghị thanh toán', qty: 1, form: 'Bản gốc' }] } }, items: [{ name: 'Tủ', unit: 'Cái', qty: 1, price: 1000000 }] })).data.doc;
  await go('#/doc/' + hd.id, 3500);
  T('khối Chứng từ: 3 cột Chứng từ giao hàng / Hồ sơ tạm ứng / Hồ sơ thanh toán', await E(`[...document.querySelectorAll('#docChung .ch-grid > *')].map(x=>(x.querySelector('h4')||x.querySelector('summary')||x).textContent.trim().split(/[·\\n]/)[0].trim()).join('|')`).then(v => /Chứng từ giao hàng/.test(v) && /\|Hồ sơ tạm ứng\|Hồ sơ thanh toán$/.test(v)), await E(`[...document.querySelectorAll('#docChung .ch-grid > *')].map(x=>(x.querySelector('h4')||x).textContent.slice(0,30)).join('|')`));
  await edit();
  await E(`document.getElementById('btnAdvTpl').click()`); await sleep(300);
  T('"Lấy theo mẫu" → 2 dòng hồ sơ tạm ứng', await E(`document.querySelectorAll('#advDocs tbody tr').length`) === 2);
  await E(`document.getElementById('docChung').scrollIntoView({block:'start'})`); await sleep(300);
  await pg.shot(SHOT + '/s171_1_ho_so_tam_ung.png');
  await save();
  const d = (await A('get', { table: 'docs', id: hd.id })).data.doc;
  T('lưu: ext.adv_list 2 dòng', d.ext.adv_list.length === 2 && d.ext.adv_list[0].name === 'Giấy đề nghị tạm ứng', d.ext.adv_list);
  await go('#/docs', 1200); await go('#/doc/' + hd.id + '/money', 3500);
  T('tab Hồ sơ thanh toán: đợt Tạm ứng có "Hồ sơ TƯ 0/2"', await E(`(()=>{const b=document.querySelector('#docMoney .pt-blk[data-kind="TU"]');return !!b&&/Hồ sơ TƯ/.test(b.textContent)&&/0\\/2/.test(b.textContent)})()`), await E(`(document.querySelector('#docMoney .pt-blk[data-kind="TU"]')||{}).textContent`));
  await E(`(()=>{const b=document.querySelector('#docMoney .pt-blk[data-kind="TU"]');const tg=[...b.querySelectorAll('.pt-tg')].find(x=>/Hồ sơ TƯ/.test(x.textContent));tg.click();return 1})()`); await sleep(300);
  await E(`document.querySelector('#docMoney .pt-blk[data-kind="TU"] .pchk input').click()`); await sleep(1200);
  const d2 = (await A('get', { table: 'docs', id: hd.id })).data.doc, tid = d2.terms[0].tid;
  T('tích 1 → ghi ngay ext.pay_chk[mã đợt tạm ứng]', (d2.ext.pay_chk[tid] || []).join() === '0', d2.ext.pay_chk);
  await pg.shot(SHOT + '/s171_2_tich_tam_ung.png');
  const errs = pg.logs.filter(l => /^EXC|error/i.test(l)); T('không lỗi console', !errs.length, errs);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
