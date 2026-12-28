// Bản 199 (giao diện): ô tích "Tên theo khách" ở BG / HĐ / PO, tự điền tên đã dùng, bỏ tích có hỏi lại, phiếu giao có cột tên khách, hộp hỏi cập nhật nơi liên quan.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  const vp = (w, hh) => pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: hh, deviceScaleFactor: 1, mobile: w < 600 }); await vp(1440, 900);
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 2800); await NOPOP(); };
  const edit = async () => { await E(`(()=>{const b=document.getElementById('btnEdit');if(b&&!b.hidden)b.click();return 1})()`); await sleep(500); };
  const save = async () => { await E(`[...document.querySelectorAll('#acts button')].find(b=>/^\\s*Lưu/.test(b.textContent)&&!b.hidden).click();1`); await sleep(2500); };
  const heads = () => E(`[...document.querySelectorAll('table.le thead th')].map(x=>x.textContent.trim())`), vals = k => E(`[...document.querySelectorAll('table.le tbody [data-k="${k}"]')].map(x=>x.value)`);
  const tick = async () => { await E(`document.getElementById('ckKh').click();1`); await sleep(900); };
  const type = (k, i, v) => E(`(()=>{const e=document.querySelectorAll('table.le tbody [data-k="${k}"]')[${i}];e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();return 1})()`);
  const cu = (await A('save', { table: 'customers', rec: { name: 'Khách 199' } })).data, pj = (await A('save', { table: 'projects', rec: { name: 'DA 199', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const its = [{ name: 'Tủ chữa cháy lắp âm', spec: 'H1500 x W600 x D350 (mm)', unit: 'Cái', qty: 80, price: 1189000, cost: 800000 }, { name: 'Vòi chữa cháy DN50, 20m', unit: 'Cuộn', qty: 80, price: 553500, cost: 400000 }, { name: 'Lăng phun DN50', unit: 'Cái', qty: 80, price: 93000, cost: 70000 }];
  await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: [Object.assign({ name_kh: 'VOI-DN50-20M Cuộn vòi chữa cháy' }, its[1])] });
  const q = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 8 }, items: its })).data.quote;

  console.log('— 1. Báo giá');
  await go('#/quote/' + q.id); await edit();
  T('chưa tích: tiêu đề cột như cũ', (await heads()).includes('Tên hàng') && !(await heads()).some(x => /khách|NCC/.test(x)) && !(await E(`document.getElementById('ckKh').checked`)), await heads());
  await tick(); const hs = await heads();
  T('tích: có cột tên theo khách đứng trước cột Tên NCC (Ha To)', hs.indexOf('Tên hàng hóa (theo khách)') >= 0 && hs.indexOf('Tên hàng hóa (theo khách)') < hs.indexOf('Tên NCC (Ha To)'), hs);
  T('tự điền tên lần trước đã dùng cho đúng dòng, có ghi chú', (await vals('name_kh')).join('|') === '|VOI-DN50-20M Cuộn vòi chữa cháy|' && await E(`document.querySelectorAll('.kh-auto').length`) === 1, await vals('name_kh'));
  T('ô trống ghi rõ sẽ dùng tên NCC', await E(`document.querySelector('table.le tbody [data-k="name_kh"]').placeholder`) === 'Để trống thì dùng tên NCC');
  await type('name_kh', 0, 'Tủ chữa cháy trong nhà lắp âm, 1500x600x350mm'); await sleep(300);
  await pg.shot(SHOT + '/s199_1_bao_gia.png');
  await E(`document.querySelector('table.le tbody .le-no').click();1`); await sleep(500);
  T('hộp Chi tiết dòng có ô tên theo khách', await E(`(document.getElementById('leln_name_kh')||{}).value`) === 'Tủ chữa cháy trong nhà lắp âm, 1500x600x350mm'); await NOPOP();
  await tick(); T('bỏ tích khi đã có tên: hỏi lại, chưa mất gì', await E(`!!document.querySelector('.pop.ask')&&document.getElementById('ckKh').checked`) && (await vals('name_kh'))[0] !== '');
  await E(`[...document.querySelectorAll('.pop.ask button')].find(b=>b.textContent==='Bỏ tên').click();1`); await sleep(500);
  T('xác nhận: bỏ cột, tiêu đề về như cũ', !(await heads()).some(x => /khách|NCC/.test(x)) && !(await E(`document.getElementById('ckKh').checked`)));
  await E(`[...document.querySelectorAll('#toasts button')].find(b=>/Hoàn tác/.test(b.textContent)).click();1`); await sleep(500);
  T('hoàn tác: tên theo khách trở lại', (await vals('name_kh'))[0].indexOf('Tủ chữa cháy trong nhà') === 0 && await E(`document.getElementById('ckKh').checked`));
  await save(); await NOPOP(); const qi = (await A('get', { table: 'quotes', id: q.id })).data.items;
  T('lưu: tên theo khách ghi đúng dòng, tên NCC không đổi', qi[1].name_kh === 'VOI-DN50-20M Cuộn vòi chữa cháy' && qi[2].name_kh === '' && qi.map(x => x.name).join() === its.map(x => x.name).join(), qi);
  await vp(390, 844); await go('#/quote/' + q.id); T('điện thoại: không tràn ngang trang', await E(`document.documentElement.scrollWidth<=innerWidth`), await E(`document.documentElement.scrollWidth`)); await vp(1440, 900);

  console.log('— 2. HĐ, PO');
  const hd = (await A('convertQuote', { quote_id: q.id, type: 'HD' })).data.doc, hi = (await A('get', { table: 'docs', id: hd.id })).data.items;
  await go('#/doc/' + hd.id + '/lines', 3300); T('HĐ từ báo giá: cột tên theo khách tự hiện', (await heads()).includes('Tên hàng hóa (theo khách)'), await heads());
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO.199', parent_id: hd.id, sign_date: '2026-12-20', vat_pct: 8, ext: { po_kind: 'call' } }, items: hi.map(x => Object.assign({}, x, { id: '', ref_item_id: x.id, qty: 40 })) })).data.doc;
  await go('#/doc/' + po.id + '/lines', 3300); await edit(); await type('name_kh', 2, 'LANG-DN50'); await save();
  T('đổi tên ở PO rồi lưu: hỏi cập nhật HĐ và báo giá', await E(`(()=>{const m=document.getElementById('khSync');return m?m.innerText:''})()`).then(t => /LANG-DN50/.test(t) && /HĐ|HD/.test(t) && /BG/.test(t)), await E(`(document.getElementById('khSync')||{}).innerText`));
  await pg.shot(SHOT + '/s199_2_hoi_cap_nhat.png');
  await E(`document.getElementById('btnKhOk').click();1`); await sleep(2500);
  T('bấm Cập nhật: HĐ và báo giá theo tên mới', (await A('get', { table: 'docs', id: hd.id })).data.items[2].name_kh === 'LANG-DN50' && (await A('get', { table: 'quotes', id: q.id })).data.items[2].name_kh === 'LANG-DN50');
  await NOPOP();

  console.log('— 3. Phiếu giao');
  await go('#/delivery/new?project=' + pj.id + '&doc=' + po.id, 3800);
  T('phiếu giao mới: có cột tên theo khách, lấy theo PO', (await heads()).includes('Tên hàng hóa (theo khách)') && (await vals('name_kh')).includes('LANG-DN50'), [await heads(), await vals('name_kh')]);
  await pg.shot(SHOT + '/s199_3_phieu_giao.png');
  const g = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-24', status: 'NHAP' }, items: (await A('get', { table: 'docs', id: po.id })).data.items.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, model: i.model, unit: i.unit, qty: 5 })) })).data.delivery;
  for (const [k, id] of [['quote', q.id], ['bbgh', g.id], ['hd', hd.id]]) {
    const html = (await A('export', { kind: k, id, format: 'html', print: 1, print_view: 1 })).data.html;
    const over = await E(`new Promise(r=>{const f=document.createElement('iframe');f.style.cssText='width:900px;height:1200px;position:fixed;left:0;top:0;background:#fff;z-index:9999';f.id='pv';document.querySelectorAll('#pv').forEach(x=>x.remove());document.body.appendChild(f);f.srcdoc=${JSON.stringify(html)};f.onload=()=>setTimeout(()=>{const d=f.contentDocument;r(d.documentElement.scrollWidth-d.documentElement.clientWidth)},400)})`);
    T('bản in ' + k + ' không tràn khổ giấy', over <= 0, over); await pg.shot(SHOT + '/s199_in_' + k + '.png');
  }
  T('không có lỗi trên trang', (pg.errors || []).length === 0, pg.errors);
  console.log(`\n${ok} đạt, ${bad} lỗi`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
