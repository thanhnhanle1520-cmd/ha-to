// Bản 130: phiếu xuất xưởng lấy Quy cách từ dòng HĐ/PO ("H1200 x W700 x D220 (mm)"), ngày xuất xưởng mặc định = ngày giao − 1. Mẫu in giữ nguyên.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty CP Xây lắp Phú Mỹ' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Nhà máy Phú Mỹ 3', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  const po = (await A('save', { table: 'docs', rec: { type: 'PO', project_id: pj.id, customer_id: cu.id, doc_no: 'PO-PM3', sign_date: '2026-12-01', vat_pct: 10 }, items: [
    { name: 'Tủ chữa cháy âm tường', spec: 'H1200 x W700 x D220 (mm), dày 1,0 mm, Sơn tĩnh điện đỏ, Âm tường', brand: 'Ha To', unit: 'Cái', qty: 12, price: 2500000 },
    { name: 'Bảng tiêu lệnh PCCC, KT 400x300x5', unit: 'Cái', qty: 5, price: 120000 }] })).data.doc;
  const its = (await A('get', { table: 'docs', id: po.id })).data.items;
  const dl = (await A('save', { table: 'deliveries', force: true, rec: { project_id: pj.id, date: '2026-12-18', status: 'DA_GIAO', receiver: 'Anh Tâm' }, items: its.map(i => ({ doc_id: po.id, doc_item_id: i.id, name: i.name, unit: 'Cái', qty: i.qty })) })).data.delivery;

  console.log('— 1. Đọc phiếu giao: kèm quy cách của dòng HĐ/PO');
  const g = (await A('get', { table: 'deliveries', id: dl.id })).data;
  T('dòng giao có spec lấy từ dòng PO', g.items[0].spec === 'H1200 x W700 x D220 (mm), dày 1,0 mm, Sơn tĩnh điện đỏ, Âm tường' && g.items[1].spec === '', g.items.map(x => x.spec));
  const raw = await E(`readTable_('DELIVERY_ITEMS').filter(x=>x.delivery_id===${JSON.stringify(dl.id)}).map(x=>'spec' in x)`);
  T('bảng DELIVERY_ITEMS không thêm cột spec (không đổi cấu trúc)', raw.every(x => !x), raw);

  console.log('— 2. Hộp Xuất xưởng: chọn BBGH → tự điền');
  await E(`MEMO={};location.hash='#/project/${pj.id}/certs'`); await sleep(2500);
  await E(`entityModal('certs',${JSON.stringify(pj.id)},{delivery_id:${JSON.stringify(dl.id)}},function(){})`); await sleep(2500);
  const st = await E(`(()=>{const m=document.querySelector('#modals');const v=k=>{const i=[...m.querySelectorAll('label')].find(l=>l.textContent.startsWith(k));return i&&i.querySelector('input').value};return {date:v('Ngày xác nhận'),lab:[...m.querySelectorAll('label')].map(l=>l.textContent).find(t=>/Ngày xác nhận/.test(t))}})()`);
  /* bản 205: mở từng thiết bị, đọc bảng điền */
  const readCert = async () => { const o = [], n = await E(`document.querySelectorAll('#certList tr[data-i]').length`); for (let i = 0; i < n; i++) { await E(`document.querySelectorAll('#certList tr[data-i]')[${i}].dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`); await sleep(250); o.push(await E(`(()=>{const m=document.querySelector('#certListMd'),v=k=>(m.querySelector('#lcm_'+k)||{}).value;return {name:v('name'),spec:v('spec'),qty:v('qty'),p:[...m.querySelectorAll('.cert-tw tbody tr')].map(r=>[...r.querySelectorAll('input')].map(x=>x.value))}})()`)); await E(`[...document.querySelectorAll('#modals .ov')].pop()._close()`); await sleep(80); } return o; };
  { const a = await readCert(); st.specs = a.map(x => x.spec); st.dims = a.map(x => x.p[0][1]); st.p1 = a[0].p.map(r => r[0] + '=' + r[1] + '|' + r[3]); }
  T('ngày xuất xưởng mặc định 17/12 (ngày giao 18/12 trừ 1)', st.date === '2026-12-17', st);
  T('nhãn ghi rõ "trước ngày giao 1 ngày"', /trước ngày giao 1 ngày/.test(st.lab), st.lab);
  T('cột Mô tả / kích thước = quy cách của dòng PO', st.specs[0] === 'H1200 x W700 x D220 (mm), dày 1,0 mm, Sơn tĩnh điện đỏ, Âm tường', st.specs);
  T('dòng thông số Kích thước = "H1200 x W700 x D220 (mm)"', st.dims[0] === 'H1200 x W700 x D220 (mm)', st.dims);
  T('dòng cũ ghi kích thước trong tên (400x300x5) vẫn tách được', st.dims[1] === '400 x 300 x 5 (mm)' && st.specs[1] === 'KT 400x300x5', st);
  T('dòng mẫu Độ dày / Màu sơn lấy theo quy cách (1,0 mm; Sơn tĩnh điện màu đỏ)', st.p1.some(x => /^Độ dày.*=1,0 mm\|/.test(x)) && st.p1.some(x => /^Màu sơn.*=Sơn tĩnh điện màu đỏ\|$/.test(x)), st.p1);
  await pg.shot(SHOT + '/s130_1_xuat_xuong.png');
  console.log('— 3. Sửa tay ngày rồi lưu');
  await E(`(()=>{const i=[...document.querySelectorAll('#modals label')].find(l=>l.textContent.startsWith('Ngày xác nhận')).querySelector('input');i.value='2026-12-15';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  await E(`[...document.querySelectorAll('#modals button')].find(b=>/^Lưu/.test(b.textContent)).click()`); await sleep(2000);
  const cs = (await A('list', { table: 'certs', project_id: pj.id })).data;
  T('lưu đúng ngày sửa tay 15/12', cs.length === 1 && String(cs[0].issue_date).slice(0, 10) === '2026-12-15', cs.map(x => x.issue_date));
  const ex = await A('export', { kind: 'cnxx', id: cs[0].id, format: 'html' });
  T('mẫu in giữ nguyên tiêu đề, có kích thước H1200 x W700 x D220 (mm)', ex.ok && /PHIẾU CHỨNG NHẬN XUẤT XƯỞNG/.test(ex.data.html) && /H1200 x W700 x D220 \(mm\)/.test(ex.data.html), ex.ok ? '' : ex);
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
