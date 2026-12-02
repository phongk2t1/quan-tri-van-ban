/* LỚP DỮ LIỆU CỦA BẢN WEB (chỉ xem).
 * Trang index.html của web được DỰNG TỪ CHÍNH giao diện trên máy (scripts/dung_web_giong_may.py) nên hình thức giống hệt.
 * Tệp này đứng trước mã giao diện và làm 3 việc:
 *   1. Đăng nhập trang quản trị (tài khoản ở trang QUAN_TRI của Google Sheet; mật khẩu được biến thành khoá PBKDF2 ngay trong trình duyệt).
 *   2. Đọc «ảnh chụp» dữ liệu do máy cài phần mềm gửi lên (lệnh web_xem - văn bản mật đã được che từ trên máy).
 *   3. Thay mọi lời gọi /api/... của giao diện: lệnh ĐỌC trả dữ liệu từ ảnh chụp; lệnh THAO TÁC (quét, dự thảo, hoàn thành, lưu…) đều bị từ chối.
 * Không có AI, không gửi dữ liệu đi đâu ngoài máy chủ Apps Script của chính bảng tính quản trị. */
(function () {
  "use strict";
  const URL_MAC_DINH = "https://script.google.com/macros/s/AKfycbyLNIpyMUpTcGeQdkrIdJtdESsVf9RbZATXyAX9WY507s-yg07VUJ2HFjRQUsoDPc5wZQ/exec";
  const CHI_XEM = "Trang web chỉ để xem. Thao tác này thực hiện trên máy đã cài phần mềm.";
  const KHUNG = window.WEB_KHUNG || {};   // khung rỗng của từng API (tệp web-khung.js tự sinh) - dùng khi ảnh chụp chưa có phần đó
  const mangGoc = window.fetch.bind(window);
  const kho = {
    doc(k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ""; } catch (e) { return ""; } },
    ghi(k, v, lau) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); (lau ? localStorage : sessionStorage).setItem(k, v); } catch (e) { /* trình duyệt chặn lưu → chỉ giữ trong phiên */ } },
    xoa(k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch (e) { /* bỏ qua */ } }
  };
  const diaChi = () => kho.doc("qt_url") || URL_MAC_DINH;
  const goi = async g => (await mangGoc(diaChi(), {method: "POST", body: JSON.stringify(g), redirect: "follow"})).json();
  // trang chính báo bằng thongBao(), trang KPI một chạm báo bằng bao()
  const bao = t => { const f = typeof window.thongBao === "function" ? window.thongBao : (typeof window.bao === "function" ? window.bao : null); if (f) f(t); };
  let DL = {}, LUC = {}, moCua, sanSang = new Promise(r => { moCua = r; });

  async function khoaMatKhau(ten, mk) {
    const enc = new TextEncoder();
    const k = await crypto.subtle.importKey("raw", enc.encode(mk), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: enc.encode("tro-ly-van-ban|" + ten.trim().toLowerCase()), iterations: 200000}, k, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // ---------- màn hình đăng nhập (phủ lên giao diện, dùng đúng màu và kiểu nút của giao diện) ----------
  function hienDangNhap(loi) {
    if (document.getElementById("webDN")) { document.getElementById("webLoi").textContent = loi || ""; return; }
    const o = document.createElement("div");
    o.id = "webDN";
    o.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:linear-gradient(135deg,#1d4ed8,#4f46e5 55%,#7c3aed)";
    // kiểu chữ viết thẳng vào từng phần tử: màn hình này dùng chung cho trang chính và trang KPI một chạm (hai bảng kiểu khác nhau)
    const O = "width:100%;box-sizing:border-box;padding:11px 13px;border:1px solid #cbd5e1;border-radius:10px;font:inherit;font-size:15px;background:#f8fafc;color:#0f172a;margin:4px 0 12px";
    const N = "display:block;font-weight:600;font-size:13px;color:#334155";
    o.innerHTML = `<form id="webForm" style="width:100%;max-width:400px;margin:0;background:#fff;color:#0f172a;border-radius:18px;padding:24px;box-shadow:0 30px 80px rgba(2,6,23,.45);font-family:inherit">
      <h2 style="margin:0 0 4px;font-size:20px">Trợ lý văn bản AI</h2>
      <div style="margin-bottom:16px;font-size:13px;color:#64748b">Bản xem trên web · Ban Thường trực Ủy ban MTTQ Việt Nam tỉnh Quảng Trị</div>
      <label style="${N}">Tên đăng nhập</label><input id="webTen" autocomplete="username" style="${O}" autofocus>
      <label style="${N}">Mật khẩu</label><input id="webMk" type="password" autocomplete="current-password" style="${O}">
      <label style="display:flex;gap:8px;align-items:center;font-size:13px;color:#334155"><input type="checkbox" id="webNho" checked style="width:auto;margin:0"> Ghi nhớ đăng nhập trên máy này</label>
      <div id="webLoi" style="color:#b42318;min-height:20px;margin:8px 0;font-size:13px"></div>
      <button id="webNut" style="width:100%;padding:13px;border:0;border-radius:12px;font:inherit;font-size:15px;font-weight:700;color:#fff;cursor:pointer;background:linear-gradient(135deg,#2563eb,#6d28d9)">Đăng nhập</button>
      <p style="margin:12px 0 0;font-size:12px;color:#64748b">Tài khoản do quản trị cấp. Mật khẩu được mã hoá ngay trong trình duyệt, không gửi đi dạng chữ.</p></form>`;
    document.body.appendChild(o);
    document.getElementById("webLoi").textContent = loi || "";
    document.getElementById("webForm").addEventListener("submit", async e => {
      e.preventDefault();
      const ten = document.getElementById("webTen").value.trim().toLowerCase(), mk = document.getElementById("webMk").value, nut = document.getElementById("webNut"), lo = document.getElementById("webLoi");
      if (!ten || !mk) { lo.textContent = "Nhập tên đăng nhập và mật khẩu"; return; }
      nut.disabled = true; nut.textContent = "Đang kiểm tra…"; lo.textContent = "";
      try {
        const d = await goi({hanh_dong: "dang_nhap", ten, dk: await khoaMatKhau(ten, mk)});
        if (d.loi) throw new Error(d.loi);
        const nho = document.getElementById("webNho").checked;
        kho.ghi("qt_url", diaChi(), true); kho.ghi("qt_phien", d.phien, nho); kho.ghi("qt_ten", d.ho_ten || d.ten, nho); kho.ghi("qt_vai", d.vai_tro || "", nho);
        document.getElementById("webMk").value = "";
        if (await nap()) o.remove();
      } catch (err) { lo.textContent = "Không đăng nhập được: " + err.message; }
      nut.disabled = false; nut.textContent = "Đăng nhập";
    });
  }

  // ---------- đọc ảnh chụp ----------
  async function nap() {
    if (!kho.doc("qt_phien")) { hienDangNhap(""); return false; }
    let d;
    try { d = await goi({hanh_dong: "web_xem", phien: kho.doc("qt_phien")}); }
    catch (e) { if (!Object.keys(DL).length) hienDangNhap("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); return false; }
    if (d.het_phien) { kho.xoa("qt_phien"); hienDangNhap("Phiên đăng nhập đã hết hạn. Mời đăng nhập lại."); return false; }
    if (d.loi) { hienDangNhap(d.loi); return false; }
    const moi = {};
    Object.keys(d.du_lieu || {}).forEach(k => { try { moi[k] = JSON.parse(d.du_lieu[k]); } catch (e) { /* phần hỏng → dùng khung rỗng */ } });
    DL = moi; LUC = d.luc || {};
    moCua();
    nhan();
    return true;
  }

  // nhãn nhỏ trên đầu trang: đây là bản web, dữ liệu của lúc nào
  function nhan() {
    const dt = document.querySelector(".dau-tren"), dau = document.querySelector("header") || (dt && dt.parentElement);
    if (!dau) return;
    let n = document.getElementById("webNhan");
    if (!n) { n = document.createElement("div"); n.id = "webNhan"; n.style.cssText = "margin-top:8px;font-size:12.5px;opacity:.92;color:#fff"; dau.appendChild(n); }
    const ls = Object.values(LUC).sort(), l = ls[ls.length - 1] || "";
    n.textContent = "🌐 Bản xem trên web · " + (kho.doc("qt_ten") ? kho.doc("qt_ten") + " · " : "") + (l ? "dữ liệu máy gửi lúc " + l.slice(11, 16) + " ngày " + l.slice(8, 10) + "/" + l.slice(5, 7) : "máy chưa gửi dữ liệu lần nào") + " · chỉ xem, không thao tác";
  }

  // ---------- trả lời thay máy chủ ----------
  const lay = k => (k in DL ? DL[k] : (k in KHUNG ? JSON.parse(JSON.stringify(KHUNG[k])) : null));
  const co = (chu, q) => !q || String(chu || "").toLowerCase().includes(q);
  const NHOM_PP = {cho: ["moi", "cho_de_xuat", "cho_duyet", "loi", "dien_tap_ok", "bi_chan", "mat", "da_duyet", "dang_thuc_hien"], da_chuyen: ["da_chuyen"], khac: ["khong_con", "bo_qua"]};

  function doc(duong, q) {
    const g = k => (q.get(k) || "").trim(), tim = g("q").toLowerCase();
    if (duong === "phien") return {dang_nhap: kho.doc("qt_ten") || "web", ho_ten: kho.doc("qt_ten") || "", bat: true};
    // tài khoản dhtn chỉ khai và kiểm tra trên máy → trên web không hiện cảnh báo «chưa khai tài khoản»
    if (duong === "tai-khoan") return {da_luu: true, tai_khoan_che: "(khai trên máy)", luu_luc: "", kieu_luu: "", dang_nhap: {ok: true, luc: "— xem trên máy", tb: "", phien_ban: 0, sai_mk: false}, khoa_thu_lai: false};
    if (duong === "suc-khoe") return {claude: {ok: true, tb: ""}, nguon: "web"};
    if (duong === "thong-ke") return lay("thong-ke~" + (g("ky") || "ngay")) || lay("thong-ke~ngay");
    if (duong === "van-ban") {
      const tt = g("trang_thai") ? g("trang_thai").split(",") : null, tu = g("tu"), den = g("den");
      return (lay("van-ban") || []).filter(v => (!tt || tt.includes(v.trang_thai)) && co([v.so_hieu, v.trich_yeu, v.co_quan].join(" "), tim)
        && (!tu || String(v.tao_luc || "").slice(0, 10) >= tu) && (!den || String(v.tao_luc || "").slice(0, 10) <= den));
    }
    const m = duong.match(/^van-ban\/(\d+)(\/.*)?$/);
    if (m) {
      if (m[2]) return {loi: CHI_XEM};
      const v = [].concat(lay("van-ban") || [], lay("da-doc") || []).find(x => String(x.id) === m[1]) || {id: +m[1], trich_yeu: "(không có trong dữ liệu trên web)"};
      return {...v, tep_goc: "", noi_dung_text: "", phan_tich: null, du_thao: null, prompt_tham_muu: null, nguon_da_dung: null,
              loi: "Trên web chỉ có thông tin quản lý của văn bản. Toàn văn, phần phân tích và dự thảo tham mưu xem trên máy đã cài phần mềm."};
    }
    if (duong === "van-ban-di") {
      const d = lay("van-ban-di") || {ds: [], thang: []}, th = g("thang"), tu = g("tu"), den = g("den");
      return {...d, ds: (d.ds || []).filter(v => (!th || String(v.ngay || "").slice(0, 7) === th) && (!tu || v.ngay >= tu) && (!den || v.ngay <= den) && co([v.so_hieu, v.trich_yeu, v.nguoi_ky].join(" "), tim))};
    }
    if (duong === "da-kenh") {
      const d = lay("da-kenh") || {}, loc = g("loc"), kenh = g("kenh");
      return {...d, tin: (d.tin || []).filter(t => (loc === "cho" ? ["cho_duyet", "dien_tap", "moi", "chan"].includes(t.trang_thai) : !loc || t.trang_thai === loc)
        && (!kenh || t.kenh === kenh) && co([t.noi_dung, t.tieu_de, t.ten_lh].join(" "), tim))};
    }
    if (duong === "kpi-ngay/tim") return [];   // gõ tìm việc để thêm: chỉ làm trên máy
    if (duong === "kpi-ngay") {                // ảnh chụp chỉ có ngày hôm nay của máy; ngày khác thì để trống thay vì hiện nhầm việc của hôm nay
      const d = lay("kpi-ngay") || {}, ng = g("ngay");
      return !ng || ng === d.ngay ? d : {...d, ngay: ng, goi_y: [], nhat_ky: [], nut_nhanh: (d.nut_nhanh || []).map(x => ({...x, luot: 0})), tong: {...(d.tong || {}), ngay: ((d.tong || {}).theo_ngay || {})[ng.split("-").reverse().join("/")] || {viec: 0, chuan: 0, dat: 0}}};
    }
    if (duong === "pp/van-ban") { const nhom = NHOM_PP[g("loc")]; return (lay("pp/van-ban") || []).filter(v => !nhom || nhom.includes(v.trang_thai)); }
    if (/(^|\/)nhat-ky$/.test(duong)) return [];   // nhật ký chi tiết chỉ lưu trên máy
    return lay(duong);
  }

  const tra = d => ({ok: true, status: 200, json: async () => d, text: async () => JSON.stringify(d)});
  window.fetch = async function (u, o) {
    if (typeof u !== "string" || !/^\/(api|tep|pp)\//.test(u)) return mangGoc(u, o);
    await sanSang;
    const [duongDayDu, ts] = u.split("?"), duong = duongDayDu.replace(/^\/api\//, ""), q = new URLSearchParams(ts || "");
    if (((o && o.method) || "GET").toUpperCase() !== "GET") {
      if (duong === "dang-xuat") { try { await goi({hanh_dong: "dang_xuat", phien: kho.doc("qt_phien")}); } catch (e) { /* mất mạng vẫn xoá phiên trên trình duyệt */ } kho.xoa("qt_phien"); kho.xoa("qt_ten"); kho.xoa("qt_vai"); return tra({ok: true}); }
      bao(CHI_XEM);
      return tra({loi: CHI_XEM, tb: CHI_XEM});
    }
    const d = duongDayDu.startsWith("/api/") ? doc(duong, q) : null;
    if (d === null || d === undefined) throw new Error("Phần này chỉ có trên máy đã cài phần mềm");   // giống lỗi mạng: giao diện tự bỏ qua, để trống
    return tra(d);
  };
  // Hộp hỏi «Sếp có chắc…» của các nút thao tác: trên web luôn dừng lại, kèm lời giải thích.
  window.confirm = function () { bao(CHI_XEM); return false; };
  window.prompt = function () { bao(CHI_XEM); return null; };
  // Liên kết tải tệp / mở trang của máy (bắt đầu bằng «/») không có trên web.
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href^='/']");
    if (a) { e.preventDefault(); e.stopPropagation(); bao("Tệp và trang này chỉ mở được trên máy đã cài phần mềm."); }
  }, true);

  window.WEB_CHI_XEM = {nap, hienDangNhap};
  const batDau = () => { nap(); setInterval(() => { if (kho.doc("qt_phien")) nap(); }, 300000); };   // 5 phút đọc lại ảnh chụp một lần
  if (document.body) batDau(); else document.addEventListener("DOMContentLoaded", batDau);
})();
