/* Bản 91: trang chạy thật (GitHub Pages) dùng index.html + code.js + sw.js ở THƯ MỤC GỐC.
   V87–V90 quên chép code.js → app báo "Hành động không hợp lệ: docHub". Bài này bắt lỗi đó. */
var fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
var ok = 0, bad = 0;
function t(name, cond, info) { if (cond) { ok++; console.log('  ✓ ' + name); } else { bad++; console.log('  FAIL ' + name + (info ? ': ' + info : '')); } }
function rd(p) { return fs.readFileSync(path.join(R, p), 'utf8').replace(/\r/g, ''); }
var src = rd('src/Code.gs'), goc = rd('code.js');
t('code.js gốc giống hệt src/Code.gs', goc === src, 'gốc ' + (goc.match(/APP_VERSION = '([^']+)'/) || [])[1] + ' / src ' + (src.match(/APP_VERSION = '([^']+)'/) || [])[1]);
['index.html', 'code.js', 'sw.js'].forEach(function (f) { t(f + ' gốc giống dist/' + f, fs.existsSync(path.join(R, 'dist', f)) && rd(f) === rd('dist/' + f)); });
// mọi lệnh giao diện gọi call('x') phải có ACTIONS.x trong code.js gốc (đúng lỗi docHub)
var acts = {}, m, re = /^ACTIONS\.(\w+) = /mg; while ((m = re.exec(goc))) acts[m[1]] = 1;
var miss = {}, inc = [], ri = /include\('(Js_\w+)'\)/g, y; while ((y = ri.exec(rd('src/Index.html')))) inc.push(y[1] + '.html');   // chỉ file trang thật nạp
inc.forEach(function (f) {
  var s = rd('src/' + f), r2 = /\bcall\('(\w+)'/g, x; while ((x = r2.exec(s))) if (!acts[x[1]]) miss[x[1]] = f;
});
t('mọi lệnh call(...) của giao diện có trong code.js gốc', !Object.keys(miss).length, JSON.stringify(miss));
t('code.js gốc có ACTIONS.docHub', !!acts.docHub);
console.log(ok + ' đạt, ' + bad + ' lỗi'); process.exit(bad ? 1 : 0);
