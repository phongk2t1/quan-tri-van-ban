/* KPI LÃNH ĐẠO – BẢN CÁ NHÂN.
 * Dùng lại NGUYÊN 15 công cụ của phần mềm KPI (các tệp ld8*.js, không sửa), chỉ thay «lớp gọi máy chủ»:
 * thay vì hỏi máy chủ KPI của cơ quan, lớp này đọc trang KPIPHONG + DM_SAN_PHAM trong bảng tính cá nhân
 * (qua ứng dụng web Apps Script «Quản trị văn bản», cần phiên đăng nhập của trang quản trị) rồi TỰ TÍNH trong trình duyệt.
 * Chỉ đọc, không ghi gì vào bảng tính. Không dùng AI.
 *
 * Cột của KPIPHONG (dữ liệu từ dòng 3): A TT · B Nội dung · C Ngày · D Loại · E Mục đích · F Tên sản phẩm · G Mã · H Thời gian chuẩn ·
 * I Giờ chuẩn bị · J Giờ thực tế · K Số lượng · L Đơn vị · M Điểm chuẩn · N/O/P Hệ số hoàn thành/chất lượng/tiến độ · Q Điểm thực đạt · R Ghi chú · S Minh chứng. */
window.KPI_API = (function () {
  'use strict';
  var URL_MAC_DINH = 'https://script.google.com/macros/s/AKfycbyLNIpyMUpTcGeQdkrIdJtdESsVf9RbZATXyAX9WY507s-yg07VUJ2HFjRQUsoDPc5wZQ/exec';
  var ME = 'ca-nhan', DON_VI = [{ id: 'cq', name: 'Ủy ban MTTQ Việt Nam tỉnh Quảng Trị', parentId: '' }, { id: 'vp', name: 'Văn phòng', parentId: 'cq' }];
  var TAI = { year: 1904, day: 8, over: 1.1, under: 0.5 };          // quỹ giờ làm việc năm, giống phần mềm KPI
  var HE_SO = [1, 0.8, 0.5, 0];                                     // thứ tự mức của 3 cột hệ số
  var MUC = { n: ['Hoàn thành 100%', 'Hoàn thành từ 80% đến dưới 100%', 'Hoàn thành từ 60% đến dưới 80%', 'Hoàn thành dưới 60%'],
    o: ['Đạt yêu cầu', 'Sai sót cơ bản', 'Sai sót nghiêm trọng', 'Sản phẩm không sử dụng được'],
    p: ['Đúng hoặc trước thời hạn', 'Chậm dưới 01 ngày', 'Chậm từ 01 ngày đến dưới 02 ngày', 'Chậm từ 02 ngày trở lên'] };
  var kho = { doc: function (k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k) || ''; } catch (e) { return ''; } } };
  var DL = null, dangTai = null;

  // Trang 15 công cụ kiểm tra «kpi_token» để biết đã đăng nhập chưa → gắn theo phiên của trang quản trị
  try { if (kho.doc('qt_phien')) localStorage.setItem('kpi_token', 'ca-nhan'); else localStorage.removeItem('kpi_token'); } catch (e) { /* bỏ qua */ }

  function so(v) { var t = String(v == null ? '' : v).trim().replace(/\s/g, ''); if (!t) return 0; if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.'); var n = parseFloat(t); return isFinite(n) ? n : 0; }
  function tron(v, d) { var k = Math.pow(10, d == null ? 4 : d); return Math.round(v * k) / k; }
  function ngayISO(v) { var m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; }
  function heSo(ds, v) { var i = ds.indexOf(String(v || '').trim()); return i < 0 ? null : HE_SO[i]; }
  /** Số, ký hiệu văn bản trong minh chứng hoặc tên việc (vd «80/CQTTBCĐ», «273/QĐ-MTTQ-BTT», «129-KL/TW»); không có thì trả ''. */
  function soVanBan(t) { var m = String(t || '').match(/\d+(?:-[A-Za-zÀ-ỹĐđ]+)?\/[A-Za-zÀ-ỹĐđ][0-9A-Za-zÀ-ỹĐđ\-]*(?:\/[0-9A-Za-zÀ-ỹĐđ\-]+)*/); return m && !/^\d+\/\d/.test(m[0]) ? m[0] : ''; }
  function homNay() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function cuoiThang(ym) { var a = ym.split('-'); return ym + '-' + ('0' + new Date(+a[0], +a[1], 0).getDate()).slice(-2); }

  async function goi(goiTin) {
    var r = await fetch(kho.doc('qt_url') || URL_MAC_DINH, { method: 'POST', body: JSON.stringify(goiTin), redirect: 'follow' });   // giống trang quản trị
    var d = await r.json();
    if (d.het_phien) { try { localStorage.removeItem('kpi_token'); } catch (e) { /* bỏ qua */ } throw new Error('Phiên đăng nhập đã hết hạn - đăng nhập lại ở trang quản trị'); }
    if (d.loi) throw new Error(d.loi);
    return d;
  }

  /** Tải một lần (mỗi lần mở trang), dựng danh mục + công việc theo từng tháng. */
  function tai() {
    if (DL) return Promise.resolve(DL);
    if (dangTai) return dangTai;
    return (dangTai = goi({ hanh_dong: 'kpi_ca_nhan', phien: kho.doc('qt_phien') }).then(function (d) {
      var dm = {}, items = [], loaiTruoc = '', mdTruoc = '';
      (d.dm || []).forEach(function (r, i) {   // DM_SAN_PHAM: STT, Loại, Mục đích, Tên, Mã, [Ví dụ], Thời gian chuẩn, Mức N, Điểm, Đơn vị … (ô gộp: loại/mục đích kế thừa dòng trên)
        var co6 = r.length >= 12, ma = String(r[4] || '').trim(); if (!ma) return;
        if (String(r[1] || '').trim()) { loaiTruoc = String(r[1]).trim(); mdTruoc = ''; }
        if (String(r[2] || '').trim()) mdTruoc = String(r[2]).trim();
        var diem = so(r[co6 ? 8 : 7]);
        var c = { id: ma, order: i + 1, type: loaiTruoc, purpose: mdTruoc, name: String(r[3] || '').trim(), example: co6 ? String(r[5] || '') : '',
          time: String(r[co6 ? 6 : 5] || ''), level: String(r[co6 ? 7 : 6] || ''), point: diem, unit: String(r[co6 ? 9 : 8] || ''), hours: ma === 'K01' ? 1 : tron(diem * 6, 2), active: true };
        dm[ma] = c; items.push(c);
      });
      var viec = {}, stt = 0;
      (d.kpi || []).forEach(function (r) {
        var ten = String(r[1] || '').trim(), wd = ngayISO(r[2]); if (!ten || !wd) return;
        var ma = String(r[6] || '').trim(), c = dm[ma], q = so(r[10]) || 1, g = so(r[12]) || (c ? c.point * q : 0);
        var H = heSo(MUC.n, r[13]), Q = heSo(MUC.o, r[14]), T = heSo(MUC.p, r[15]), khoa = H != null && Q != null && T != null;
        var P = so(r[16]) || (khoa ? g * H * (1 + Q + T) / 3 : 0);
        var gioTT = (so(r[8]) + so(r[9])) * (ma === 'K01' ? q : 1);   // K01 kê theo giờ: mỗi đơn vị = giờ chuẩn bị + giờ thực hiện
        var ym = wd.slice(0, 7);
        (viec[ym] || (viec[ym] = [])).push({ u: ME, id: 'V' + (++stt), name: ten.slice(0, 200), type: (c && c.type) || String(r[3] || '').trim() || 'Khác', code: ma, qty: q,
          g: tron(g), hrs: tron(gioTT, 2), sh: tron(q * (c ? c.hours : 1), 2), wd: wd, dl: ngayISO(r[19]), dn: ngayISO(r[20]) || wd, by: '',   // r[19], r[20]: hai cột bổ sung của KPIPHONG (hạn, ngày hoàn thành) lk: khoa ? 1 : 0, sc: khoa ? tron(P) : null,
          ev: String(r[18] || '').trim() ? 1 : 0, fb: 0, up: wd, H: H, Q: Q, T: T, so: soVanBan(String(r[18] || '')) || soVanBan(ten) });
      });
      var nay = homNay().slice(0, 7), ky = Object.keys(viec); if (ky.indexOf(nay) < 0) ky.push(nay);
      ky.sort();
      // ---- bảng nền chép từ CSDL KPI (trang Quản trị): có thì dùng, chưa có thì giữ mặc định ----
      var cot = function (bang, ten) { return bang && bang.length ? bang[0].map(function (x) { return String(x).trim(); }).indexOf(ten) : -1; };
      var chuan = function (v) { return String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, ''); };
      var N = d.nguoi || [], toi = null, sep = null, iC = cot(N, 'CCCD'), iTen = cot(N, 'Họ tên'), iCv = cot(N, 'Chức vụ'), iDv = cot(N, 'Mã đơn vị'), iPt = cot(N, 'CCCD người phụ trách'), iCap = cot(N, 'Cấp');
      if (iC >= 0) N.slice(1).forEach(function (r) { if (chuan(r[iC]) === chuan(d.cccd)) toi = r; });
      if (toi && iPt >= 0 && chuan(toi[iPt])) N.slice(1).forEach(function (r) { if (chuan(r[iC]) === chuan(toi[iPt])) sep = r; });
      var V = d.don_vi || [], dv = [], jM = cot(V, 'Mã đơn vị'), jT = cot(V, 'Tên đơn vị'), jC = cot(V, 'Mã đơn vị cha');
      if (jM >= 0 && jT >= 0) V.slice(1).forEach(function (r) { if (String(r[jM]).trim()) dv.push({ id: String(r[jM]).trim(), name: String(r[jT]).trim(), parentId: jC >= 0 ? String(r[jC]).trim() : '' }); });
      var maDv = toi && iDv >= 0 ? String(toi[iDv]).trim() : '', coDv = dv.some(function (u) { return u.id === maDv; });
      var MH = {}, B = d.mo_hinh || [];
      if (B.length > 1) { var hd = B[0].map(function (x) { return String(x).trim(); }); B.slice(1).forEach(function (r) { var o = {}; hd.forEach(function (k, j) { if (k) o[k] = String(r[j] || ''); }); if (o.ma) MH[String(o.ma).trim()] = o; }); }
      return (DL = { ten: (toi && iTen >= 0 && String(toi[iTen]).trim()) || d.ho_ten || 'Cá nhân', chucVu: toi && iCv >= 0 ? String(toi[iCv]).trim() : '', cap: toi && iCap >= 0 ? String(toi[iCap]).trim() : '',
        donVi: coDv ? dv : DON_VI, maDv: coDv ? maDv : 'vp', tenDv: coDv ? dv.filter(function (u) { return u.id === maDv; })[0].name.split(/,\s*Cơ quan/i)[0].trim() : 'Văn phòng',
        sep: sep ? { id: 'phu-trach', fullName: String(sep[iTen] || '').trim(), title: iCv >= 0 ? String(sep[iCv] || '').trim() : '', unitId: iDv >= 0 && dv.some(function (u) { return u.id === String(sep[iDv]).trim(); }) ? String(sep[iDv]).trim() : (coDv ? maDv : 'vp') } : null,
        moHinh: MH, dm: items, viec: viec, ky: ky, nay: nay, canXuLy: (function () {
          // Văn bản đến robot đã đọc, CẦN XỬ LÝ mà chưa có dự thảo và chưa hoàn thành trên dhtn (trang VAN_BAN do ứng dụng trên máy đồng bộ lên)
          var W = d.van_ban || [], c = function (t) { return cot(W, t); }, iS = c('Số hiệu'), iY = c('Trích yếu'), iH = c('Hạn xử lý'), iT = c('Trạng thái'), iD = c('Có dự thảo'), iX = c('Hoàn thành lúc'), iN = c('Ngày đến'), ra = [];
          if (iT < 0) return ra;
          W.slice(1).forEach(function (r) {
            if (!/^Cần xử lý/.test(String(r[iT]).trim()) || (iD >= 0 && String(r[iD]).trim() === 'Có') || (iX >= 0 && String(r[iX]).trim())) return;
            var han = iH >= 0 ? String(r[iH]).trim() : '';
            var iso = han.match(/^\d{4}-\d{2}-\d{2}/) ? han.slice(0, 10) : ngayISO(han);
            ra.push({ so: iS >= 0 ? String(r[iS]).trim() : '', ty: iY >= 0 ? String(r[iY]).trim().slice(0, 160) : '', han: iso, den: iN >= 0 ? String(r[iN]).trim().slice(0, 10) : '' });
          });
          return ra.sort(function (a, b) { return (a.han ? 0 : 1) - (b.han ? 0 : 1) || a.han.localeCompare(b.han); });
        })() });
    }, function (e) { dangTai = null; throw e; }));
  }
  function kyOut(ym, nay) {
    var a = ym.split('-');
    return { id: ym, name: 'Tháng ' + a[1] + '/' + a[0], type: 'thang', startDate: ym + '-01', endDate: cuoiThang(ym), deadline: cuoiThang(ym), status: ym === nay ? 'mo' : 'chot', phase: ym === nay ? 'mo' : 'chot' };
  }
  function nguoi(D) {
    return { id: ME, unitId: D.maDv, fullName: D.ten, title: D.chucVu, level: 'canbo', managerId: D.sep ? D.sep.id : '', selfEval: true, isAdmin: true, active: true, mustChange: false, isStaff: false, isVoter: false, extra: [] };
  }
  /** Người phụ trách đánh giá (lấy từ bảng NguoiDung): không tự kê, chỉ để các công cụ biết ai là người chấm. */
  function nguoiSep(D) {
    return { id: D.sep.id, unitId: D.sep.unitId, fullName: D.sep.fullName, title: D.sep.title, level: 'truong', managerId: '', selfEval: false, isAdmin: false, active: true, mustChange: false, isStaff: false, isVoter: false, extra: [] };
  }
  /** Chỉ số của một tháng, cùng công thức với phần mềm KPI: G, G×H, G×H×Q, G×H×T, P, số việc, số việc đã chấm. */
  function p2(ds) {
    var r = { G: 0, GH: 0, GHQ: 0, GHT: 0, P: 0, n: 0, done: 0 };
    (ds || []).forEach(function (t) { r.n++; if (!t.lk) return; r.G += t.g; r.P += t.sc || 0; r.GH += t.g * t.H; r.GHQ += t.g * t.H * t.Q; r.GHT += t.g * t.H * t.T; r.done++; });
    Object.keys(r).forEach(function (k) { r[k] = tron(r[k]); });
    return r;
  }
  var HANH_DONG = {
    bootstrap: function (D) {
      return { user: nguoi(D), hasReports: true, units: D.donVi, periods: D.ky.slice().reverse().map(function (k) { return kyOut(k, D.nay); }) };
    },
    catalog: function (D) { return { items: D.dm }; },
    leaderBoard: function (D, d) {
      var ym = String(d.periodId || ''), i = D.ky.indexOf(ym);
      if (i < 0) throw new Error('Không có kỳ ' + ym);
      var ds = D.viec[ym] || [], cham = ds.filter(function (t) { return t.lk; }).length;
      var truoc = i > 0 ? { name: kyOut(D.ky[i - 1], D.nay).name, p2: p2(D.viec[D.ky[i - 1]]) } : null;
      return { today: homNay(), period: kyOut(ym, D.nay), prev: truoc, admin: true,
        people: [{ user: nguoi(D), status: !ds.length ? 'chua_lap' : cham === ds.length ? 'da_chot' : 'cho_duyet', taskCount: ds.length, p2: p2(ds), reports: 0 }]
          .concat(D.sep ? [{ user: nguoiSep(D), status: 'khong_ke', taskCount: 0, p2: p2([]), reports: 1 }] : []),
        tasks: ds.map(function (t) { var o = {}; Object.keys(t).forEach(function (k) { if (k !== 'H' && k !== 'Q' && k !== 'T' && k !== 'so') o[k] = t[k]; }); return o; }),
        load: { year: TAI.year, day: TAI.day, over: TAI.over, under: TAI.under, months: 1, quota: tron(TAI.year / 12, 2) } };
    },
    /** «Giải thích công cụ»: lấy từ trang tính mo_hinh (chép từ CSDL KPI); chưa có thì trang dùng nội dung gốc đi kèm (ld8-mh.js). */
    ldModel: function (D, d) { var r = D.moHinh[String(d.id || '')];
      return { item: r ? { id: r.ma, title: r.cong_cu || '', tacGia: r.tac_gia || '', mucDich: r.muc_dich || '', cachLam: r.cach_lam || '', cachDoc: r.cach_doc || '', luuY: r.luu_y || '', taiLieu: r.tai_lieu || '' } : null }; },
    /** Hồ sơ cán bộ: chỉ số kỳ đang chọn, 6 kỳ gần nhất, danh sách công việc. */
    leaderProfile: function (D, d) {
      var ym = String(d.periodId || ''), i = D.ky.indexOf(ym);
      if (i < 0) throw new Error('Không có kỳ ' + ym);
      var ds = D.viec[ym] || [], tai = { year: TAI.year, day: TAI.day, over: TAI.over, under: TAI.under, months: 1, quota: tron(TAI.year / 12, 2) };
      var cham = ds.filter(function (t) { return t.lk; }).length;
      return { today: homNay(), period: kyOut(ym, D.nay), owner: nguoi(D), managerName: D.sep ? D.sep.fullName : '', mgrComment: '', result: '', load: tai, redo: 0, fbs: 0,
        status: !ds.length ? 'chua_lap' : cham === ds.length ? 'da_chot' : 'cho_duyet',
        trend: D.ky.slice(Math.max(0, i - 5), i + 1).map(function (k) { var v = D.viec[k] || [], gio = 0; v.forEach(function (t) { gio += t.sh; });
          return { periodId: k, name: kyOut(k, D.nay).name, p2: p2(v), status: v.length ? 'da_chot' : '', n: v.length, sh: tron(gio, 2), quota: tai.quota }; }),
        tasks: ds.map(function (t) { return { id: t.id, name: t.name, type: t.type, code: t.code, qty: t.qty, wd: t.wd, dl: t.dl, dn: t.dn, lk: t.lk, ev: t.ev, fb: 0, by: '', H: t.H, Q: t.Q, T: t.T, date: t.lk ? t.wd : '' }; }) };
    },
    tvOpen: function () { return { key: 'ca-nhan' }; },
    /** Màn hình tivi: tháng hiện tại (chưa có việc thì tháng gần nhất có việc), cùng cách tính với phần mềm KPI. */
    tvBoard: function (D) {
      var today = homNay(), co = D.ky.filter(function (k) { return k <= D.nay && (D.viec[k] || []).length; }), ym = (D.viec[D.nay] || []).length ? D.nay : (co[co.length - 1] || D.nay);
      var ds = D.viec[ym] || [], L = { year: TAI.year, day: TAI.day, over: TAI.over, under: TAI.under, months: 1, quota: tron(TAI.year / 12, 2) };
      var t0 = new Date(today + 'T00:00:00Z'), mon = new Date(t0 - ((t0.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
      var P = { id: ME, name: D.ten, dept: 'vp', deptName: D.tenDv, dn: 0, dh: 0, mn: 0, mh: 0, wk: 0 }, U = { id: 'vp', name: D.tenDv, people: 1, n: 0, h: 0, dn: 0, dh: 0, lk: 0 };
      var dem = {}, gioNgay = {}, cho = 0;
      ds.forEach(function (t) { P.mn++; P.mh += t.sh; U.n++; U.h += t.sh; if (t.lk) U.lk++; else cho++; dem[t.wd] = (dem[t.wd] || 0) + 1; gioNgay[t.wd] = (gioNgay[t.wd] || 0) + t.sh; if (t.wd >= mon && t.wd <= today) P.wk += t.sh; });
      var day = today; if (!dem[today]) { var cac = Object.keys(dem).filter(function (x) { return x <= today; }).sort(); if (cac.length) day = cac[cac.length - 1]; }
      var feed = []; ds.forEach(function (t) { if (t.wd !== day) return; P.dn++; P.dh += t.sh; U.dn++; U.dh += t.sh;
        feed.push({ t: '', who: P.name, dept: P.deptName, name: t.name.slice(0, 110), type: t.type, so: t.so, h: tron(t.sh, 2), lk: t.lk, full: t.lk && t.g > 0 && t.sc >= t.g - 1e-6 ? 1 : 0 }); });
      // «Ngày này tháng trước»: cùng số ngày ở tháng liền trước; tháng trước không có việc đúng ngày đó thì lấy ngày gần nhất trước đó
      var a = today.split('-'), dTruoc = new Date(+a[0], +a[1] - 2, 1), ymT = dTruoc.getFullYear() + '-' + ('0' + (dTruoc.getMonth() + 1)).slice(-2);
      var mucTieu = ymT + '-' + a[2], dsT = D.viec[ymT] || [], cacNgay = {}; dsT.forEach(function (t) { cacNgay[t.wd] = 1; });
      var ngayT = cacNgay[mucTieu] ? mucTieu : (Object.keys(cacNgay).filter(function (x) { return x <= mucTieu; }).sort().pop() || Object.keys(cacNgay).sort()[0] || '');
      var cuaNgayT = dsT.filter(function (t) { return t.wd === ngayT; }), coSo = cuaNgayT.filter(function (t) { return t.so; });
      var thangTruoc = { ngay: ngayT || mucTieu, dung: ngayT === mucTieu, tatCa: cuaNgayT.length, ds: (coSo.length ? coSo : cuaNgayT).map(function (t) {   // có việc ghi số văn bản thì chỉ hiện các việc đó
        return { t: '', who: P.name, dept: P.deptName, name: t.name.slice(0, 110), type: t.type, so: t.so, h: tron(t.sh, 2), lk: t.lk, full: t.lk && t.g > 0 && t.sc >= t.g - 1e-6 ? 1 : 0 }; }) };
      var pct = L.quota > 0 ? tron(P.mh / L.quota) : 0, nguoiTv = { id: P.id, name: P.name, dept: P.dept, deptName: P.deptName, dn: P.dn, dh: tron(P.dh, 2), mn: P.mn, mh: tron(P.mh, 2), wk: tron(P.wk, 2), pct: pct };
      U.h = tron(U.h, 2); U.dh = tron(U.dh, 2); U.pct = pct;
      return { now: new Date().toISOString(), today: today, day: day, period: { id: ym, name: kyOut(ym, D.nay).name, startDate: ym + '-01', endDate: cuoiThang(ym) }, load: L,
        month: { staff: 1, n: U.n, h: U.h, lk: U.lk, wait: cho, over: pct >= L.over ? 1 : 0, low: pct < L.under ? 1 : 0, pct: pct },
        units: [U], people: [nguoiTv], feed: thangTruoc.ds, feedDay: thangTruoc.ngay, feedDung: thangTruoc.dung, feedTatCa: thangTruoc.tatCa, canXuLy: D.canXuLy,
        dayTasks: feed.slice().reverse().slice(0, 60),   // việc trong ngày, mới kê đứng trước
        flags: { noDate: 0, dueToday: 0, over24: Object.keys(gioNgay).filter(function (k) { return gioNgay[k] > 24; }).length, week55: P.wk >= 55 ? [P.name] : [] } };
    }
  };
  return {
    lamMoi: function () { DL = null; dangTai = null; },
    /** Trang Quản trị: tình trạng các bảng / chép bảng còn thiếu từ CSDL KPI (máy chủ kiểm tra phiên QUẢN TRỊ). */
    quanTri: function (lenh, them) { var g = { hanh_dong: lenh, phien: kho.doc('qt_phien') }; Object.keys(them || {}).forEach(function (k) { g[k] = them[k]; }); return goi(g).then(function (d) { DL = null; dangTai = null; return d; }); },
    call: function (ten, d) {
      if (ten === 'tvBoard') { DL = null; dangTai = null; }   // tivi: mỗi lần hỏi là đọc lại bảng tính
      if (!HANH_DONG[ten]) return Promise.reject(new Error('Bản cá nhân không có chức năng «' + ten + '»'));
      return tai().then(function (D) { return HANH_DONG[ten](D, d || {}); });
    }
  };
})();
