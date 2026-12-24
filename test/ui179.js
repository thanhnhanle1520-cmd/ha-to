// Bản 179: Google cấp vé đăng nhập còn sống ngắn (dưới 10 phút) → không mở cửa sổ Google ở mỗi lần bấm / gõ phím.
// Lỗi thật 24/12/2026 11:15–11:16: vé chỉ còn ~6 phút, mỗi lần bấm lại xin vé (thành công) → cửa sổ hiện hơn 30 lần.
const { launch, open } = require('./cdp'); const sleep = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const T = (n, c, x) => { if (c) { ok++; console.log('  ✓', n); } else { bad++; console.log('  ✗ FAIL:', n, JSON.stringify(x === undefined ? '' : x).slice(0, 500)); } };
(async () => {
  const c = await launch(); const pg = await open(c.port, 'http://127.0.0.1:8765/index.html?local=1'); await sleep(4000);
  const E = s => pg.ev(s), A = (a, p) => E(`api(${JSON.stringify(a)},${JSON.stringify(p || {})})`);
  for (let i = 0; i < 40; i++) { const r0 = await A('list', { table: 'customers' }); if (r0 && r0.ok) break; await sleep(500); }
  // Thư viện Google giả: __exp = số giây vé còn sống. conflict=true: chế độ thử không đồng bộ (đồng bộ sẽ thay vé giả bằng vé "local"). Đồng hồ chỉnh được bằng __tua.
  await E(`(()=>{const D=Date.now.bind(Date);window.__lech=0;Date.now=()=>D()+__lech;window.__tua=p=>{__lech+=p*60000};
    window.__n=0;window.__exp=357;window.__hatoAuthTest=1;HatoStore.state.conflict=true;
    window.google={accounts:{oauth2:{initTokenClient:o=>({requestAccessToken(){__n++;setTimeout(()=>window.__fail?o.error_callback({type:'popup_closed'}):o.callback({access_token:'tok'+__n,expires_in:__exp}),30)}})}}};return 1})()`);
  // bấm chuột và gõ phím n lần, trả về số lần cửa sổ Google mở
  const bam = async n => { const a = await E('__n'); for (let i = 0; i < n; i++) { await E(`document.querySelector('#view').dispatchEvent(${i % 2 ? `new KeyboardEvent('keydown',{key:'a',bubbles:true})` : `new PointerEvent('pointerdown',{bubbles:true})`});1`); await sleep(90); } return await E('__n') - a; };
  const phut = () => E(`HatoStore.auth.left()/60000`);
  const datVe = p => E(`HatoStore.auth.set({v:'cu',exp:Date.now()+${p}*60000});1`);

  console.log('— 1. Vé ngắn');
  await datVe(5); let n = await bam(8);
  T('Google trả vé còn ~6 phút, bấm/gõ 8 lần → cửa sổ mở đúng 1 lần', n === 1, { n });
  T('… dùng vé vừa nhận', Math.abs(await phut() - 5.95) < 0.2, await phut());
  await E(`__tua(3)`); n = await bam(6);
  T('còn ~3 phút → vẫn dùng tiếp, không mở cửa sổ', n === 0, { n });
  await E(`__exp=3599;__tua(2.3)`); n = await bam(6);
  T('còn dưới 1 phút → mở 1 lần, nhận vé 60 phút', n === 1 && await phut() > 59, { n, phut: await phut() });
  await E(`__tua(45)`); T('vé 60 phút, còn ~15 phút → không mở', await bam(4) === 0);
  await E(`__tua(6)`); n = await bam(4);
  T('vé 60 phút, còn dưới 10 phút → vẫn xin sớm như cũ, 1 lần', n === 1 && await phut() > 59, { n });

  console.log('— 2. Vé cực ngắn / bị từ chối ngay');
  await E(`__exp=20;__tua(2)`); await datVe(0.2); n = await bam(8);
  T('Google trả vé còn 20 giây → vẫn chỉ 1 lần mỗi phút', n === 1, { n });
  n = await bam(4); T('… bấm tiếp trong phút đó → không mở', n === 0, { n });
  await E(`__exp=3599;__tua(1.1)`); n = await bam(4);
  T('… sau 1 phút → xin lại 1 lần, được vé 60 phút', n === 1 && await phut() > 59, { n });
  await E(`__tua(2);HatoStore.state.needLogin=true;1`); n = await bam(4);
  T('đang báo "Chưa đồng bộ" → bấm là xin vé ngay', n === 1, { n });
  await E(`HatoStore.state.needLogin=true;1`); n = await bam(4);
  T('vừa nhận vé mà Drive vẫn từ chối → không mở liên tục', n === 0, { n });
  await E(`HatoStore.state.needLogin=false;1`);

  console.log('— 3. Dữ liệu cũ + tải lại trang');
  await E(`__exp=357;__tua(2)`); await datVe(5); await bam(1);
  const luu = await E(`JSON.parse(localStorage.getItem('hato_token'))`);
  T('vé lưu trong máy ghi là vé ngắn (tải lại trang vẫn nhớ)', luu.short === true && !!luu.v && luu.exp > 0, Object.keys(luu));
  await E(`__tua(1.5);HatoStore.auth.set({v:'',exp:0});1`); n = await bam(4);
  T('đọc lại vé ngắn từ máy → không mở cửa sổ', n === 0, { n });
  await E(`localStorage.setItem('hato_token',JSON.stringify({v:'cu178',exp:Date.now()+5*60000}));HatoStore.auth.set({v:'',exp:0});__exp=3599;1`); n = await bam(4);
  T('vé do bản 178 lưu (không có ghi chú ngắn) vẫn đọc được, xin vé mới 1 lần', n === 1, { n });

  console.log('— 4. Google không cấp vé');
  await E(`__fail=true;__tua(2)`); await datVe(5); n = await bam(6);
  T('đóng cửa sổ Google → 1 lần, chờ 1 phút như cũ', n === 1, { n });
  await E(`localStorage.removeItem('hato_token');delete window.google;window.__hatoAuthTest=0;HatoStore.state.conflict=false;1`);
  console.log('Lỗi console:', JSON.stringify(pg.logs)); console.log(ok + ' đạt, ' + bad + ' lỗi'); c.proc.kill(); process.exit(0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
