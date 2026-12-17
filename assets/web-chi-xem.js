/* LỚP DỮ LIỆU CỦA BẢN WEB (chỉ xem).
 * Trang index.html của web được DỰNG TỪ CHÍNH giao diện trên máy (scripts/dung_web_giong_may.py) nên hình thức giống hệt.
 * Tệp này đứng trước mã giao diện và làm 3 việc:
 *   1. Đăng nhập trang quản trị (tài khoản ở trang QUAN_TRI của Google Sheet; mật khẩu được biến thành khoá PBKDF2 ngay trong trình duyệt).
 *   2. Đọc «ảnh chụp» dữ liệu do máy cài phần mềm gửi lên (lệnh web_xem - văn bản mật đã được che từ trên máy).
 *   3. Thay mọi lời gọi /api/... của giao diện:
 *        - lệnh ĐỌC: trả dữ liệu từ ảnh chụp (một số diễn biến đang chạy thì hỏi thẳng máy);
 *        - lệnh THAO TÁC NGHIỆP VỤ (quét, dự thảo, duyệt, hoàn thành, lấy văn bản đi, hộp thư, phân phối…): ĐIỀU KHIỂN TỪ XA -
 *          web xếp lệnh (web_lenh), máy đã cài phần mềm thực hiện bằng chính mã của máy rồi trả kết quả. Cần một máy đang bật;
 *        - TÀI KHOẢN, MẬT KHẨU, CÀI ĐẶT (kể cả bật «làm thật»), kho tệp, đóng phần mềm: chỉ làm trên máy - web từ chối ngay và máy cũng từ chối.
 *   4. RIÊNG phần tự nhập «KPI hôm nay» thì dùng được thật như trên máy và KHÔNG CẦN MÁY NÀO BẬT:
 *      gõ là gợi ý ngay trong trình duyệt; thêm / sửa / bấm ô / nạp / gỡ / đặt mục tiêu được web GHI THẲNG lên trang KPI_VIEC và KPIPHONG
 *      của bảng tính cá nhân (lệnh kpi_viec_*, cần tài khoản quản trị). Máy cài phần mềm đồng bộ hai chiều với cùng trang KPI_VIEC,
 *      nên việc nhập ở web có trên máy và ngược lại. Các phép tính ở đây là bản JavaScript của app/kpi_ngay.py (tests/test_web_lenh_tim.py
 *      so từng kết quả với bản Python). Riêng «Quét 1 chạm» (AI đọc tin trên máy) vẫn phải nhờ máy làm.
 * Không có AI, không gửi dữ liệu đi đâu ngoài máy chủ Apps Script của chính bảng tính quản trị. */
(function () {
  "use strict";
  const URL_MAC_DINH = "https://script.google.com/macros/s/AKfycbyLNIpyMUpTcGeQdkrIdJtdESsVf9RbZATXyAX9WY507s-yg07VUJ2HFjRQUsoDPc5wZQ/exec";
  const CHI_XEM = "Tài khoản, mật khẩu và cài đặt chỉ đặt được trên máy đã cài phần mềm.";
  // nhóm chỉ làm trên máy (máy cũng tự từ chối nhóm này - xem app/lenh_web.py)
  const CHI_MAY = /^(kpi-netlify\/(cau-hinh|tai-khoan|thu-dang-nhap|tep)|tai-khoan|pp\/tai-khoan|pp\/cau-hinh|pp\/quy-tac|tk-quan-tri|ai(\/|$)|dang-nhap|dong-bo-google|kpi\/google|kpi\/nhap-nguon|kho(\/|$)|khoi-dong-lai|dong-phan-mem|hoan-thanh\/cau-hinh|da-kenh\/(cau-hinh|zalo|thu|excel))/;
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
  // ---------- MỞ LÀ CÓ: giữ bản dữ liệu vừa xem ngay trên thiết bị (đã che văn bản mật từ trên máy), mở trang là hiện tức thì rồi làm mới ngầm ----------
  const dem = {
    doc(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
    ghi(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* đầy bộ nhớ / trình duyệt chặn → lần sau mở chậm hơn, không sao */ } },
    xoaHet() { try { Object.keys(localStorage).filter(k => k === "qt_anh" || k.startsWith("qt_kpi_")).forEach(k => localStorage.removeItem(k)); } catch (e) { /* bỏ qua */ } }
  };
  const veLai = () => {   // dữ liệu mới về → vẽ lại màn hình đang mở (không làm gì nếu Sếp đang gõ dở)
    const o = document.activeElement;
    if (o && /^(INPUT|TEXTAREA|SELECT)$/.test(o.tagName)) return;
    try { if (/kpi\.html$/.test(location.pathname)) { if (typeof window.tai === "function") window.tai(); } else if (typeof window.taiLai === "function") window.taiLai(); } catch (e) { /* giao diện chưa sẵn sàng */ }
  };
  function nhanAnh(duLieu, luc) { const moi = {}; Object.keys(duLieu || {}).forEach(k => { try { moi[k] = JSON.parse(duLieu[k]); } catch (e) { /* phần hỏng → dùng khung rỗng */ } }); DL = moi; LUC = luc || {}; }
  function moTuBoNhoDem() {
    const a = kho.doc("qt_phien") ? dem.doc("qt_anh") : null;
    if (!a || !a.du_lieu) return false;
    nhanAnh(a.du_lieu, a.luc); moCua(); nhan();
    return true;
  }
  async function nap() {
    if (!kho.doc("qt_phien")) { hienDangNhap(""); return false; }
    let d;
    try { d = await goi({hanh_dong: "web_xem", phien: kho.doc("qt_phien")}); }
    catch (e) { if (!Object.keys(DL).length) hienDangNhap("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); return false; }
    if (d.het_phien) { kho.xoa("qt_phien"); hienDangNhap("Phiên đăng nhập đã hết hạn. Mời đăng nhập lại."); return false; }
    if (d.loi) { hienDangNhap(d.loi); return false; }
    const doi = JSON.stringify(d.luc || {}) !== JSON.stringify(LUC), daCo = Object.keys(DL).length > 0;
    nhanAnh(d.du_lieu, d.luc);
    dem.ghi("qt_anh", {du_lieu: d.du_lieu, luc: d.luc});
    moCua();
    nhan();
    if (doi && daCo) veLai();   // đang hiện bản cũ (từ bộ nhớ đệm hoặc lượt trước) mà máy vừa gửi bản mới → vẽ lại
    if (!document.hidden) goMay();   // báo máy «trang web đang mở» → máy hỏi hàng chờ dày hơn, bấm nút không phải đợi lâu
    return true;
  }

  // nhãn nhỏ trên đầu trang: đây là bản web, dữ liệu của lúc nào
  function nhan() {
    const dt = document.querySelector(".dau-tren"), dau = document.querySelector("header") || (dt && dt.parentElement);
    if (!dau) return;
    let n = document.getElementById("webNhan");
    if (!n) { n = document.createElement("div"); n.id = "webNhan"; n.style.cssText = "margin-top:8px;font-size:12.5px;opacity:.92;color:#fff"; dau.appendChild(n); }
    const ls = Object.values(LUC).sort(), l = ls[ls.length - 1] || "";
    n.textContent = "🌐 Bản xem trên web · " + (kho.doc("qt_ten") ? kho.doc("qt_ten") + " · " : "") + (l ? "dữ liệu máy gửi lúc " + l.slice(11, 16) + " ngày " + l.slice(8, 10) + "/" + l.slice(5, 7) : "máy chưa gửi dữ liệu lần nào") + (/kpi\.html$/.test(location.pathname) ? " · tự nhập KPI dùng như trên máy, ghi thẳng vào bảng tính" : " · bấm ở đây thì máy đã cài phần mềm thực hiện");
  }

  // ---------- gợi ý việc khi gõ: bản JavaScript của hàm kpi_ngay.tim trên máy (tests/test_web_tim.py so từng kết quả với bản Python) ----------
  const GIO_THEO_N = {N1: 1.5, N2: 3, N3: 6, N4: 12, N5: 24};
  const khongDau = c => String(c || "").toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/\p{Mn}/gu, "");
  const mucTheoPhut = p => (!p || p <= 120 ? "N1" : p <= 240 ? "N2" : p <= 480 ? "N3" : "N4");
  const tronChan = x => { const f = Math.floor(x), d = x - f; return d < 0.5 ? f : d > 0.5 ? f + 1 : (f % 2 === 0 ? f : f + 1); };   // làm tròn như Python: 2,5 → 2
  function maGoiY(chu, mucN, phut, dm) {
    const kd = khongDau(chu);
    let hop = dm.filter(d => d.ma !== "K01" && d.loai.length >= 6 && kd.includes(khongDau(d.loai)));
    if (hop.length) {
      const dai = Math.max(...hop.map(d => d.loai.length));
      hop = hop.filter(d => d.loai.length === dai);
      return [(hop.find(d => d.muc_n === mucN) || hop[0]).ma, 1];
    }
    if (!dm.some(d => d.ma === "K01")) return [dm[0].ma, 1];
    const gio = phut ? phut / 60 : (GIO_THEO_N[mucN] || 1);
    return ["K01", Math.max(0.5, tronChan(gio * 2) / 2)];
  }
  function timViec(q, ng, toiDa) {
    const tu = (khongDau(q).match(/[0-9a-z]{2,}/g) || []).slice(0, 8);
    if (!tu.length || !ng || !ng.dm || !ng.dm.length) return [];
    const dm = ng.dm, can = Math.max(1, Math.ceil(tu.length * 6 / 10)), ra = [];   // phải khớp ít nhất 60% số từ đã gõ
    const uv = [].concat(
      (ng.vtvl || []).map(x => [0, "Vị trí việc làm", x.ten, x.san_pham || "", mucTheoPhut(x.phut), x.phut == null ? null : x.phut, x.ma, null]),
      (ng.mau || []).map(x => [1, "Sếp đã khai", x.ten, x.san_pham || "", x.n || "N1", null, "", null]),
      dm.map(d => [2, "Danh mục sản phẩm", d.ten, d.loai, d.muc_n, null, "", d.ma]));
    uv.forEach(u => {
      const cac = khongDau(u[2] + " " + u[3]).match(/[0-9a-z]+/g) || [];
      const diem = tu.filter(t => cac.some(c => c.startsWith(t))).length;
      if (diem >= can) ra.push([-diem, u[0], [...u[2]].length, u[1], u[2], u]);
    });
    const ss = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
    // thứ tự y như Python so bộ giá trị: khớp nhiều từ trước, rồi nguồn, tên ngắn, tên, sản phẩm, mức (hai việc trùng tên khác mức → lấy mức thấp)
    ra.sort((a, b) => ss(a[0], b[0]) || ss(a[1], b[1]) || ss(a[2], b[2]) || ss(a[3], b[3]) || ss(a[4], b[4]) || ss(a[5][3], b[5][3]) || ss(a[5][4], b[5][4]));
    const ket = [], da = new Set();
    for (const r of ra) {
      const [, nguon, ten, sp, muc, phut, maCv, ma] = r[5], khoa = ten.toLowerCase();
      if (da.has(khoa)) continue;
      da.add(khoa);
      const [ma2, sl] = ma ? [ma, 1] : maGoiY(sp + " " + [...ten].slice(0, 60).join(""), muc, phut, dm);
      ket.push({nguon, ten, san_pham: sp, muc_n: muc, phut, ma_cv: maCv, ma: ma2, so_luong: sl});
      if (ket.length >= (toiDa || 8)) break;
    }
    return ket;
  }

  // ---------- gửi lệnh tự nhập KPI về máy đã cài phần mềm và chờ kết quả ----------
  const QUA_MAY = /^kpi-ngay\/(nhat_ky|goi_y|them|sua|ghi|nhanh|nap|go|muc_tieu|viec_mau)$/;
  const KPI_MOI = {};   // ngày → {d: tình hình KPI máy vừa trả, t: lúc nhận} - mới hơn ảnh chụp 5 phút/lần
  const ngu = ms => new Promise(r => setTimeout(r, ms));
  const thamSo = q => { const c = q.toString(); return /^[A-Za-z0-9_=&,.%-]{0,200}$/.test(c) ? c : ""; };
  // hỏi máy một lệnh ĐỌC, không quá `nghi` mili giây một lần cho mỗi khoá và không hỏi chồng nhau; trong lúc chờ dùng lại câu trả lời trước
  const DOC_MAY = {};
  async function docMay(khoa, duong, ts, nghi, choLanDau, choGiay) {
    const o = DOC_MAY[khoa] || (DOC_MAY[khoa] = {d: null, t: 0, dang: null});
    if (!o.dang && Date.now() - o.t > nghi) {
      o.t = Date.now();
      o.dang = quaMay(duong, ts, null, choGiay || 30).then(kq => { if (kq && !kq.loi) o.d = kq; return kq; }).finally(() => { o.dang = null; });
    }
    if (o.d === null && o.dang && choLanDau) await o.dang;
    return o.d;
  }
  async function quaMay(duong, ts, than, choGiay) {
    let r;
    try { r = await goi({hanh_dong: "web_lenh", phien: kho.doc("qt_phien"), duong, ts, than}); }
    catch (e) { return {loi: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."}; }
    if (r.het_phien) { kho.xoa("qt_phien"); hienDangNhap("Phiên đăng nhập đã hết hạn. Mời đăng nhập lại."); return {loi: "Phiên đăng nhập đã hết hạn"}; }
    if (r.loi) return {loi: r.loi};
    const het = Date.now() + (choGiay || 80) * 1000;
    while (Date.now() < het) {
      await ngu(1200);
      let k; try { k = await goi({hanh_dong: "web_lenh_kq", phien: kho.doc("qt_phien"), id: r.id}); } catch (e) { continue; }
      if (k.trang_thai !== "xong") continue;
      let d; try { d = JSON.parse(k.ket_qua); } catch (e) { return {loi: "Máy trả kết quả không đọc được"}; }
      if (d.kpi_ngay && d.kpi_ngay.ngay) KPI_MOI[d.kpi_ngay.ngay] = {d: d.kpi_ngay, t: Date.now()};
      return d.kq || {};
    }
    return {loi: "Máy đã cài phần mềm chưa phản hồi (có thể đang tắt hoặc mất mạng). Lệnh đã xếp hàng: máy sẽ làm khi hoạt động lại, Sếp mở lại trang sau để xem kết quả."};
  }
  // ---------- TỰ NHẬP KPI: web ghi thẳng lên trang KPI_VIEC (nơi gốc dùng chung với máy) ----------
  const VIEC = {};                                   // ngày → {viec, tong, muc_tieu, t}
  const SO_KHOA = new Map(), KHOA_SO = new Map();    // giao diện cần mã số cho từng việc; nơi lưu dùng khoá chữ
  const idCua = k => { if (!KHOA_SO.has(k)) { const n = KHOA_SO.size + 1; KHOA_SO.set(k, n); SO_KHOA.set(n, k); } return KHOA_SO.get(k); };
  const khoaMoi = () => [...crypto.getRandomValues(new Uint8Array(7))].map(b => b.toString(16).padStart(2, "0")).join("");
  const hai = n => String(n).padStart(2, "0");
  const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}`; };
  const bayGio = () => { const d = new Date(); return `${homNay()} ${hai(d.getHours())}:${hai(d.getMinutes())}:${hai(d.getSeconds())}`; };
  const soThuc = v => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? n : null; };
  const chuO = c => (/^[=+\-@]/.test(String(c || "")) ? "'" + c : String(c || ""));   // như _o() trên máy: không cho chữ thành công thức
  const tron = (x, n) => { const m = Math.pow(10, n); return Math.round((x + Number.EPSILON) * m) / m; };
  class LoiNhap extends Error {}
  async function mayChu(g) {
    let r;
    try { r = await goi({...g, phien: kho.doc("qt_phien")}); } catch (e) { throw new LoiNhap("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); }
    if (r.het_phien) { kho.xoa("qt_phien"); hienDangNhap("Phiên đăng nhập đã hết hạn. Mời đăng nhập lại."); throw new LoiNhap("Phiên đăng nhập đã hết hạn"); }
    if (r.loi) throw new LoiNhap(r.loi);
    return r;
  }
  async function layNgay(ng) {
    const luc = Date.now(), r = await mayChu({hanh_dong: "kpi_viec_ds", ngay: ng});
    if (VIEC[ng] && VIEC[ng].t > luc) return VIEC[ng];   // trong lúc chờ Sếp vừa thêm / sửa việc → bản đang giữ mới hơn, không đè
    const cu = VIEC[ng], moi = {viec: r.viec || [], tong: r.tong, muc_tieu: r.muc_tieu || {}, t: Date.now()};
    VIEC[ng] = moi;
    dem.ghi("qt_kpi_" + ng, {viec: moi.viec, tong: moi.tong, muc_tieu: moi.muc_tieu});
    moi.doi = !cu || JSON.stringify([cu.viec, cu.tong, cu.muc_tieu]) !== JSON.stringify([moi.viec, moi.tong, moi.muc_tieu]);
    return moi;
  }
  const DANG_LAM_MOI = {};
  async function taiNgay(ng, ep) {
    if (ep) return layNgay(ng);
    if (!VIEC[ng]) { const c = dem.doc("qt_kpi_" + ng); if (c && c.viec) VIEC[ng] = {...c, t: 0}; }   // mở trang: hiện ngay bản đã xem lần trước
    if (!VIEC[ng]) return layNgay(ng);
    if (Date.now() - VIEC[ng].t > 3000 && !DANG_LAM_MOI[ng]) {   // rồi hỏi máy chủ ngầm phía sau; có gì khác thì vẽ lại
      DANG_LAM_MOI[ng] = layNgay(ng).then(m => { if (m.doi) veLai(); }).catch(() => {}).finally(() => { DANG_LAM_MOI[ng] = null; });
    }
    return VIEC[ng];
  }
  const luuViec = async (ng, x) => {   // ghi một việc rồi cập nhật ngay bản đang giữ trong trình duyệt
    x.cap_nhat = Date.now();
    await mayChu({hanh_dong: "kpi_viec_luu", viec: [x]});
    const v = VIEC[ng] || (VIEC[ng] = {viec: [], tong: null, muc_tieu: {}, t: 0});
    v.viec = v.viec.filter(o => o.khoa !== x.khoa).concat(x.da_xoa === "1" ? [] : [x]);
    v.t = Date.now();
    dem.ghi("qt_kpi_" + ng, {viec: v.viec, tong: v.tong, muc_tieu: v.muc_tieu});
  };
  const timViecDaTai = id => { const k = SO_KHOA.get(Number(id)); for (const ng of Object.keys(VIEC)) { const x = VIEC[ng].viec.find(o => o.khoa === k); if (x) return [ng, x]; } return [null, null]; };
  const danhMuc = () => (lay("kpi-ngay/nguon-tim") || {}).dm || [];

  function suaViec(g, moi) {   // bản JS của kpi_ngay.sua: cùng điều kiện, cùng câu báo lỗi
    if (g.trang_thai === "da_ghi" && "trang_thai" in moi) throw new LoiNhap("Việc này đã ghi KPI rồi");
    if ("viec" in moi) { g.viec = String(moi.viec == null ? "" : moi.viec).replace(/\s+/g, " ").trim().slice(0, 500); if (g.viec.length < 6) throw new LoiNhap("Tên công việc quá ngắn"); }
    if ("ma" in moi) { if (!danhMuc().some(d => d.ma === moi.ma)) throw new LoiNhap("Mã sản phẩm không có trong danh mục"); g.ma = moi.ma; }
    if ("so_luong" in moi) { const sl = soThuc(moi.so_luong) || 0; if (!(sl > 0 && sl <= 50)) throw new LoiNhap("Số lượng phải từ 0 đến 50"); g.so_luong = sl; }
    if ("minh_chung" in moi) g.minh_chung = String(moi.minh_chung == null ? "" : moi.minh_chung).slice(0, 300);
    for (const k of ["tg_chuan_bi", "tg_thuc_te"]) if (k in moi) { const v = soThuc(moi[k]) || 0; if (!(v >= 0 && v <= 500)) throw new LoiNhap("Thời gian phải từ 0 đến 500 giờ"); g[k] = v; }
    if (moi.trang_thai === "moi" || moi.trang_thai === "bo") g.trang_thai = moi.trang_thai;
    return g;
  }
  function dongKpi(g, sp, heSo) {   // bản JS của kpi_ngay.dong_kpi: một dòng KPIPHONG cho một việc
    const k = Number(g.so_luong) || 1;
    return {ngay: `${g.ngay.slice(8, 10)}/${g.ngay.slice(5, 7)}/${g.ngay.slice(0, 4)}`, noi_dung: chuO(g.viec), minh_chung: chuO(g.minh_chung || ""),
            loai: sp.loai, muc_dich: sp.muc_dich, ten_sp: sp.ten, ma: sp.ma, tg_chuan: sp.thoi_gian, i: Number(g.tg_chuan_bi) || 0, j: Number(g.tg_thuc_te) || 0, cap_ij: true, k: k, don_vi: sp.don_vi,
            m: tron((Number(sp.diem) || 0) * k, 6), n: heSo.n, o: heSo.o, p: heSo.p};
  }
  async function napMot(ng, g) {
    if (!g || g.trang_thai === "bo") throw new LoiNhap("Không thấy việc cần ghi");
    const nt = lay("kpi-ngay/nguon-tim") || {}, sp = (nt.dm || []).find(d => d.ma === g.ma);
    if (!sp) throw new LoiNhap("Chưa chọn mã sản phẩm trong danh mục");
    const dong = dongKpi(g, sp, nt.he_so || {});
    const r = await mayChu({hanh_dong: "kpi_viec_nap", khoa: g.khoa, dong});
    Object.assign(g, r.viec || {}); VIEC[ng].t = 0;
    return `KPIPHONG › dòng ${r.dong} (${r.moi ? "thêm mới" : "cập nhật"}) · ${sp.ma} · ${+dong.m.toPrecision(6)} điểm`;
  }
  const PHUT_MOI_LUOT = 30;
  async function bamNhanh(ng, maCv, them) {   // bản JS của kpi_ngay.bam_nhanh: cả ngày gộp thành MỘT dòng K01 tính theo giờ
    const mau = ((lay("kpi-ngay") || {}).nut_nhanh || []), ten = {}; mau.forEach(n => { ten[n.ma_cv] = n.ten; });
    if (!(maCv in ten)) throw new LoiNhap("Loại việc không hợp lệ");
    const v = await taiNgay(ng, true), g = v.viec.find(o => o.nguon === "nhanh");
    let dem = {}; try { dem = g ? JSON.parse(g.chi_tiet || "{}") : {}; } catch (e) { dem = {}; }
    dem[maCv] = Math.max(0, (dem[maCv] || 0) + (Number(them) >= 0 ? 1 : -1));
    Object.keys(dem).forEach(m => { if (!(dem[m] > 0)) delete dem[m]; });
    const tong = Object.values(dem).reduce((a, b) => a + b, 0);
    const viec = "Hỗ trợ, vận hành hệ thống trong ngày: " + Object.keys(dem).filter(m => m in ten).map(m => `${ten[m]} (${dem[m]} lượt)`).join("; ");
    const gio = Math.max(0.5, tronChan(tong * PHUT_MOI_LUOT / 60 * 2) / 2);
    if (!g) {
      if (tong) await luuViec(ng, {khoa: "nhanh-" + ng, ngay: ng, nguon: "nhanh", viec, ma: "K01", so_luong: gio, ly_do: `Sổ hỗ trợ một chạm · ${PHUT_MOI_LUOT} phút mỗi lượt`,
                                   minh_chung: `${tong} lượt hỗ trợ trong ngày`, ai: "", luc: bayGio(), trang_thai: "moi", ma_cv: "", chi_tiet: JSON.stringify(dem), khoa_kpi: "", dong: "", diem: "", loi: ""});
    } else if (tong) {
      await luuViec(ng, {...g, viec, so_luong: gio, minh_chung: `${tong} lượt hỗ trợ trong ngày`, chi_tiet: JSON.stringify(dem), trang_thai: "moi"});
    } else if (g.trang_thai === "da_ghi") {
      throw new LoiNhap("Dòng hỗ trợ của ngày đã nạp KPI – bấm «Gỡ» ở dòng đó trước khi bớt về 0");
    } else {
      await luuViec(ng, {...g, da_xoa: "1"});
    }
    return {luot: dem[maCv] || 0, tong};
  }
  async function thaoTacKpi(hd, ng, d) {   // trả đúng dạng {tb} / {loi} như API của máy
    if (hd === "them") {
      const nt = lay("kpi-ngay/nguon-tim") || {};
      const g = suaViec({khoa: khoaMoi(), ngay: ng, nguon: "tay", viec: "(chưa nhập)", ma: "", so_luong: 1, ly_do: "Sếp tự nhập", minh_chung: "", ai: "", luc: bayGio(), trang_thai: "moi",
                         ma_cv: (nt.vtvl || []).some(x => x.ma === d.ma_cv) ? d.ma_cv : "", chi_tiet: "", khoa_kpi: "", dong: "", diem: "", loi: ""},
                        {viec: d.viec || "", ma: d.ma || "", so_luong: d.so_luong || 1});
      await luuViec(ng, g);
      return {tb: "Đã thêm việc – bấm «Ghi KPI» để đưa vào KPIPHONG"};
    }
    if (hd === "nhanh") return bamNhanh(ng, d.ma_cv || "", d.them == null ? 1 : d.them);
    if (hd === "muc_tieu" && !("ai_dung" in d) && !("doc_lenh_ai" in d) && !("ten" in d)) {
      const cu = (VIEC[ng] && VIEC[ng].muc_tieu) || (await taiNgay(ng)).muc_tieu || {}, mt = {muc_tieu_ngay: cu.muc_tieu_ngay || 0, muc_tieu_thang: cu.muc_tieu_thang || 0};
      for (const k of ["muc_tieu_ngay", "muc_tieu_thang"]) if (k in d) { const v = soThuc(d[k]) || 0; if (!(v >= 0 && v <= 1000)) throw new LoiNhap("Mục tiêu điểm phải từ 0 đến 1000"); mt[k] = v; }
      const r = await mayChu({hanh_dong: "kpi_muc_tieu", muc_tieu: {...mt, cap_nhat: Date.now()}});
      Object.keys(VIEC).forEach(n => { VIEC[n].muc_tieu = r.muc_tieu; });
      return {tb: "Đã lưu mục tiêu", ...r.muc_tieu};
    }
    if (hd === "nap") {
      const kq = [];
      for (const id of (d.ids || []).filter(Number.isInteger).slice(0, 60)) {
        const [n2, g] = timViecDaTai(id);
        try { kq.push({id, ok: true, tb: await napMot(n2, g)}); } catch (e) { kq.push({id, ok: false, tb: String(e.message).slice(0, 200)}); }
      }
      return {tb: `Đã nạp ${kq.filter(x => x.ok).length}/${kq.length} việc vào KPIPHONG`, kq};
    }
    const [n2, g] = timViecDaTai(d.id);
    if (!g) throw new LoiNhap(hd === "ghi" ? "Không thấy việc cần ghi" : "Không thấy gợi ý");
    if (hd === "sua") { await luuViec(n2, suaViec({...g}, d)); return {tb: "Đã lưu"}; }
    if (hd === "ghi") {
      if (["viec", "ma", "so_luong", "minh_chung"].some(k => k in d)) { const moi = {...d}; delete moi.trang_thai; const g2 = suaViec({...g}, moi); await luuViec(n2, g2); return {tb: "Đã ghi: " + await napMot(n2, VIEC[n2].viec.find(o => o.khoa === g2.khoa))}; }
      return {tb: "Đã ghi: " + await napMot(n2, g)};
    }
    if (hd === "go") {
      if (g.trang_thai !== "da_ghi") throw new LoiNhap("Việc này chưa nạp KPI");
      const r = await mayChu({hanh_dong: "kpi_viec_go", khoa: g.khoa});
      Object.assign(g, r.viec || {}); VIEC[n2].t = 0;
      return {tb: r.xoa ? "Đã gỡ khỏi KPIPHONG" : "Không thấy dòng trên KPIPHONG (có thể đã bị xoá tay) – đã đưa việc về chờ nạp"};
    }
    return null;   // việc cần máy làm (Quét 1 chạm, ghi nhật ký cho AI, kéo việc mẫu)
  }
  let dangHoi = null, hoiLuc = 0;
  async function kpiNgay(q) {
    const anh = lay("kpi-ngay") || {}, ng = q.get("ngay") || homNay(), v = await taiNgay(ng), may = KPI_MOI[ng];
    // đang «Quét 1 chạm»: tình hình quét lấy từ máy (không quá 4 giây hỏi một lần, không hỏi chồng nhau)
    const dangQuet = may && Date.now() - may.t < 600000 && may.d.tinh_trang && may.d.tinh_trang.dang_chay;
    if (dangQuet && !dangHoi && Date.now() - hoiLuc > 4000) { hoiLuc = Date.now(); dangHoi = quaMay("kpi-ngay", thamSo(q), null, 25).finally(() => { dangHoi = null; VIEC[ng] && (VIEC[ng].t = 0); }); }
    let dem = {}; const nh = v.viec.find(o => o.nguon === "nhanh"); try { dem = nh ? JSON.parse(nh.chi_tiet || "{}") : {}; } catch (e) { dem = {}; }
    const so = x => (x === "" || x == null ? null : Number(x));
    const goiY = v.viec.map(o => ({...o, id: idCua(o.khoa), so_luong: Number(o.so_luong) || 1, dong: so(o.dong), diem: so(o.diem), loi: o.loi || null, tg_chuan_bi: so(o.tg_chuan_bi), tg_thuc_te: so(o.tg_thuc_te)}))
      .sort((a, b) => (b.trang_thai === "moi") - (a.trang_thai === "moi") || (a.luc < b.luc ? 1 : a.luc > b.luc ? -1 : 0) || Number(b.cap_nhat) - Number(a.cap_nhat));
    const t = v.tong, cong = k => tron(Object.values(t || {}).reduce((a, x) => a + (Number(x[k]) || 0), 0), 4), mt = v.muc_tieu || {};
    return {...anh, ngay: ng, hom_nay: homNay(),
            cai_dat: {...(anh.cai_dat || {}), ...(Number(mt.cap_nhat) > 0 ? {muc_tieu_ngay: mt.muc_tieu_ngay || 0, muc_tieu_thang: mt.muc_tieu_thang || 0} : {})},
            tinh_trang: dangQuet ? may.d.tinh_trang : {...(anh.tinh_trang || {}), dang_chay: false, tb: ""}, ai_su_kien: dangQuet ? (may.d.ai_su_kien || []) : [],
            nhat_ky: [], goi_y: goiY, nut_nhanh: (anh.nut_nhanh || []).map(n => ({...n, luot: dem[n.ma_cv] || 0})),
            tong: t == null ? null : {ngay: t[ng.split("-").reverse().join("/")] || {viec: 0, chuan: 0, dat: 0}, thang: {viec: Math.trunc(cong("viec")), chuan: cong("chuan"), dat: cong("dat")}, theo_ngay: t}};
  }
  // báo cho máy biết trang KPI đang mở → máy hỏi hàng chờ dày hơn, lệnh đầu tiên không phải đợi lâu
  function goMay() { if (kho.doc("qt_phien") && kho.doc("qt_vai") === "quan_tri") goi({hanh_dong: "web_lenh", phien: kho.doc("qt_phien"), duong: "ping", ts: "", than: null}).catch(() => {}); }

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
              loi: "Máy đã cài phần mềm chưa phản hồi nên mới có thông tin quản lý của văn bản. Khi máy bật, mở lại sẽ có phần phân tích và dự thảo."};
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
    if (duong === "kpi-ngay/tim") return timViec(g("q"), lay("kpi-ngay/nguon-tim"), 8);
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
      if (duong === "dang-xuat") { try { await goi({hanh_dong: "dang_xuat", phien: kho.doc("qt_phien")}); } catch (e) { /* mất mạng vẫn xoá phiên trên trình duyệt */ } kho.xoa("qt_phien"); kho.xoa("qt_ten"); kho.xoa("qt_vai"); dem.xoaHet(); return tra({ok: true}); }
      if (QUA_MAY.test(duong)) {   // tự nhập KPI: gửi về máy làm thật
        let than = {}; try { than = JSON.parse((o && o.body) || "{}"); } catch (e) { than = {}; }
        const hd = duong.split("/")[1], ng = q.get("ngay") || homNay();
        try { const kq = await thaoTacKpi(hd, ng, than); if (kq) return tra(kq); }
        catch (e) { if (e instanceof LoiNhap) return tra({loi: e.message}); throw e; }
        bao("Việc này cần máy đã cài phần mềm làm (AI đọc tin trên máy) – đang gửi về máy…");
        return tra(await quaMay(duong, thamSo(q), than));
      }
      if (CHI_MAY.test(duong)) { bao(CHI_XEM); return tra({loi: CHI_XEM, tb: CHI_XEM}); }
      // mọi thao tác nghiệp vụ khác: ĐIỀU KHIỂN TỪ XA - máy đã cài phần mềm làm, web chờ kết quả
      let than = {}; try { than = JSON.parse((o && o.body) || "{}"); } catch (e) { than = {}; }
      if (than === null || typeof than !== "object" || Array.isArray(than)) than = {};
      bao("Đang gửi lệnh về máy đã cài phần mềm…");
      const kq = await quaMay(duong, thamSo(q), than);
      if (kq && !kq.loi) { setTimeout(nap, 9000); setTimeout(nap, 30000); setTimeout(nap, 90000); }   // máy làm xong sẽ gửi ảnh chụp mới → đọc lại
      return tra(kq);
    }
    if (duong === "kpi-ngay") return tra(await kpiNgay(q));
    // diễn biến đang chạy và chi tiết: hỏi thẳng máy (qua hàng chờ), máy tắt thì dùng ảnh chụp
    if (duong === "tien-trinh") { const d = await docMay("tien-trinh?" + thamSo(q), duong, thamSo(q), 3500, true); if (d) return tra(d); }
    if (duong === "van-ban-di" && q.get("tt") === "1") { const d = await docMay("van-ban-di", duong, "tt=1", 3500, true); return tra(d || {dang_chay: false, giai_doan: "", muc: [], buoc: [], kq: {}, bat_dau: 0, tb: ""}); }
    if (/^van-ban\/\d+$/.test(duong)) { const d = await docMay(duong, duong, "xem=0", 20000, true, 14); if (d && d.id) return tra(d); }
    if (/^van-ban\/\d+\/(chuan-bi|kpi-goi-y)$/.test(duong)) return tra((await docMay(duong, duong, "", 5000, true)) || {loi: "Máy đã cài phần mềm chưa phản hồi"});
    if (/(^|\/)nhat-ky$/.test(duong)) return tra((await docMay(duong + "?" + thamSo(q), duong, thamSo(q), 30000, true)) || []);
    const d = duongDayDu.startsWith("/api/") ? doc(duong, q) : null;
    if (d === null || d === undefined) throw new Error("Phần này chỉ có trên máy đã cài phần mềm");   // giống lỗi mạng: giao diện tự bỏ qua, để trống
    return tra(d);
  };
  // Hộp hỏi «Sếp có chắc…» và ô nhập của các nút thao tác giữ nguyên như trên máy: bấm trên web là làm thật trên máy nên vẫn phải hỏi lại.
  // Liên kết tải tệp / mở trang của máy (bắt đầu bằng «/») không có trên web.
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href^='/']");
    if (a) { e.preventDefault(); e.stopPropagation(); bao("Tệp và trang này chỉ mở được trên máy đã cài phần mềm."); }
  }, true);

  window.WEB_CHI_XEM = {nap, hienDangNhap, timViec, dongKpi};
  const batDau = () => { moTuBoNhoDem(); nap(); setInterval(() => { if (kho.doc("qt_phien")) nap(); }, 300000); };   // 5 phút đọc lại ảnh chụp một lần
  if (document.body) batDau(); else document.addEventListener("DOMContentLoaded", batDau);
})();
