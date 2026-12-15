// Bản 128: khối C quyết toán chọn hoặc không chọn dự án; để "(Không thuộc dự án)" = chi phí chung chỉ nằm trong quyết toán.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1000, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty Đoàn Nhất' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Noxh Đoàn Nhất', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const sid = (await A('settleOpen', {})).data.id;
  await A('save', { table: 'costs', settle_id: sid, rec: { project_id: pj.id, date: '2026-12-10', type: 'Vận chuyển', amount: 500000, payer: 'HATO', note: 'Cước giao kính tủ' } });
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`location.hash='#/settle/${sid}'`); await sleep(2200);
  const ph = await E(`(()=>{const t=document.querySelector('#stCosts tfoot .st-addrow');const i=t.querySelector('.ss-in');return {ph:i?i.placeholder||i.value:'',sel:t.querySelector('select.ss-sel').value}})()`);
  T('ô Dự án để trống = "(Không thuộc dự án)"', /Không thuộc dự án/.test(ph.ph) && ph.sel === '', ph);
  console.log('— thêm chi phí không chọn dự án');
  await E(`(()=>{const t=document.querySelector('#stCosts tfoot .st-addrow');const ty=[...t.querySelectorAll('select')].find(x=>x.getAttribute('aria-label')==='Loại chi phí');ty.value=ty.options[ty.options.length-1].value;[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Diễn giải chi phí').value='Gửi xe văn phòng';[...t.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='Số tiền chi phí').value='120000';document.querySelector('#btnCostAddSt').click();return 1})()`); await sleep(2200);
  const q = await E(`(()=>{const rows=[...document.querySelectorAll('#stCosts tbody tr')];return {n:rows.length,cp:rows.filter(r=>r.classList.contains('st-cprow')).map(r=>r.textContent),foot:(document.querySelector('#stCosts tfoot tr')||{}).textContent||'',sum:[...document.querySelectorAll('#stSum b')].map(b=>b.textContent)[0]}})()`);
  T('bảng có 2 dòng, dòng mới ghi "(Không thuộc dự án)", xếp theo ngày', q.n === 2 && q.cp.length === 1 && /Không thuộc dự án/.test(q.cp[0]) && /Gửi xe văn phòng/.test(q.cp[0]) && /120\.000/.test(q.cp[0]), q);
  T('Cộng chi phí 620.000, Tổng chi 620.000', /Cộng chi phí\s*620\.000/.test(q.foot) && q.sum === '620.000', q);
  T('không vào chi phí dự án nào', (await A('list', { table: 'costs', project_id: pj.id })).data.length === 1);
  await pg.shot(SHOT + '/s128_1_khong_chon_du_an.png');
  console.log('— xem trước bản in');
  await E(`document.querySelector('#btnSettleSend').click();1`); await sleep(300);
  await E(`document.querySelector('#miStPreview').click();1`); await sleep(1800);
  const pv = await E(`(()=>{const f=document.querySelector('#stPreview iframe');const d=f&&f.contentDocument;return d?d.body.innerText:''})()`);
  T('bản in: khối "CHI PHÍ DỰ ÁN VÀ CHI PHÍ CHUNG", dòng chung không ghi dự án', /CHI PHÍ DỰ ÁN VÀ CHI PHÍ CHUNG/.test(pv) && /\(Gửi xe văn phòng\)\s*\n?\s*120\.000/.test(pv) && /Cước giao kính tủ\) – Noxh Đoàn Nhất/.test(pv), pv.slice(0, 900));
  await pg.shot(SHOT + '/s128_2_ban_in.png');
  await E(`document.querySelector('#modals .ov .mf button:last-child, #modals .ov button.x') && document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));1`); await sleep(500);
  console.log('— xóa dòng chung');
  await E(`location.hash='#/settles'`); await sleep(800); await E(`location.hash='#/settle/${sid}'`); await sleep(2000);
  await E(`document.querySelector('#stCosts tr.st-cprow button').click();1`); await sleep(500);
  await E(`[...document.querySelectorAll('#modals .mf button')].find(b=>/Xóa chi phí/.test(b.textContent)).click();1`); await sleep(1800);
  T('✕ xóa dòng chung: còn 1 dòng, tổng 500.000', await E(`document.querySelectorAll('#stCosts tr.st-cprow').length===0&&[...document.querySelectorAll('#stSum b')][0].textContent==='500.000'`));
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
