/* PHÂN HỆ PHÂN PHỐI VĂN BẢN - giao diện độc lập (tab "📨 Phân phối"). */
(() => {
const $p = s => document.querySelector(s);
const E = s => (s ?? "").toString().replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const G = async u => (await fetch(u)).json();
const P = async (u, d) => { const r = await fetch(u, {method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(d||{})});
  if(r.status === 401){ location.href = "/dang-nhap"; throw new Error("Cần đăng nhập quản trị"); }   // đổi cấu hình phân phối phải đăng nhập
  return r.json(); };
const TB = t => (typeof thongBao === "function" ? thongBao(t) : alert(t));
const VT = {CT:"Chủ trì", PH:"Phối hợp", NB:"Nhận để biết"};
let ST = {loc:"cho", tq:null, ds:[], danhBa:[], quyTac:[], chon:new Set(), moCaiDat:false, sua:null};

const css = `
#ppGoc .pp-dau{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
#ppGoc .pp-logo{width:54px;height:54px;border-radius:15px;background:linear-gradient(145deg,#7c3aed,#0a3d91);display:grid;place-items:center;font-size:26px;box-shadow:0 10px 22px rgba(10,61,145,.25)}
#ppGoc h1{margin:0;font-size:24px;letter-spacing:.3px;text-transform:uppercase;color:#0a3d91}
#ppGoc .pp-che-do{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-left:8px;vertical-align:middle}
.pp-cd-de_xuat{background:#e8f0ff;color:#0a3d91}.pp-cd-dien_tap{background:#fff4dc;color:#8a5a00}.pp-cd-chuyen_that{background:#fdeaea;color:#b42318}
#ppGoc .pp-o{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin:14px 0}
#ppGoc .pp-so{background:#fff;border:1px solid var(--vien);border-radius:14px;padding:12px 14px}
#ppGoc .pp-so b{display:block;font-size:26px;color:#0a3d91;line-height:1.2}#ppGoc .pp-so span{font-size:12px;color:var(--phu)}
#ppGoc .pp-so.do b{color:#c62828}#ppGoc .pp-so.cam b{color:#d97706}#ppGoc .pp-so.la b{color:#15803d}
#ppGoc table.pp-bang{width:100%;border-collapse:separate;border-spacing:0}
#ppGoc .pp-bang th{font-size:12px;color:var(--phu);text-align:left;padding:8px;border-bottom:1px solid var(--vien);background:#f8faff}
#ppGoc .pp-bang td{padding:10px 8px;border-bottom:1px solid #eef1f7;vertical-align:top}
#ppGoc .pp-chip,.pp-hop .pp-chip{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;margin:0 4px 4px 0;background:#eef2fb}
.pp-CT{background:#0a3d91!important;color:#fff}.pp-PH{background:#e3f7ee!important;color:#11734b}.pp-NB{background:#f1f5f9!important;color:#475569}
#ppGoc .pp-tt{font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;white-space:nowrap;background:#eef2fb}
.pp-tt-cho_duyet{background:#e8f0ff!important;color:#0a3d91}.pp-tt-dien_tap_ok{background:#fff4dc!important;color:#8a5a00}
.pp-tt-da_chuyen{background:#e3f7ee!important;color:#11734b}.pp-tt-loi,.pp-tt-bi_chan{background:#fdeaea!important;color:#b42318}
.pp-tt-mat{background:#3b0764!important;color:#fff}.pp-tt-dang_thuc_hien,.pp-tt-da_duyet,.pp-tt-cho_de_xuat{background:#ede9fe!important;color:#5b21b6}
#ppGoc .pp-mo{color:var(--phu);font-size:12px}
#ppGoc .pp-canh{background:#fffaf0;border:1px solid #f5d48a;color:#8a5a00;border-radius:12px;padding:10px 14px;margin:8px 0}
#ppGoc .pp-loi{background:#fff6f6;border-color:#f5c2c2;color:#b42318}
#ppGoc .pp-loc button{border:1px solid var(--vien);background:#fff;padding:6px 12px;border-radius:999px;cursor:pointer;font:inherit}
#ppGoc .pp-loc button.on{background:#0a3d91;color:#fff;border-color:#0a3d91}
#ppGoc .pp-cd{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#ppGoc label.pp-l{display:block;font-size:12px;color:var(--phu);margin:8px 0 4px}
#ppGoc input[type=text],#ppGoc input[type=password],#ppGoc input[type=number],#ppGoc textarea,#ppGoc select{width:100%;box-sizing:border-box}
.pp-nen{position:fixed;inset:0;background:rgba(8,20,48,.45);display:flex;align-items:flex-start;justify-content:center;z-index:50;overflow:auto;padding:40px 12px}
.pp-hop{background:#fff;border-radius:18px;max-width:920px;width:100%;padding:22px;box-shadow:0 30px 80px rgba(0,0,0,.25)}
.pp-nguoi-dong{display:grid;grid-template-columns:1fr 150px 130px 34px;gap:8px;align-items:center;margin-bottom:6px}
.pp-anh{max-width:100%;border:1px solid var(--vien);border-radius:10px;margin-top:8px}
#ppGoc .pp-nhanh{display:grid;grid-template-columns:58px 1fr;gap:5px 8px;align-items:center;margin-bottom:6px}
#ppGoc .pp-nhanh label{font-size:12px;color:var(--phu)}
#ppGoc .pp-nhanh select,#ppGoc .pp-nhanh input{padding:5px 8px}
.pp-tabs{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:12px 0 8px;border-bottom:2px solid #eef1f7}
.pp-tabs button{border:0;background:none;padding:8px 14px;font:inherit;font-weight:600;color:var(--phu);cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px}
.pp-tabs button.on{color:#b42318;border-bottom-color:#b42318}
.pp-chon{width:100%;border-collapse:collapse}
.pp-chon th{position:sticky;top:0;background:#f3f6fc;font-size:12px;color:var(--phu);padding:8px 6px;text-align:left}
.pp-chon td{padding:7px 6px;border-bottom:1px solid #eef1f7;vertical-align:middle}
.pp-chon th.c,.pp-chon td.c{text-align:center;width:54px}
.pp-chon tr.dang-chon{background:#f0f6ff}
.pp-chon input[type=checkbox]{width:17px;height:17px}
`;
const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

function khung(){
  const g = $p("#ppGoc"); if(!g || g.dataset.ok) return; g.dataset.ok = 1;
  g.innerHTML = `
  <div class="pp-dau">
    <div class="pp-logo">📨</div>
    <div style="flex:1;min-width:300px"><h1>Phân phối văn bản <span id="ppCheDo" class="pp-che-do"></span></h1>
      <div class="pp-mo" id="ppDong1">Đang tải…</div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn chinh" onclick="PP.viec('quet')">⟳ Quét ngay</button>
      <button class="btn" onclick="PP.viec('danh-ba')" id="ppNutDB">👥 Danh bạ</button>
      <button class="btn" onclick="PP.viec('de-xuat-tat-ca')">🤖 Đề xuất tất cả</button>
      <button class="btn" onclick="PP.caiDat()">⚙ Cài đặt phân phối</button>
    </div>
  </div>
  <div id="ppCanh"></div>
  <div class="pp-o" id="ppO"></div>
  <div id="ppNhac"></div>
  <div class="the" id="ppKhungCaiDat" style="display:none;margin-bottom:16px"></div>
  <div class="the">
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
      <div class="pp-loc" id="ppLoc">
        <button data-l="cho" class="on">Đang chờ</button><button data-l="da_chuyen">Đã chuyển</button>
        <button data-l="khac">Đã xử lý trên dhtn / bỏ qua</button><button data-l="">Tất cả</button></div>
      <span style="margin-left:auto" class="pp-mo" id="ppDaChon"></span>
      <button class="btn la" onclick="PP.duyetLo()">✓ Chuyển các mục đã chọn</button>
      <button class="btn chinh" id="ppNutTatCa" onclick="PP.chuyenTatCa()">➤ Chuyển tất cả</button>
    </div>
    <div id="ppDS"></div>
  </div>
  <div class="the" style="margin-top:16px"><h2 style="margin-top:0">Nhật ký phân phối</h2><div id="ppNK" style="max-height:320px;overflow:auto"></div></div>`;
  g.querySelectorAll("#ppLoc button").forEach(b => b.onclick = () => {
    ST.loc = b.dataset.l; g.querySelectorAll("#ppLoc button").forEach(x => x.classList.toggle("on", x===b)); taiDS(); });
}

async function tai(){
  khung();
  try{ ST.tq = await G("/api/pp/tong-quan"); }catch(e){ $p("#ppDong1").textContent = "Phân hệ phân phối chưa chạy"; return; }
  const t = ST.tq, c = t.cau_hinh, tk = t.tai_khoan, rb = t.robot, d = t.dem, dh = t.nhac_han.dhtn || {};
  const ten = {de_xuat:"CHỈ ĐỀ XUẤT", dien_tap:"DIỄN TẬP", chuyen_that:"CHUYỂN THẬT"}[c.che_do];
  const cd = $p("#ppCheDo"); cd.textContent = ten; cd.className = "pp-che-do pp-cd-" + c.che_do;
  $p("#ppDong1").innerHTML = (tk.da_luu ? `Người chuyển: <b>${E(tk.ho_ten || tk.tai_khoan_che)}</b>${tk.ho_ten?` (${E(tk.tai_khoan_che)})`:''}` : `<b style="color:#c62828">Chưa khai tài khoản người chuyển</b>`)
    + ` · Quét gần nhất: ${E(rb.lan_quet || "chưa")}` + (c.bat ? ` · tự quét ${c.chu_ky_phut} phút/lần` : ` · tự quét: tắt`)
    + (rb.dang_lam ? ` · <b style="color:#5b21b6">🤖 robot đang: ${E({quet:"quét danh sách",danh_ba:"đọc danh bạ",de_xuat:"đề xuất",thuc_hien:"thao tác dhtn"}[rb.dang_lam.viec]||rb.dang_lam.viec)} (từ ${E(rb.dang_lam.tu)})</b>` : "")
    + (rb.cho ? ` · ${rb.cho} việc chờ` : "");
  $p("#ppNutDB").textContent = `👥 Danh bạ (${t.don_vi||0} đơn vị · ${t.danh_ba} người)`;
  const canh = [];
  if(!tk.da_luu) canh.push(`<div class="pp-canh">🔐 Chưa khai tài khoản <b>người chuyển văn bản</b>. Bấm <a href="#" onclick="PP.caiDat(true);return false">⚙ Cài đặt phân phối</a> để khai (tài khoản riêng, mã hoá).</div>`);
  if(tk.dang_nhap && tk.dang_nhap.ok===false) canh.push(`<div class="pp-canh pp-loi">✗ Đăng nhập dhtn (người chuyển) lỗi lúc ${E(tk.dang_nhap.luc)}: ${E(tk.dang_nhap.tb)}. <a href="#" onclick="PP.tk('thu-lai');return false">Thử lại</a></div>`);
  if(tk.da_luu && !t.quy_tac) canh.push(`<div class="pp-canh">📋 Chưa khai <b>quy tắc phân công</b> - AI vẫn đề xuất theo danh bạ, nhưng nên khai quy tắc để chính xác hơn (⚙ Cài đặt phân phối).</div>`);
  if(c.che_do==="dien_tap") canh.push(`<div class="pp-canh">🧪 Đang ở chế độ <b>DIỄN TẬP</b>: bấm chuyển thì robot điền đầy đủ trên dhtn, chụp ảnh rồi bấm Hủy bỏ, <b>chưa chuyển thật</b>. Muốn robot chuyển thật: <a href="#" onclick="PP.caiDat(true);return false">⚙ Cài đặt phân phối</a> → chọn «Chuyển thật» và tích xác nhận.</div>`);
  if(c.che_do==="chuyen_that") canh.push(`<div class="pp-canh pp-loi">⚠ Đang ở chế độ <b>CHUYỂN THẬT</b>: văn bản được duyệt sẽ được robot chuyển thật trên dhtn.</div>`);
  $p("#ppCanh").innerHTML = canh.join("");
  const o = (n, ten, cls="") => `<div class="pp-so ${cls}"><b>${n??0}</b><span>${ten}</span></div>`;
  $p("#ppO").innerHTML = o(d.cho_duyet, "Chờ duyệt") + o(d.dien_tap_ok, "Diễn tập đạt", "cam") + o(d.da_chuyen, "Đã chuyển", "la")
    + o((d.loi||0)+(d.bi_chan||0), "Lỗi / bị chặn", "do") + o(dh["Sắp đến hạn"], "dhtn: sắp đến hạn", "cam") + o(dh["Quá hạn xử lý"], "dhtn: quá hạn", "do");
  const nh = t.nhac_han.ds;
  $p("#ppNhac").innerHTML = nh.length ? `<div class="the" style="margin-bottom:16px;border-left:4px solid #d97706"><h2 style="margin-top:0">⏰ Nhắc hạn xử lý</h2>`
    + nh.map(x => `<div style="padding:4px 0"><b style="color:${x.con_ngay<0?'#c62828':'#d97706'}">${x.con_ngay<0?`Quá hạn ${-x.con_ngay} ngày`:x.con_ngay===0?'Hạn hôm nay':`Còn ${x.con_ngay} ngày`}</b> · ${E(x.so_hieu)} · ${E((x.trich_yeu||'').slice(0,110))} · hạn ${E(x.han)} · chủ trì: ${E(x.nguoi||'—')} <span class="pp-mo">(${E(x.trang_thai)})</span></div>`).join("") + `</div>` : "";
  const sp = document.querySelector('nav button[data-tab="phanphoi"] .so');
  if(sp){ const n = d.cho_duyet||0; sp.textContent = n; sp.classList.toggle("an", !n); }
  if(!ST.daNapDB){ ST.danhBa = await G("/api/pp/danh-ba"); ST.quyTac = await G("/api/pp/quy-tac"); ST.daNapDB = ST.danhBa.length > 0 && ST.danhBa.length === (t.danh_ba + (t.don_vi||0)); }
  await taiDS();
  const nTC = dsChuyenDuoc().length, nut = $p("#ppNutTatCa");
  nut.textContent = (c.che_do === "chuyen_that" ? "➤ Chuyển tất cả" : c.che_do === "dien_tap" ? "▶ Diễn tập tất cả" : "Chỉ đề xuất") + (nTC ? ` (${nTC})` : "");
  nut.disabled = !nTC || c.che_do === "de_xuat";
  const nk = await G("/api/pp/nhat-ky");
  $p("#ppNK").innerHTML = `<table class="pp-bang"><tr><th>Thời gian</th><th>Hành động</th><th>Chi tiết</th></tr>` + nk.slice(0,80).map(n =>
    `<tr><td class="pp-mo" style="white-space:nowrap">${E(n.luc)}</td><td style="${n.muc==='ERROR'?'color:#c62828':n.muc==='WARN'?'color:#b45309':''}"><b>${E(n.hanh_dong)}</b></td><td style="white-space:pre-wrap">${E((n.chi_tiet||'').slice(0,300))}</td></tr>`).join("") + `</table>`;
  if(ST.moCaiDat) veCaiDat();
}

async function taiDS(){
  ST.ds = await G("/api/pp/van-ban?loc=" + ST.loc);
  ST.chon = new Set([...ST.chon].filter(id => ST.ds.some(v => v.id===id)));
  const rows = ST.ds.map((v, i) => {
    const dx = v.de_xuat || {};
    const nguoi = (dx.nguoi_nhan||[]).map(n => `<span class="pp-chip pp-${n.vai_tro}" title="${E(n.chuc_danh)} - ${E(n.don_vi)}">${n.loai==="don_vi"?"🏢 ":""}${E(n.ten)} · ${n.vai_tro}${n.yeu_cau_tra_loi?' ↩':''}</span>`).join("") || '<span class="pp-mo">—</span>';
    const coTheDuyet = ["cho_duyet","dien_tap_ok","loi"].includes(v.trang_thai) && (dx.nguoi_nhan||[]).length;
    const anh = v.anh_dien ? ` <a href="/pp/anh/${E(v.anh_dien)}" target="_blank">🖼 ảnh điền</a>` : "";
    const anh2 = v.anh_sau ? ` <a href="/pp/anh/${E(v.anh_sau)}" target="_blank">🖼 ảnh sau</a>` : "";
    return `<tr>
      <td>${coTheDuyet?`<input type="checkbox" ${ST.chon.has(v.id)?'checked':''} onchange="PP.chon(${v.id},this.checked)">`:''}</td>
      <td class="pp-mo">${i+1}</td>
      <td style="max-width:380px"><b>${E(v.so_hieu)}</b> <span class="pp-mo">· ${E(v.co_quan)}</span><div>${E(v.trich_yeu)}</div>
        <div class="pp-mo">Nhận ${E(v.thoi_gian_nhan)}${v.do_khan&&v.do_khan!=='Thường'?` · <b style="color:#c62828">${E(v.do_khan)}</b>`:''}${v.tep_goc?` · <a href="/pp/tep/${v.id}" target="_blank">📄 tệp</a>`:''}</div></td>
      <td style="max-width:420px">${suaNhanh(v)}${nguoi}
        ${dx.noi_dung_chi_dao?`<div style="margin-top:4px;font-style:italic">“${E(dx.noi_dung_chi_dao)}”</div>`:''}
        ${v.han_xu_ly?`<div class="pp-mo">Hạn xử lý: <b>${E(v.han_xu_ly)}</b>${dx.giai_thich_han?` (${E(dx.giai_thich_han)})`:''} · sẽ nhắc khi gần hạn</div>`:(dx.nguoi_nhan||[]).length?'<div class="pp-mo">Không đặt hạn xử lý</div>':''}
        ${dx.ly_do?`<div class="pp-mo">💡 ${E(dx.ly_do).slice(0,220)}</div>`:''}
        ${(dx.canh_bao||[]).map(c=>`<div class="pp-mo" style="color:#b45309">⚠ ${E(c)}</div>`).join('')}</td>
      <td><span class="pp-tt pp-tt-${v.trang_thai}">${E(v.ten_trang_thai)}</span>
        ${v.loi?`<div class="pp-mo" style="color:#c62828;max-width:220px">${E(v.loi)}</div>`:''}${anh}${anh2}</td>
      <td style="white-space:nowrap">
        ${v.trang_thai!=='mat' && !['da_chuyen','dang_thuc_hien','da_duyet','khong_con'].includes(v.trang_thai)?`<button class="btn" onclick="PP.sua(${v.id})">☑ Chọn nơi nhận</button>`:''}
        ${coTheDuyet?`<button class="btn la" onclick="PP.duyet(${v.id})">${ST.tq && ST.tq.cau_hinh.che_do==="chuyen_that"?"➤ Chuyển":"▶ Diễn tập"}</button>`:''}
        ${['moi','cho_duyet','loi','dien_tap_ok'].includes(v.trang_thai)?`<button class="btn" title="AI đề xuất lại" onclick="PP.hd(${v.id},'de-xuat')">🤖</button>`:''}
        ${['moi','cho_duyet','loi','dien_tap_ok','bi_chan','mat'].includes(v.trang_thai)?`<button class="btn" title="Bỏ qua - xử lý tay trên dhtn" onclick="PP.hd(${v.id},'bo-qua')">✕</button>`:''}
        ${['bo_qua'].includes(v.trang_thai)?`<button class="btn" onclick="PP.hd(${v.id},'khoi-phuc')">↺</button>`:''}
      </td></tr>`;
  }).join("");
  $p("#ppDS").innerHTML = ST.ds.length ? `<table class="pp-bang"><tr><th></th><th>STT</th><th>Văn bản</th><th>Đề xuất phân phối</th><th>Trạng thái</th><th>Thao tác</th></tr>${rows}</table>`
    : `<p class="pp-mo">Không có văn bản. ${ST.tq && ST.tq.tai_khoan.da_luu ? 'Bấm ⟳ Quét ngay để đọc danh sách Chờ xử lý.' : ''}</p>`;
  $p("#ppDaChon").textContent = ST.chon.size ? `Đã chọn ${ST.chon.size}` : "";
}

// ---------- chọn nhanh ngay trong danh sách: Chủ trì (menu xổ xuống, gợi ý lên đầu) + Hạn (để trống = không đặt hạn) ----------
const SUA_DUOC = ["moi", "cho_duyet", "dien_tap_ok", "loi"];
function dsChuyenDuoc(){ return ST.ds.filter(v => ["cho_duyet", "dien_tap_ok"].includes(v.trang_thai) && ((v.de_xuat||{}).nguoi_nhan||[]).filter(n => n.vai_tro === "CT").length === 1); }
const laDV = x => x.loai === "don_vi";
const khoaNN = n => (laDV(n) ? "dv:" : "cn:") + n.ten;          // khoá phân biệt đơn vị / cá nhân trùng tên
function timDB(khoa){ return ST.danhBa.find(x => khoaNN(x) === khoa) || {}; }
function nhomDonVi(){   // gom cá nhân theo đơn vị (tên ngắn = phần trước dấu phẩy đầu tiên)
  const m = new Map();
  ST.danhBa.filter(x => !laDV(x)).forEach(x => { const dv = ((x.don_vi || "Khác").split(",")[0] || "Khác").trim(); if(!m.has(dv)) m.set(dv, []); m.get(dv).push(x); });
  return [...m.entries()];
}
function suaNhanh(v){
  if(!SUA_DUOC.includes(v.trang_thai)) return "";
  if(!ST.danhBa.length) return '<div class="pp-mo">Chưa có danh bạ người nhận - bấm 👥 Danh bạ để robot đọc từ dhtn.</div>';
  const dx = v.de_xuat || {}, ng = dx.nguoi_nhan || [], ctN = ng.find(n => n.vai_tro === "CT"), ct = ctN ? khoaNN(ctN) : "";
  const coTrongDB = k => ST.danhBa.some(x => khoaNN(x) === k);
  const goiY = [...new Set([...ng.map(khoaNN), ...ST.quyTac.flatMap(q => (q.nguoi_nhan||[]).map(khoaNN))])].filter(coTrongDB);
  let daChon = false;   // một mục có thể nằm ở cả «Gợi ý» lẫn nhóm của nó: chỉ đánh dấu chọn một lần
  const o = k => { const x = timDB(k), chon = k === ct && !daChon; if(chon) daChon = true;
    return `<option value="${E(k)}" ${chon?"selected":""}>${laDV(x)?"🏢 ":""}${E(x.ten)}${!laDV(x) && x.chuc_danh?" — "+E(x.chuc_danh):""}</option>`; };
  const dvs = ST.danhBa.filter(laDV);
  return `<div class="pp-nhanh"><label for="ppCT${v.id}">Chủ trì</label>
    <select id="ppCT${v.id}" onchange="PP.doiCT(${v.id}, this.value)">${ct && coTrongDB(ct) ? "" : '<option value="">— chọn đơn vị / người chủ trì —</option>'}
      ${goiY.length ? `<optgroup label="Gợi ý">${goiY.map(o).join("")}</optgroup>` : ""}
      ${dvs.length ? `<optgroup label="ĐƠN VỊ">${dvs.map(x => o(khoaNN(x))).join("")}</optgroup>` : ""}
      ${nhomDonVi().map(([dv, ds]) => `<optgroup label="Cá nhân · ${E(dv)}">${ds.map(x => o(khoaNN(x))).join("")}</optgroup>`).join("")}</select>
    <label for="ppHanN${v.id}">Hạn</label>
    <input type="date" id="ppHanN${v.id}" value="${hanVeInput(v.han_xu_ly)}" title="Để trống = không đặt hạn xử lý" onchange="PP.doiHan(${v.id}, this.value)" style="max-width:170px"></div>`;
}
async function luuNhanh(v, nguoi, han){
  const dx = v.de_xuat || {};
  const r = await P(`/api/pp/van-ban/${v.id}/luu`, {nguoi_nhan: nguoi, noi_dung_chi_dao: dx.noi_dung_chi_dao || "", han_xu_ly: han});
  TB(r.loi || "Đã lưu"); tai();
}

// ---------- sửa đề xuất ----------
function danhBaDatalist(){
  return `<datalist id="ppDBList">${ST.danhBa.map(x => `<option value="${E(x.ten)}">${laDV(x)?"ĐƠN VỊ · ":""}${E(x.chuc_danh)} - ${E((x.don_vi||'').slice(0,50))}</option>`).join("")}</datalist>`;
}
function dongNguoi(n={}){
  return `<div class="pp-nguoi-dong"><input type="text" list="ppDBList" class="ppTen" value="${E(n.ten||'')}" placeholder="Gõ tên cán bộ…">
    <select class="ppVT">${Object.entries(VT).map(([k,t]) => `<option value="${k}" ${n.vai_tro===k?'selected':''}>${t}</option>`).join("")}</select>
    <label style="font-size:12px;display:flex;gap:4px;align-items:center"><input type="checkbox" class="ppYC" ${n.yeu_cau_tra_loi?'checked':''}> Yêu cầu trả lời</label>
    <button class="btn" onclick="this.parentElement.remove()">✕</button></div>`;
}
function docNguoi(goc){
  return [...goc.querySelectorAll(".pp-nguoi-dong")].map(d => {
    const ten = d.querySelector(".ppTen").value.trim(); const x = ST.danhBa.find(y => y.ten === ten) || {};
    return {ten, loai:x.loai||"ca_nhan", chuc_danh:x.chuc_danh||"", don_vi:x.don_vi||"", vai_tro:d.querySelector(".ppVT").value, yeu_cau_tra_loi:d.querySelector(".ppYC").checked};
  }).filter(n => n.ten);
}
function hanVeInput(s){ const m=(s||'').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m?`${m[3]}-${m[2]}-${m[1]}`:''; }
function hanTuInput(s){ const m=(s||'').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m?`${m[3]}/${m[2]}/${m[1]}`:''; }

async function sua(id){
  ST.danhBa = await G("/api/pp/danh-ba");
  const v = ST.ds.find(x => x.id===id), dx = v.de_xuat || {};
  const chon = new Map((dx.nguoi_nhan||[]).map(n => [khoaNN(n), {vt: n.vai_tro, yc: !!n.yeu_cau_tra_loi, n}]));   // khoá → vai trò đang chọn
  let tab = ST.danhBa.some(laDV) ? "don_vi" : "ca_nhan", tim = "";
  const bo = t => (t||"").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const nen = document.createElement("div"); nen.className = "pp-nen";
  nen.innerHTML = `<div class="pp-hop">
    <h2 style="margin-top:0">Chuyển văn bản · ${E(v.so_hieu)}</h2>
    <div class="pp-mo">${E(v.co_quan)} · ${E(v.trich_yeu)}</div>
    ${ST.danhBa.length?'':'<div class="pp-canh">Chưa có danh bạ - bấm 👥 Danh bạ để robot đọc danh sách đơn vị và cán bộ từ dhtn.</div>'}
    <div class="pp-tabs"><button data-t="don_vi">Đơn vị</button><button data-t="ca_nhan">Cá nhân</button>
      <input type="text" id="ppTim" placeholder="Tìm tên, tên viết tắt, chức danh…" style="margin-left:auto;max-width:300px" aria-label="Tìm trong danh sách"></div>
    <div style="max-height:330px;overflow:auto;border:1px solid var(--vien);border-radius:10px"><table class="pp-chon"><thead id="ppChonDau"></thead><tbody id="ppChonThan"></tbody></table></div>
    <div id="ppDaChonNN" style="margin-top:8px"></div>
    <label class="pp-l">Nội dung chỉ đạo (≤ 2000 ký tự)</label><textarea id="ppND" rows="3" maxlength="2000">${E(dx.noi_dung_chi_dao||'')}</textarea>
    <label class="pp-l" for="ppHan">Hạn xử lý <span style="font-weight:400">(để trống = không đặt hạn; có ngày thì robot tự điền vào ô Hạn xử lý trên dhtn)</span></label>
    <div style="display:flex;gap:8px;align-items:center"><input type="date" id="ppHan" value="${hanVeInput(v.han_xu_ly)}" style="width:200px"><button class="btn" id="ppXoaHan">Bỏ hạn</button></div>
    ${v.anh_dien?`<details style="margin-top:10px"><summary>Ảnh lần diễn tập gần nhất</summary><img class="pp-anh" src="/pp/anh/${E(v.anh_dien)}"></details>`:''}
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
      <button class="btn" onclick="this.closest('.pp-nen').remove()">Đóng</button>
      <button class="btn chinh" id="ppLuu">💾 Lưu</button>
      <button class="btn la" id="ppLuuDuyet">💾 Lưu & ${ST.tq.cau_hinh.che_do==="chuyen_that"?"➤ Chuyển":"▶ Diễn tập"}</button></div></div>`;
  document.body.appendChild(nen);
  const q = s => nen.querySelector(s);
  const ve = () => {
    nen.querySelectorAll(".pp-tabs button").forEach(b => b.classList.toggle("on", b.dataset.t === tab));
    const dv = tab === "don_vi";
    q("#ppChonDau").innerHTML = `<tr><th class="c" title="Chủ trì">CT</th><th class="c" title="Phối hợp">PH</th><th class="c" title="Nhận để biết">NB</th>
      <th>${dv?"Tên đơn vị":"Họ tên"}</th><th>${dv?"Tên viết tắt":"Chức danh"}</th><th>${dv?"Đơn vị cha":"Đơn vị"}</th><th class="c" title="Yêu cầu trả lời">Trả lời</th></tr>`;
    const ds = ST.danhBa.filter(x => (x.loai || "ca_nhan") === tab && (!tim || bo(x.ten + " " + x.chuc_danh + " " + x.don_vi).includes(bo(tim))));
    q("#ppChonThan").innerHTML = ds.map(x => { const k = khoaNN(x), c = chon.get(k) || {};
      return `<tr data-k="${E(k)}" class="${c.vt?"dang-chon":""}">${["CT","PH","NB"].map(vt => `<td class="c"><input type="checkbox" data-vt="${vt}" ${c.vt===vt?"checked":""} aria-label="${VT[vt]}: ${E(x.ten)}"></td>`).join("")}
        <td>${E(x.ten)}</td><td class="pp-mo">${E(x.chuc_danh)}</td><td class="pp-mo">${E((x.don_vi||"").slice(0,60))}</td>
        <td class="c"><input type="checkbox" data-yc="1" ${c.yc?"checked":""} ${c.vt?"":"disabled"} aria-label="Yêu cầu trả lời: ${E(x.ten)}"></td></tr>`; }).join("")
      || `<tr><td colspan="7" class="pp-mo" style="padding:14px">${ST.danhBa.some(x => (x.loai||"ca_nhan")===tab) ? "Không có mục phù hợp" : (dv ? "Chưa có danh sách đơn vị - bấm 👥 Danh bạ để robot đọc từ dhtn" : "Chưa có danh bạ cá nhân")}</td></tr>`;
    const soCT = [...chon.values()].filter(c => c.vt === "CT").length;
    q("#ppDaChonNN").innerHTML = (chon.size ? [...chon].map(([k, c]) => `<span class="pp-chip pp-${c.vt}">${k.startsWith("dv:")?"🏢 ":""}${E(k.slice(3))} · ${VT[c.vt]}${c.yc?" ↩":""}</span>`).join("") : '<span class="pp-mo">Chưa chọn ai</span>')
      + (soCT === 1 ? "" : ` <b style="color:#c62828">· cần đúng 1 Chủ trì</b>`);
  };
  q("#ppChonThan").addEventListener("change", e => {
    const tr = e.target.closest("tr"); if(!tr) return; const k = tr.dataset.k, cu = chon.get(k), vt = e.target.dataset.vt;
    if(vt){
      if(!e.target.checked) chon.delete(k);
      else { if(vt === "CT") for(const [kk, c] of [...chon]) if(c.vt === "CT") chon.delete(kk);   // chỉ một Chủ trì
             chon.set(k, {vt, yc: cu ? cu.yc : false}); }
    } else if(cu) cu.yc = e.target.checked;
    ve();
  });
  nen.querySelectorAll(".pp-tabs button").forEach(b => b.onclick = () => { tab = b.dataset.t; ve(); });
  q("#ppTim").oninput = e => { tim = e.target.value; ve(); };
  q("#ppXoaHan").onclick = () => { q("#ppHan").value = ""; };
  ve();
  const luu = async () => {
    const nguoi = [...chon].map(([k, c]) => { const x = timDB(k), cuN = c.n || {};
      return {ten: k.slice(3), loai: k.startsWith("dv:") ? "don_vi" : "ca_nhan", chuc_danh: x.chuc_danh || cuN.chuc_danh || "", don_vi: x.don_vi || cuN.don_vi || "", vai_tro: c.vt, yeu_cau_tra_loi: !!c.yc}; });
    const r = await P(`/api/pp/van-ban/${id}/luu`, {nguoi_nhan: nguoi, noi_dung_chi_dao: q("#ppND").value, han_xu_ly: hanTuInput(q("#ppHan").value)});
    if(r.loi){ TB(r.loi); return false; } return true; };
  q("#ppLuu").onclick = async () => { if(await luu()){ TB("Đã lưu"); nen.remove(); tai(); } };
  q("#ppLuuDuyet").onclick = async () => { if(await luu()){ nen.remove(); await tai(); await duyet(id); } };
}

async function duyet(id){
  const c = ST.tq.cau_hinh;
  if(c.che_do==="chuyen_that"){
    const v = ST.ds.find(x => x.id===id) || {}; const ng = ((v.de_xuat||{}).nguoi_nhan||[]).map(n=>`${n.ten} (${VT[n.vai_tro]})`).join(", ");
    if(!confirm(`CHUYỂN THẬT văn bản ${v.so_hieu||''} trên dhtn?\n\nNgười nhận: ${ng}\nHạn: ${v.han_xu_ly||'—'}\n\nThao tác này ghi nhận trên dhtn dưới tên tài khoản người chuyển.`)) return;
  }
  const tu = Date.now()/1000 - 2, r = await P(`/api/pp/van-ban/${id}/duyet`); TB(r.tb || r.loi);
  if(!r.loi && window.moTienTrinh) moTienTrinh("chuyen", tu);
  tai();
}
// Chuyển TẤT CẢ văn bản đã có đúng 1 người chủ trì. Sếp bấm = xác nhận; robot tự làm trên dhtn, ghi nhật ký, có hạn thì nhắc.
async function chuyenTatCa(){
  const c = ST.tq.cau_hinh, ds = dsChuyenDuoc();
  if(c.che_do === "de_xuat") return TB("Đang ở chế độ CHỈ ĐỀ XUẤT - đổi chế độ trong ⚙ Cài đặt phân phối");
  if(!ds.length) return TB("Chưa có văn bản nào đủ điều kiện (cần đúng 1 người chủ trì)");
  const thieu = ST.ds.filter(v => ["cho_duyet","dien_tap_ok"].includes(v.trang_thai)).length - ds.length;
  const dong = ds.slice(0, 8).map(v => `• ${v.so_hieu} → ${((v.de_xuat.nguoi_nhan.find(n => n.vai_tro==="CT"))||{}).ten}${v.han_xu_ly ? " · hạn " + v.han_xu_ly : " · không đặt hạn"}`).join("\n") + (ds.length > 8 ? `\n… và ${ds.length - 8} văn bản nữa` : "");
  const loi = c.che_do === "chuyen_that" ? `CHUYỂN THẬT ${ds.length} văn bản trên dhtn?\n\n${dong}\n\nThao tác được ghi nhận trên dhtn dưới tên tài khoản người chuyển và KHÔNG hoàn tác được từ phần mềm.`
    : `DIỄN TẬP ${ds.length} văn bản (robot điền thử rồi Hủy bỏ, chưa chuyển thật)?\n\n${dong}`;
  if(!confirm(loi + (thieu > 0 ? `\n\n(${thieu} văn bản chưa chọn chủ trì sẽ được bỏ lại.)` : ""))) return;
  const tu = Date.now()/1000 - 2; let ok = 0; const bo = [];
  for(let i = 0; i < ds.length; i += 50){ const r = await P("/api/pp/duyet-lo", {ids: ds.slice(i, i + 50).map(v => v.id)}); if(r.loi) return TB(r.loi); ok += parseInt((r.tb||"").match(/\d+/) || 0); bo.push(...(r.bo||[])); }
  TB(`Đã giao robot ${ok} văn bản` + (bo.length ? ` · bỏ lại ${bo.length}` : "")); ST.chon.clear();
  if(window.moTienTrinh) moTienTrinh("chuyen", tu);
  tai();
}
async function duyetLo(){
  if(!ST.chon.size) return TB("Chưa chọn văn bản nào");
  if(ST.tq.cau_hinh.che_do==="chuyen_that" && !confirm(`CHUYỂN THẬT ${ST.chon.size} văn bản trên dhtn theo đề xuất đã duyệt?`)) return;
  const tu = Date.now()/1000 - 2, r = await P("/api/pp/duyet-lo", {ids:[...ST.chon]}); TB(r.tb || r.loi); ST.chon.clear();
  if(!r.loi && window.moTienTrinh) moTienTrinh("chuyen", tu);
  tai();
}

// ---------- cài đặt phân phối ----------
async function caiDat(mo){ ST.moCaiDat = mo===true ? true : !ST.moCaiDat; $p("#ppKhungCaiDat").style.display = ST.moCaiDat ? "" : "none"; if(ST.moCaiDat){ await veCaiDat(); $p("#ppKhungCaiDat").scrollIntoView({behavior:"smooth"}); } }

async function veCaiDat(){
  const k = $p("#ppKhungCaiDat"); if(k.dataset.ve) return;
  k.dataset.ve = 1;
  const t = ST.tq, c = t.cau_hinh, tk = t.tai_khoan;
  ST.danhBa = await G("/api/pp/danh-ba"); ST.quyTac = await G("/api/pp/quy-tac");
  const dn = tk.dang_nhap;
  k.innerHTML = `${danhBaDatalist()}<h2 style="margin-top:0">⚙ Cài đặt phân phối văn bản</h2>
  <div class="pp-cd">
   <div>
    <h3 style="margin:0 0 6px">🔐 Tài khoản người chuyển văn bản (riêng)</h3>
    <div class="pp-mo">${tk.da_luu ? `Đang dùng <b>${E(tk.tai_khoan_che)}</b>${tk.ho_ten?` · ${E(tk.ho_ten)}`:''} · mã hoá bằng ${E(tk.kieu_luu)} · lưu ${E(tk.luu_luc)}
      ${dn?(dn.ok?` · <b style="color:#15803d">✓ đăng nhập được ${E(dn.luc)}</b>`:` · <b style="color:#c62828">✗ ${E(dn.tb)}</b>`):' · chưa đăng nhập thử'}` : 'Chưa khai. Tài khoản này tách riêng khỏi tài khoản đọc văn bản trong ⚙ Cài đặt chung.'}</div>
    <label class="pp-l">Họ tên người chuyển (hiển thị)</label><input type="text" id="ppTkTen" placeholder="VD: Văn thư Văn phòng" value="${E(tk.ho_ten||'')}">
    <label class="pp-l">Tên đăng nhập dhtn</label><input type="text" id="ppTkTk" autocomplete="off" placeholder="${tk.da_luu?'(để trống nếu không đổi)':'Nhập tên đăng nhập'}">
    <label class="pp-l">Mật khẩu</label><input type="password" id="ppTkMk" autocomplete="new-password" placeholder="••••••••">
    <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn chinh" onclick="PP.luuTK()">🔒 Lưu & đăng nhập thử</button>
      ${tk.da_luu?`<button class="btn" onclick="PP.tk('thu-lai')">↻ Thử lại</button><button class="btn" style="color:#c62828" onclick="PP.tk('xoa')">🗑 Xoá</button>`:''}</div>
    <div class="pp-mo" style="margin-top:6px">Mật khẩu mã hoá bằng Keychain/Credential Manager, không nằm trong thư mục ứng dụng, không hiển thị lại. Đăng nhập sai → robot dừng tự thử để tránh khoá tài khoản.</div>
   </div>
   <div>
    <h3 style="margin:0 0 6px">🤖 Chế độ robot</h3>
    ${[["de_xuat","Chỉ đề xuất","AI đề xuất, robot không thao tác dhtn."],["dien_tap","Diễn tập (khuyến nghị 1-2 tuần đầu)","Duyệt → robot điền đầy đủ, chụp ảnh, đối chiếu rồi bấm HỦY BỎ. Không chuyển."],["chuyen_that","Chuyển thật","Duyệt → robot chuyển thật trên dhtn, rồi kiểm chứng văn bản đã rời danh sách."]]
      .map(([v,t,m]) => `<label style="display:flex;gap:8px;margin:6px 0;align-items:flex-start"><input type="radio" name="ppCD" value="${v}" ${c.che_do===v?'checked':''}><span><b>${t}</b><br><span class="pp-mo">${m}</span></span></label>`).join("")}
    <label style="display:flex;gap:8px;margin:8px 0;padding:8px;border:1px dashed #f5c2c2;border-radius:10px;align-items:flex-start"><input type="checkbox" id="ppDongY" ${c.xac_nhan_dong_y?'checked':''}>
      <span>Tôi xác nhận <b>chủ tài khoản và lãnh đạo Văn phòng đã đồng ý</b> cho phần mềm thao tác chuyển văn bản trên dhtn (bắt buộc với chế độ Chuyển thật).</span></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div><label class="pp-l">Tự quét</label><select id="ppBat"><option value="1" ${c.bat?'selected':''}>Bật</option><option value="0" ${!c.bat?'selected':''}>Tắt</option></select></div>
      <div><label class="pp-l">Chu kỳ (phút)</label><input type="number" id="ppChuKy" min="10" max="240" value="${c.chu_ky_phut}"></div>
      <div><label class="pp-l">Hạn mặc định (ngày làm việc)</label><input type="number" id="ppHanMD" min="1" max="30" value="${c.han_mac_dinh_ngay}"></div>
      <div><label class="pp-l">Lùi hạn so với hạn văn bản</label><input type="number" id="ppLui" min="0" max="10" value="${c.lui_han_ngay}"></div>
      <div><label class="pp-l">Nhắc trước (ngày)</label><input type="number" id="ppNhacTruoc" min="0" max="10" value="${c.nhac_han_truoc_ngay}"></div>
      <div><label class="pp-l">Mô hình AI đề xuất</label><select id="ppModel">${["haiku","sonnet"].map(m=>`<option ${c.model===m?'selected':''}>${m}</option>`).join("")}</select></div>
    </div>
    <label class="pp-l">Nội dung chỉ đạo mặc định</label><input type="text" id="ppNDMD" value="${E(c.noi_dung_mac_dinh)}">
    <label style="display:flex;gap:8px;margin-top:8px"><input type="checkbox" id="ppTuDX" ${c.tu_dong_de_xuat?'checked':''}> AI tự đề xuất khi có văn bản mới</label>
    <label style="display:flex;gap:8px;margin-top:4px"><input type="checkbox" id="ppHien" ${c.hien_trinh_duyet?'checked':''}> Hiện cửa sổ trình duyệt khi robot chạy (để quan sát)</label>
    <div style="margin-top:10px"><button class="btn chinh" onclick="PP.luuCD()">💾 Lưu cài đặt</button></div>
   </div>
  </div>
  <h3 style="margin:18px 0 6px">📋 Quy tắc phân công <span class="pp-mo" style="font-weight:400">· từ khoá có trong trích yếu / đơn vị / thể loại → người nhận. Quy tắc trên cùng được ưu tiên.</span></h3>
  ${ST.danhBa.length?'':'<div class="pp-canh">Chưa có danh bạ cán bộ - bấm 👥 Danh bạ để robot đọc từ dhtn (sau khi khai tài khoản).</div>'}
  <div id="ppQT">${ST.quyTac.map(veQT).join("")}</div>
  <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" onclick="document.getElementById('ppQT').insertAdjacentHTML('beforeend', PP._qt())">＋ Thêm quy tắc</button>
    <button class="btn chinh" onclick="PP.luuQT()">💾 Lưu quy tắc</button></div>`;
}
function veQT(q={}){
  return `<div class="pp-qt the" style="padding:12px;margin:8px 0;background:#fbfcff">
    <div style="display:grid;grid-template-columns:1.2fr 2fr 110px 80px 34px;gap:8px;align-items:end">
      <div><label class="pp-l">Tên quy tắc</label><input type="text" class="qtTen" value="${E(q.ten||'')}" placeholder="VD: Hiệp y nhân sự"></div>
      <div><label class="pp-l">Từ khoá (cách nhau dấu phẩy)</label><input type="text" class="qtTK" value="${E(q.tu_khoa||'')}" placeholder="hiệp y, nhân sự, kiện toàn"></div>
      <div><label class="pp-l">Hạn (ngày LV)</label><input type="number" class="qtHan" value="${q.han_ngay||''}" min="1" max="30"></div>
      <div><label class="pp-l">Bật</label><select class="qtBat"><option value="1" ${q.bat!==0?'selected':''}>Có</option><option value="0" ${q.bat===0?'selected':''}>Không</option></select></div>
      <button class="btn" title="Xoá quy tắc" onclick="this.closest('.pp-qt').remove()">✕</button></div>
    <label class="pp-l">Người nhận</label><div class="qtNguoi">${(q.nguoi_nhan||[]).map(dongNguoi).join("") || dongNguoi({vai_tro:"CT"})}</div>
    <button class="btn" onclick="this.previousElementSibling.insertAdjacentHTML('beforeend', PP._dong())">＋ người</button>
    <label class="pp-l">Mẫu nội dung chỉ đạo (không bắt buộc)</label><input type="text" class="qtND" value="${E(q.noi_dung_mau||'')}"></div>`;
}

window.PP = {
  tai, sua, duyet, duyetLo, caiDat, chuyenTatCa,
  doiCT(id, ten){   // đổi người chủ trì: thay người cũ, giữ người phối hợp / nhận để biết
    const v = ST.ds.find(x => x.id === id), x = timDB(ten); if(!v || !x.ten) return;   // «ten» là khoá dv:/cn:
    const cu = (v.de_xuat || {}).nguoi_nhan || [], ctCu = cu.find(n => n.vai_tro === "CT") || {};
    luuNhanh(v, [{ten: x.ten, loai: x.loai || "ca_nhan", chuc_danh: x.chuc_danh || "", don_vi: x.don_vi || "", vai_tro: "CT", yeu_cau_tra_loi: !!ctCu.yeu_cau_tra_loi},
                 ...cu.filter(n => n.vai_tro !== "CT" && khoaNN(n) !== ten)], v.han_xu_ly || "");
  },
  doiHan(id, gt){   // để trống = không đặt hạn
    const v = ST.ds.find(x => x.id === id); if(!v) return;
    luuNhanh(v, (v.de_xuat || {}).nguoi_nhan || [], hanTuInput(gt));
  }, _dong: () => dongNguoi({vai_tro:"PH"}), _qt: () => veQT({}),
  chon(id, v){ v ? ST.chon.add(id) : ST.chon.delete(id); $p("#ppDaChon").textContent = ST.chon.size ? `Đã chọn ${ST.chon.size}` : ""; },
  async viec(hd){ const tu = Date.now()/1000 - 2; const r = await P("/api/pp/viec/" + hd); TB(r.tb || r.loi);
    if(hd === "quet" && !r.loi && window.moTienTrinh) moTienTrinh("pp", tu);   // màn hình tiến trình (index.html)
    setTimeout(tai, 800); },
  async hd(id, hd){ const r = await P(`/api/pp/van-ban/${id}/${hd}`); TB(r.tb || r.loi); tai(); },
  async tk(hd){
    if(hd==="xoa" && !confirm("Xoá tài khoản người chuyển văn bản và phiên đăng nhập khỏi máy này?")) return;
    const r = await P("/api/pp/tai-khoan/" + hd); TB(r.tb || r.loi); delete $p("#ppKhungCaiDat").dataset.ve; tai(); },
  async luuTK(){
    const tk = $p("#ppTkTk").value.trim(), mk = $p("#ppTkMk").value;
    if(!tk || !mk) return TB("Nhập đủ tên đăng nhập và mật khẩu");
    const r = await P("/api/pp/tai-khoan/luu", {tai_khoan: tk, mat_khau: mk, ho_ten: $p("#ppTkTen").value});
    $p("#ppTkMk").value = ""; if(r.loi) return TB(r.loi); $p("#ppTkTk").value = ""; TB(r.tb);
    delete $p("#ppKhungCaiDat").dataset.ve; tai(); },
  async luuCD(){
    const cd = (document.querySelector('input[name=ppCD]:checked')||{}).value;
    if(cd==="chuyen_that" && ST.tq.cau_hinh.che_do!=="chuyen_that" && !confirm("Bật chế độ CHUYỂN THẬT?\nTừ giờ, văn bản được duyệt sẽ được robot chuyển thật trên dhtn.")) return;
    const r = await P("/api/pp/cau-hinh", {che_do: cd, xac_nhan_dong_y: $p("#ppDongY").checked, bat: $p("#ppBat").value==="1",
      chu_ky_phut: +$p("#ppChuKy").value, han_mac_dinh_ngay: +$p("#ppHanMD").value, lui_han_ngay: +$p("#ppLui").value,
      nhac_han_truoc_ngay: +$p("#ppNhacTruoc").value, model: $p("#ppModel").value, noi_dung_mac_dinh: $p("#ppNDMD").value,
      tu_dong_de_xuat: $p("#ppTuDX").checked, hien_trinh_duyet: $p("#ppHien").checked});
    TB(r.tb || r.loi); delete $p("#ppKhungCaiDat").dataset.ve; tai(); },
  async luuQT(){
    const ds = [...document.querySelectorAll("#ppQT .pp-qt")].map((q, i, a) => ({ten: q.querySelector(".qtTen").value.trim(),
      tu_khoa: q.querySelector(".qtTK").value.trim(), han_ngay: +q.querySelector(".qtHan").value || null, bat: q.querySelector(".qtBat").value==="1",
      noi_dung_mau: q.querySelector(".qtND").value.trim(), nguoi_nhan: docNguoi(q.querySelector(".qtNguoi")), uu_tien: a.length - i}))
      .filter(q => q.ten || q.tu_khoa);
    for(const q of ds){ if(!q.tu_khoa) return TB(`Quy tắc «${q.ten}» chưa có từ khoá`); if(q.nguoi_nhan.filter(n=>n.vai_tro==="CT").length!==1) return TB(`Quy tắc «${q.ten||q.tu_khoa}» cần đúng 1 người Chủ trì`); }
    const r = await P("/api/pp/quy-tac", {ds}); TB(r.tb || r.loi); delete $p("#ppKhungCaiDat").dataset.ve; tai(); },
};

// gắn vào điều hướng tab sẵn có (không sửa hàm cũ)
document.addEventListener("click", e => { const b = e.target.closest('nav button[data-tab="phanphoi"]'); if(b) setTimeout(tai, 50); });
setInterval(() => { if(typeof TAB !== "undefined" && TAB === "phanphoi" && !document.querySelector(".pp-nen") && !(document.activeElement && document.activeElement.closest && document.activeElement.closest("#ppDS"))) tai(); }, 15000);
// cập nhật số chờ duyệt trên tab
setTimeout(async () => { try{ const t = await G("/api/pp/tong-quan"); const sp = document.querySelector('nav button[data-tab="phanphoi"] .so'); const n = t.dem.cho_duyet||0; if(sp){ sp.textContent=n; sp.classList.toggle("an",!n);} }catch(e){} }, 1500);
})();
