// Bản 160: In / Xuất HĐ Mẫu Ha To có 2 bản — "HĐ gửi khách (bôi vàng)" và "HĐ bản ký"; Word giữ chữ bôi vàng (w:highlight).
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const zlib = require('zlib');
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
function docXml(b64) {      // lấy word/document.xml trong .docx (zip)
  const b = Buffer.from(b64, 'base64'); let i = 0;
  while (i < b.length - 30 && b.readUInt32LE(i) === 0x04034b50) {
    const m = b.readUInt16LE(i + 8), cs = b.readUInt32LE(i + 18), nl = b.readUInt16LE(i + 26), xl = b.readUInt16LE(i + 28), nm = b.slice(i + 30, i + 30 + nl).toString(), d = b.slice(i + 30 + nl + xl, i + 30 + nl + xl + cs);
    if (nm === 'word/document.xml') return (m === 8 ? zlib.inflateRawSync(d) : d).toString();
    i += 30 + nl + xl + cs;
  }
  return '';
}
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  const NOPOP = () => E(`document.querySelectorAll('#modals .ov,#toasts .toast').forEach(x=>x.remove());1`);
  const go = async (hash, ms) => { await E(`MEMO={};location.hash=${JSON.stringify(hash)}`); await sleep(ms || 3000); await NOPOP(); };
  const cu = (await A('save', { table: 'customers', rec: { name: 'Công ty In HĐ 160', address: '5 Nguyễn Huệ' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'DA 160', customer_id: cu.id, status: 'Đang chào giá' } })).data;
  const qt = (await A('save', { table: 'quotes', rec: { project_id: pj.id, customer_id: cu.id, vat_pct: 10, status: 'DA_GUI' }, items: [{ name: 'Tủ chữa cháy', unit: 'Cái', qty: 2, price: 1000000 }] })).data.quote;
  const hd = (await A('convertQuote', { quote_id: qt.id, type: 'HD' })).data.doc;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await go('#/doc/' + hd.id);
  await E(`document.getElementById('btnDocPrint').click()`); await sleep(300);
  const labels = await E(`[...document.querySelectorAll('.pop .mh,.pop [class*=head],.pop b')].map(x=>x.textContent).join('|')+'#'+document.querySelector('.pop').textContent`);
  T('In / Xuất có nhóm "HĐ gửi khách (bôi vàng)" và "HĐ bản ký"', /HĐ gửi khách \(bôi vàng\)/.test(labels) && /HĐ bản ký/.test(labels), labels);
  T('có 4 mục PDF/Word cho 2 bản', await E(`['miHdkPdf','miHdkDoc','miHdPdf','miHdDoc'].every(i=>document.querySelector('.pop #'+i))`));
  await pg.shot(SHOT + '/s160_1_menu_in.png');
  await E(`document.querySelector('.pop #miHdkPdf').click()`); await sleep(2500);
  T('xem trước bản gửi khách có chữ bôi vàng', await E(`(()=>{const f=document.querySelector('.ov iframe');return !!f&&/background:#ffff00/.test(f.srcdoc||'')})()`));
  await pg.shot(SHOT + '/s160_2_xem_truoc_gui_khach.png');
  await NOPOP();
  const wk = await E(`call('export',{kind:'hdk',id:${JSON.stringify(hd.id)},format:'doc'}).then(DocxWrite.convert).then(r=>({name:r.name,b:r.base64}))`);
  const ws = await E(`call('export',{kind:'hd',id:${JSON.stringify(hd.id)},format:'doc'}).then(DocxWrite.convert).then(r=>({name:r.name,b:r.base64}))`);
  const xk = docXml(wk.b), xs = docXml(ws.b);
  T('Word bản gửi khách: tên file _GuiKhach.docx', /_GuiKhach\.docx$/.test(wk.name), wk.name);
  T('Word bản gửi khách có chữ highlight vàng', /<w:highlight w:val="yellow"\/>/.test(xk), xk.length);
  T('Word bản ký không highlight', xs.length > 1000 && !/w:highlight/.test(xs), xs.length);
  console.log(`\n${ok} đạt, ${bad} lỗi`); await c.close?.(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
