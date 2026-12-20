// Bản 114: bảng chọn hàng — tên hàng xuống dòng tối đa 2 dòng ("…", rê chuột xem đủ, bấm mở), cột số gọn, không cuộn ngang.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 700)); } };
const SHOT = process.env.SHOT_DIR || '/tmp';
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4500);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  await pg.send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 950, deviceScaleFactor: 1, mobile: false });
  const cu = (await A('save', { table: 'customers', rec: { name: 'Searefico' } })).data;
  const pj = (await A('save', { table: 'projects', rec: { name: 'Khu du lịch Sonasea', customer_id: cu.id, status: 'Đang thực hiện' } })).data;
  const LONG = 'Tủ trong nhà 1200*1200*400 mm 1.2 ly + Búa tạ 5kg (cán dài 50cm) theo TT150/2020 BCA + Rìu cứu nạn (nặng 2kg, cán dài 90cm) theo TT150/2020 BCA + Xà beng 1m (1 đầu nhọn, 1 đầu dẹt) + Cưa tay + Kìm cộng lực chữa cháy - Dài 60 cm, tải cắt 60 kg + Thang dây 3 m + Mặt nạ phòng độc + Đèn pin chuyên dụng + Găng tay chống cháy theo TT150/2020 BCA (bộ đầy đủ theo danh mục kèm hồ sơ)';
  const hd = (await A('save', { table: 'docs', rec: { type: 'HD', project_id: pj.id, customer_id: cu.id, sign_date: '2026-06-01', vat_pct: 10 }, items: [{ name: LONG, unit: 'Cái', qty: 13, price: 2000000 }, { name: 'Cuộn vòi chữa cháy D50 - 20 m', model: 'CV50-20/16', unit: 'Cuộn', qty: 30, price: 500000 }] })).data.doc;
  await E(`MEMO={};reloadLookups()`); await sleep(400);
  await E(`MEMO={};location.hash='#/delivery/new?project=${pj.id}'`); await sleep(3200);
  await E(`(()=>{const s=document.querySelector('.pickbar select');s.value=${JSON.stringify(hd.id)};s.dispatchEvent(new Event('change',{bubbles:true}));return 1})()`); await sleep(600);
  const m = await E(`(()=>{const tb=document.querySelector('#dlLines .pickbar').parentNode.querySelector('.tw');const t=tb.querySelector('table');const td=t.querySelector('tbody td.nm .nm2');const lh=parseFloat(getComputedStyle(td).lineHeight);return {sw:tb.scrollWidth,cw:tb.clientWidth,h:td.getBoundingClientRect().height,lh:lh,title:td.title,right:[...t.querySelectorAll('thead th')].map(x=>Math.round(x.getBoundingClientRect().right)).pop(),boxR:Math.round(tb.getBoundingClientRect().right)}})()`);
  T('bảng "Lấy hàng còn lại" không cuộn ngang', m.sw <= m.cw + 2, m);
  T('tên dài hiện tối đa 2 dòng', m.h <= m.lh * 2 + 3, m);
  T('rê chuột xem đủ tên (title)', m.title === LONG);
  await E(`window.scrollTo(0,document.querySelector('#dlLines').getBoundingClientRect().top+scrollY-60);1`); await sleep(300);
  await pg.shot(SHOT + '/s114_1_lay_hang_con_lai.png');
  const ck = await E(`(()=>{const e=document.querySelector('#dlLines td.nm .nm2');e.click();const c=getComputedStyle(e);return [e.className,e.textContent.length,c.display,c.webkitLineClamp,e.scrollHeight,e.offsetWidth,c.whiteSpace].join('|')})()`); await sleep(200);
  const h2 = await E(`document.querySelector('#dlLines td.nm .nm2').getBoundingClientRect().height`);
  T('bấm vào tên → mở đủ (cao hơn 2 dòng)', h2 > m.lh * 2 + 3, {h2, ck});
  console.log('— Nhập nhanh đợt giao (tab Giao hàng của HĐ)');
  await E(`MEMO={};location.hash='#/doc/${hd.id}'`); await sleep(3200);
  await E(`(()=>{const b=[...document.querySelectorAll('.tabbar button, [role=tab]')].find(x=>/Hồ sơ giao hàng|Giao hàng/.test(x.textContent));b&&b.click();return 1})()`); await sleep(1500);
  await E(`(()=>{const q=document.getElementById('quickDeliv');if(q&&!q.getClientRects().length)document.getElementById('btnDlAdd').click();return 1})()`); await sleep(400);      // bản 151: đang xem → ô nhập đợt giao gập, bấm + Thêm đợt giao
  const q = await E(`(()=>{const td=[...document.querySelectorAll('#view td.nm')].find(x=>x.offsetParent);if(!td)return null;const tw=td.closest('.tw');return {sw:tw.scrollWidth,cw:tw.clientWidth,sub:[...document.querySelectorAll('#view td.nm .nm-sub')].map(x=>x.textContent)}})()`);
  T('nhập nhanh đợt giao: tên gọn, không cuộn ngang, model ở dòng nhỏ', q && q.sw <= q.cw + 2 && q.sub.includes('CV50-20/16'), q);
  await pg.shot(SHOT + '/s114_2_nhap_nhanh.png');
  console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc && c.proc.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('LỖI', e); process.exit(1); });
