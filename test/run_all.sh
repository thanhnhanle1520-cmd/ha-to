#!/usr/bin/env bash
# Chạy toàn bộ kiểm thử. Dùng trên máy hoặc GitHub Actions.
#   bash test/run_all.sh          (tự build, tự mở máy chủ thử ở cổng 8765)
# Bài cần dữ liệu thật (/tmp/old.xlsx) tự bỏ qua nếu không có — dữ liệu khách KHÔNG đưa lên GitHub.
set -u
cd "$(dirname "$0")/.."
python3 build.py || exit 1
pkill -f "http.server 8765" 2>/dev/null; (python3 -m http.server 8765 --directory "$PWD/dist" >/dev/null 2>&1 &) ; sleep 1
FAIL=0; SUM=""
run() {
  local t=$1; pkill -f "remote-debugging-port=9333" 2>/dev/null
  local out; out=$(cd test && timeout 400 node "$t.js" 2>&1)
  local line; line=$(echo "$out" | grep -E "[0-9]+ đạt, [0-9]+ lỗi" | tail -1)
  if echo "$line" | grep -q " 0 lỗi" && ! echo "$out" | grep -q "CRASH" && ! echo "$out" | grep -qE "Lỗi console: \[.+\]"; then SUM="$SUM\n  ✓ $t: $line"; else FAIL=1; SUM="$SUM\n  ✗ $t: ${line:-không chạy xong}"; echo "$out" | grep -E "FAIL|CRASH|Lỗi console" | head -20; fi
}
for t in goc91 check_actions smoke merge_unit sync2 sync3 sync4 drive43 code43 ui43 money44 ui44 ui45 ui46 ui47 today48 ui48 lai49 ui49 dash50 ui50 ui51 bg52 ui52 tbl53 nhap54 copy55 ui55 ui56 coef57 bc58 ui58 draft59 ui60 ui62 giao63 ui63 ui64 ui66 xls67 ui69 ui70 ui72 ph71 ui68 ui73 ui74 ui76 ui77 ui79 ui80 ui81 ui82 ui83 in84 ui85 ui86 ui87 ui88 ui89 ui90 ui92 in95 ui95 bl96 ui96 bl98 ui98 ui99 bl100 ui100 ui101 bl102 ui102 bl103 ui104 bl105 ui105 bl106 ui106 bl107 bl109 bl111 bl112 bl113 bl116 bl118 bl119 bl120 bl121 bl122 bl126 bl124 bl125 bl128 bl133 ui107 ui108 ui109 ui110 ui111 ui112 ui113 ui114 ui115 ui116 ui117 ui118 ui119 ui120 ui121 ui122 ui123 ui124 ui125 ui127 ui126 ui128 ui129 ui130 ui131 ui132 ui134 ui135 ui136 ui137 ui138 ui139 bl140 ui140 ui141 ui142 ui143 ui144 bl145 bl146 ui147 ui148 ui149 ui150 ui151 ui152 bl153 bl154 bl155 ui155 bl156 bl157 ui157 bl158 ui158 bl159 ui159 bl160 ui160 bl161 ui161 bl163 ui163 bl164 ui164 ui165 ui166 ui173 bl168 ui168 bl169 ui169 bl170 ui170 bl171 ui171 bl172 ui172 bl174 bl175 ui175 bl176 ui176 ui177 ui178 ui179 bl180 ui180 ui181 ui182 ui183 ui184 bl185 ui185 ui186 ui187 ui188 ui189 ui190 ui191 bl192 ui193 bl194 ui194 ui195 ui196 ui197 bl198 ui198 bl199 ui199 bl200 ui200 bl201 ui201 bl202 ui202 bl203 ui203 bl204 ui204 bl205 ui205 ui206 ui207 ui208 ui209 ui210 bl210 ui211 bl211 ui212 bl212 ui213 ui214 ui215 ui216 ui217 ui10b ui12 ui15 ui16 ui17 ui18 ui19 ui20 ui21 ui22 ui23 ui24 ui25 ui26 ui27 ui28 ui29 ui30 ui31 ui32 ui33 ui34 ui35 ui36 ui38 ui39 ui40 ui42 ui1 bl218 ui218 ui218b ui219 ui220 ui221; do run $t; done
if [ -f /tmp/old.xlsx ]; then for t in ui4 ui10; do run $t; done; else SUM="$SUM\n  – bỏ qua ui4, ui10 (cần /tmp/old.xlsx)"; fi
pkill -f "http.server 8765" 2>/dev/null; pkill -f "remote-debugging-port=9333" 2>/dev/null
echo -e "KẾT QUẢ:$SUM"; exit $FAIL
