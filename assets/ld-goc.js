/* TỆP TỰ SINH bởi scripts/dung_dashboard_ca_nhan.py - KHÔNG SỬA TAY.
 * Phần giữa là khối «Dashboard lãnh đạo» chép nguyên từ assets/app.js của phần mềm KPI; đầu và cuối là phần khung của bản cá nhân. */
(function () {
  'use strict';
  var API = window.KPI_API, view = document.getElementById('view');
  var S = { periodId: '', units: [], periods: [], user: null, canAssign: false }, ACT = {}, GV = { pick: {} };
  var STATUS = { khong_ke: ['Không tự kê', 'b-gray'], chua_lap: ['Chưa lập', 'b-gray'], nhap: ['Đang soạn', 'b-gray'], cho_duyet: ['Chờ đánh giá', 'b-blue'], yeu_cau_sua: ['Yêu cầu sửa', 'b-amber'], da_chot: ['Đã đánh giá', 'b-green'] };
  var LEVEL = { thutruong: 'Thủ trưởng cơ quan', truong: 'Trưởng đơn vị', pho: 'Phó đơn vị', canbo: 'Cá nhân' };
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fdate(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : s; }
  function badge(st) { var b = STATUS[st] || [st, 'b-gray']; return '<span class="badge ' + b[1] + '">' + h(b[0]) + '</span>'; }
  function unitName(id) { var u = S.units.filter(function (x) { return x.id === id; })[0]; return u ? u.name : ''; }
  function keep(k, v) { try { sessionStorage.setItem('kpi_c:' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  function kept(k) { try { return JSON.parse(sessionStorage.getItem('kpi_c:' + k) || 'null'); } catch (e) { return null; } }
  function toast(msg, bad) { var d = document.createElement('div'); d.className = 'cn-toast' + (bad ? ' bad' : ''); d.textContent = msg; document.body.appendChild(d); setTimeout(function () { d.remove(); }, bad ? 6000 : 3000); }
  function api(ten, d) { return API.call(ten, d); }
  function render() { return veTrang(); }

  /* ======================= DASHBOARD LÃNH ĐẠO (viết thêm, chỉ đọc dữ liệu) =======================
   * Ba trang: Toàn cơ quan (ldtong), Khối lượng theo cán bộ (ldcanbo), Hồ sơ cán bộ (ldhoso).
   * Số liệu lấy từ phiếu, công việc, kết quả chấm đang có; không ghi gì vào bảng tính. */
  var LD = { d: null, key: '', unit: '', time: 'ky', st: '', prof: null, profKey: '' };
  var LD_ST = { qua: ['Quá tải', 'ld-red'], can: ['Cân bằng', 'ld-green'], it: ['Ít việc', 'ld-blue'] };
  var LD_IC = {
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10h3v10H4zm6 0V4h3v16h-3zm6 0v-7h3v7h-3z"/></svg>',
    bank: '<svg viewBox="0 0 24 24"><path d="M12 2 2 7v2h20V7L12 2zM4 11h3v7H4v-7zm6.5 0h3v7h-3v-7zM17 11h3v7h-3v-7zM2 20h20v2H2v-2z"/></svg>',
    people: '<svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-8 1.7-8 5v1h16v-1c0-3.3-4.7-5-8-5zM5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm14 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/></svg>',
    doc: '<svg viewBox="0 0 24 24"><path d="M6 2h8l5 5v15H6V2zm8 1.5V8h4.5L14 3.5zM8 12h8v1.6H8V12zm0 3.5h8v1.6H8v-1.6zM8 8.5h4v1.6H8V8.5z"/></svg>',
    target: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10h-2.2A7.8 7.8 0 1 1 12 4.2V2zm0 5a5 5 0 1 0 5 5h-2.2A2.8 2.8 0 1 1 12 9.2V7zm9.5-4.5-2 .3-.3 2-5 5a2 2 0 1 0 1.4 1.4l5-5 2-.3.3-2-1.4-1.4z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><path d="M7 2v2H4v18h16V4h-3V2h-2v2H9V2H7zM6 9h12v11H6V9zm2 2v2h2v-2H8zm3 0v2h2v-2h-2zm3 0v2h2v-2h-2zm-6 3v2h2v-2H8zm3 0v2h2v-2h-2z"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22zm7-5v-6a7 7 0 0 0-5.5-6.8V3a1.5 1.5 0 0 0-3 0v1.2A7 7 0 0 0 5 11v6l-2 2v1h18v-1l-2-2z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24"><path d="M9 21h6v-1.5H9V21zm3-19a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/></svg>',
    layers: '<svg viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7l10-5zm-7.8 9L12 14.9 19.8 11 22 12.1 12 17 2 12.1 4.2 11zm0 5L12 19.9l7.8-3.9L22 17.1 12 22 2 17.1 4.2 16z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M5 3h14v18H5V3zm3 5 1.2 1.2L11.5 7l.9.9-3.2 3.2L7.1 8.9 8 8zm5 .5h4V10h-4V8.5zM8 14l1.2 1.2 2.3-2.2.9.9-3.2 3.2-2.1-2.2.9-.9zm5 .5h4V16h-4v-1.5z"/></svg>',
    warn: '<svg viewBox="0 0 24 24"><path d="M12 2 1 21h22L12 2zm-1 7h2v6h-2V9zm0 8h2v2h-2v-2z"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M7 3h10v2h3v3a4 4 0 0 1-3.6 4A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 7.600 12 4 4 0 0 1 4 8V5h3V3zM6 7v1a2 2 0 0 0 1 1.700V7H6zm11 0v2.700A2 2 0 0 0 18 8V7h-1z"/></svg>',
    pie: '<svg viewBox="0 0 24 24"><path d="M11 2.100A10 10 0 1 0 21.9 13H11V2.100zM13 2v9h9A9 9 0 0 0 13 2z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10 3a7 7 0 1 0 4.300 12.500l5 5 1.400-1.400-5-5A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/></svg>'
  };
  function ldIc(k) { return '<i class="ld-ic">' + LD_IC[k] + '</i>'; }
  function ldN(v, d) { return Number(v || 0).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 2 : d }); }
  function ldKpi(o) { return o && o.G > 0 ? (o.GH + o.GHQ + o.GHT) / o.G / 3 : null; }
  function ldPc(v) { return v == null ? '–' : (v * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%'; }
  function ldSum(list) { var s = { G: 0, GH: 0, GHQ: 0, GHT: 0, P: 0, n: 0, done: 0 }; list.forEach(function (o) { if (o) Object.keys(s).forEach(function (k) { s[k] += o[k] || 0; }); }); return s; }
  async function ldData(force) {
    var pid = S.periodId;
    if (!force && LD.d && LD.key === pid) return LD.d;
    var old = force ? null : kept('ld:' + pid);
    var fresh = api('leaderBoard', { periodId: pid }).then(function (d) {
      keep('ld:' + pid, d);
      var changed = old && JSON.stringify(old) !== JSON.stringify(d);
      if (S.periodId === pid) { LD.d = d; LD.key = pid; if (changed && /^#\/ld(tong|canbo)/.test(location.hash)) render(); }
      return d;
    });
    if (old) { LD.d = old; LD.key = pid; fresh.catch(function () { /* giữ bản đang hiện */ }); return old; }
    return fresh;
  }
  /** Phòng/ban của một đơn vị: đơn vị cấp ngay dưới cơ quan (đơn vị gốc); cán bộ thuộc thẳng cơ quan thì tính cho cơ quan. */
  function ldDept(unitId) {
    var by = {}; S.units.forEach(function (u) { by[u.id] = u; });
    var id = unitId, guard = 0;
    while (guard++ < 20) { var u = by[id]; if (!u) break; var up = by[u.parentId]; if (!up || !by[up.parentId]) break; id = up.id; }
    return id;
  }
  function ldWeek(today) {
    var t = new Date(today + 'T00:00:00Z'), wd = (t.getUTCDay() + 6) % 7, a = new Date(t - wd * 864e5), b = new Date(+a + 6 * 864e5);
    return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)];
  }
  function ldInTime(t, d) {
    if (LD.time === 'ky') return true;
    var ds = [t.wd, t.dl, t.dn].filter(Boolean);
    if (!ds.length) return false;
    if (LD.time === 'nay') return ds.indexOf(d.today) >= 0;
    var w = ldWeek(d.today);
    return ds.some(function (x) { return x >= w[0] && x <= w[1]; });
  }
  /** Định mức giờ chuẩn: 8 giờ/ngày, 1.904 giờ/năm (158,67 giờ/tháng một người). Bản dữ liệu cũ còn lưu ở trình duyệt chưa có định mức thì dùng số mặc định. */
  function ldLoad(d) {
    var L = d.load || {}, ok = L.quota > 0;
    return { year: L.year || 1904, day: L.day || 8, over: ok ? L.over : 1.1, under: ok ? L.under : 0.5, quota: ok ? L.quota : 1904 / 12 };
  }
  /** Định mức giờ của một người trong khoảng thời gian đang xem: cả kỳ, một tuần (5 ngày) hoặc một ngày. */
  function ldQuota(d, useTime) { var L = ldLoad(d); return useTime && LD.time === 'tuan' ? L.day * 5 : useTime && LD.time === 'nay' ? L.day : L.quota; }
  /** Xếp loại khối lượng theo tổng giờ chuẩn so với định mức giờ: từ 110% là quá tải (cho phép vượt dưới 10%), từ 50% đến dưới 110% là cân bằng, dưới 50% là ít việc. */
  function ldClass(hours, quota, load) { var r = quota > 0 ? hours / quota : 0; return r >= load.over - 1e-9 ? 'qua' : r >= load.under - 1e-9 ? 'can' : 'it'; }
  function ldPct(v) { return (v * 100).toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + '%'; }
  function ldChip(k, extra) { return '<span class="ld-chip ' + LD_ST[k][1] + '">' + LD_ST[k][0] + (extra || '') + '</span>'; }
  /** Gom số liệu: theo người (chỉ người có kê khai công việc) và theo phòng/ban. */
  function ldModel(d, useTime) {
    var staff = d.people.filter(function (p) { return p.user.selfEval; }), by = {};
    var L = ldLoad(d), quota = ldQuota(d, useTime);
    staff.forEach(function (p) { by[p.user.id] = { p: p, n: 0, g: 0, hrs: 0, sh: 0, open: 0, today: 0, tasks: [] }; });
    d.tasks.forEach(function (t) {
      var r = by[t.u];
      if (!r || (useTime && !ldInTime(t, d))) return;
      r.n++; r.g += t.g || 0; r.hrs += t.hrs || 0; r.sh += t.sh || 0; r.tasks.push(t);
      if (!t.lk) r.open++;
      if (!t.lk && (t.wd === d.today || t.dl === d.today)) r.today++;
    });
    var rows = staff.map(function (p) { return by[p.user.id]; }), depts = {}, order = [];
    rows.forEach(function (r) {
      r.quota = quota; r.pct = quota > 0 ? r.sh / quota : 0; r.st = ldClass(r.sh, quota, L);
      var id = ldDept(r.p.user.unitId), x = depts[id];
      if (!x) { x = depts[id] = { id: id, name: unitName(id) || 'Chưa xếp đơn vị', n: 0, g: 0, sh: 0, people: 0, wait: 0, open: 0, rows: [] }; order.push(x); }
      x.n += r.n; x.g += r.g; x.sh += r.sh; x.people++; x.open += r.open; x.rows.push(r);
      if (r.p.status === 'cho_duyet') x.wait++;
    });
    var totalN = rows.reduce(function (s, r) { return s + r.n; }, 0), totalH = rows.reduce(function (s, r) { return s + r.sh; }, 0), avg = rows.length ? totalN / rows.length : 0;
    // Đơn vị: định mức giờ = số cán bộ × định mức một người; xếp loại theo tổng giờ của đơn vị so với định mức đó
    order.forEach(function (x) { x.per = x.people ? x.n / x.people : 0; x.perH = x.people ? x.sh / x.people : 0; x.quota = x.people * quota; x.pct = x.quota > 0 ? x.sh / x.quota : 0; x.st = ldClass(x.sh, x.quota, L); });
    return { rows: rows, depts: order, avg: avg, avgH: rows.length ? totalH / rows.length : 0, totalN: totalN, totalH: totalH, quota: quota, load: L };
  }
  /** Biểu đồ cột đôi: mỗi mục (cán bộ, đơn vị hoặc tháng) có cột TỔNG GIỜ (trục trái) và cột TỔNG SỐ VIỆC (trục phải);
   *  đường nối đỉnh các cột giờ, đường nối đỉnh các cột việc; đường thẳng bình quân giờ và bình quân việc; đường định mức giờ khi các mục cùng định mức. */
  function ldCols(items, o) {
    o = o || {};
    if (!items.length) return '<div class="muted">Chưa có dữ liệu.</div>';
    var n = items.length, slot = n > 14 ? 58 : n > 8 ? 70 : 92, L = 54, R = 50, T = 30, B = n > 8 ? 92 : 58, W = Math.max(o.minW || 620, L + R + n * slot), H = 330, pw = W - L - R, ph = H - T - B;
    slot = pw / n;
    var nice = function (v) { var st = v <= 5 ? 1 : v <= 10 ? 2 : v <= 25 ? 5 : v <= 50 ? 10 : v <= 100 ? 20 : v <= 250 ? 50 : v <= 500 ? 100 : v <= 1000 ? 200 : v <= 2500 ? 500 : 1000; return { st: st, top: Math.max(st, Math.ceil(v * 1.08 / st) * st) }; };
    var sameQ = o.quota > 0, hMax = Math.max.apply(null, items.map(function (x) { return x.sh; }).concat([sameQ ? o.quota * o.over : 0, o.avgH || 0, 1])), nMax = Math.max.apply(null, items.map(function (x) { return x.n; }).concat([o.avgN || 0, 1]));
    var ah = nice(hMax), an = nice(nMax), yh = function (v) { return T + ph - v / ah.top * ph; }, yn = function (v) { return T + ph - v / an.top * ph; }, bw = Math.min(26, slot * 0.3), g = '', cols = '', lh = '', ln = '', dots = '', rot = n > 8;
    for (var i = 0; i <= 4; i++) { var yy = T + ph - i / 4 * ph; g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '"/><text class="axh" x="' + (L - 7) + '" y="' + (yy + 4) + '" text-anchor="end">' + ldN(ah.top * i / 4, 0) + '</text><text class="axn" x="' + (W - R + 7) + '" y="' + (yy + 4) + '">' + ldN(an.top * i / 4, 1) + '</text>'; }
    items.forEach(function (x, k) {
      var cx = L + slot * (k + 0.5), x1 = cx - bw - 2, x2 = cx + 2, h1 = yh(x.sh), h2 = yn(x.n), nm = h(x.short || x.name);
      cols += '<g class="cg' + (x.act ? ' click' : '') + (x.cur ? ' cur' : '') + '"' + (x.act ? ' data-act="' + x.act + '" data-u="' + h(x.u) + '"' : '') + '><title>' + h(x.name) + ': ' + ldN(x.sh, 1) + ' giờ' + (x.quota > 0 ? ' (' + ldPct(x.sh / x.quota) + ' định mức ' + ldN(x.quota, 1) + ' giờ – ' + LD_ST[x.st][0] + ')' : '') + ', ' + x.n + ' việc</title>' +
        '<rect class="hit" x="' + (cx - slot / 2) + '" y="' + T + '" width="' + slot + '" height="' + (ph + B) + '"/>' +
        '<rect class="bh ' + LD_ST[x.st][1] + '" x="' + x1 + '" y="' + h1 + '" width="' + bw + '" height="' + Math.max(T + ph - h1, 0) + '" rx="3"/><rect class="bn" x="' + x2 + '" y="' + h2 + '" width="' + bw + '" height="' + Math.max(T + ph - h2, 0) + '" rx="3"/>' +
        '<text class="vh" x="' + (x1 + bw / 2) + '" y="' + (h1 - 5) + '" text-anchor="middle">' + ldN(x.sh, x.sh < 100 ? 1 : 0) + '</text><text class="vn" x="' + (x2 + bw / 2) + '" y="' + (h2 - 5) + '" text-anchor="middle">' + x.n + '</text>' +
        (rot ? '<text class="xl" transform="translate(' + (cx + 4) + ' ' + (T + ph + 14) + ') rotate(-40)" text-anchor="end">' + nm + '</text>' : '<text class="xl" x="' + cx + '" y="' + (T + ph + 18) + '" text-anchor="middle">' + nm + '</text>') + '</g>';
      lh += (k ? ' L' : 'M') + (x1 + bw / 2) + ' ' + h1; ln += (k ? ' L' : 'M') + (x2 + bw / 2) + ' ' + h2;
      dots += '<circle class="dh" cx="' + (x1 + bw / 2) + '" cy="' + h1 + '" r="3.2"/><circle class="dn" cx="' + (x2 + bw / 2) + '" cy="' + h2 + '" r="3.2"/>';
    });
    var hl = function (cls, y, txt, right) { return '<line class="' + cls + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="' + cls + 't" x="' + (right ? W - R - 4 : L + 4) + '" y="' + (y - 4) + '"' + (right ? ' text-anchor="end"' : '') + '>' + txt + '</text>'; }, lines = '';
    if (sameQ) lines += hl('lq', yh(o.quota * o.over), 'Ngưỡng quá tải ' + ldN(o.quota * o.over, 1) + ' giờ (110% định mức)') + hl('lu', yh(o.quota * o.under), 'Ngưỡng ít việc ' + ldN(o.quota * o.under, 1) + ' giờ (50%)');
    if (o.avgH != null) lines += hl('lah', yh(o.avgH), 'Bình quân giờ: ' + ldN(o.avgH, 1) + ' giờ/' + (o.per || 'người'));
    if (o.avgN != null) lines += hl('lan', yn(o.avgN), 'Bình quân việc: ' + ldN(o.avgN, 1) + ' việc/' + (o.per || 'người'), true);
    var leg = '<div class="ld-cols-leg"><span><i class="k-bh ld-red"></i><i class="k-bh ld-green"></i><i class="k-bh ld-blue"></i>Cột tổng giờ chuẩn (đỏ: quá tải, xanh lá: cân bằng, xanh dương: ít việc)</span><span><i class="k-bn"></i>Cột tổng số việc</span><span><i class="k-lh"></i>Đường nối đỉnh cột giờ</span><span><i class="k-ln"></i>Đường nối đỉnh cột việc</span>' +
      (o.avgH != null ? '<span><i class="k-ah"></i>Bình quân giờ</span><span><i class="k-an"></i>Bình quân việc</span>' : '') + (sameQ ? '<span><i class="k-lq"></i>Ngưỡng quá tải / ít việc</span>' : '') + '</div>';
    return '<div class="ld-cols"><div class="sc"><svg viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + Math.min(W, o.scrollW || W) + 'px;max-width:' + Math.round(W * 1.45) + 'px" role="img" aria-label="' + h(o.label || 'Tổng giờ và tổng số việc') + '">' +
      '<text class="ayt axh" x="' + L + '" y="14" text-anchor="end">Giờ</text><text class="ayt axn" x="' + (W - R) + '" y="14">Việc</text>' + g + cols + lines + (n > 1 ? '<path class="ph" d="' + lh + '"/><path class="pn" d="' + ln + '"/>' : '') + dots + '</svg></div>' + leg + '</div>';
  }
  function ldShort(name) { var w = String(name || '').trim().split(/\s+/); return w.length > 2 ? w.slice(-2).join(' ') : w.join(' '); }
  function ldHead(no, title, sub) {
    return '<div class="ld-head"><div class="ld-logo">' + (no ? '<b>' + no + '</b>' : LD_IC.chart) + '</div><div class="ld-tt"><h2>' + title + '</h2><div class="ld-line"></div></div></div><div class="ld-sub">' + sub + '</div>';
  }
  function ldCard(ic, label, value, cls, tail, go) {
    return '<button type="button" class="ld-kpi ' + (cls || '') + '" data-act="ldGo" data-go="' + (go || '') + '">' + ldIc(ic) + '<div><span>' + label + '</span><b>' + value + '</b></div>' + (tail || '') + '</button>';
  }
  function ldPanel(ic, title, body, cls, tail) { return '<section class="ld-panel ' + (cls || '') + '"><header>' + ldIc(ic) + '<h3>' + title + '</h3>' + (tail || '') + '</header><div class="ld-body">' + body + '</div></section>'; }
  function ldNames(list) { return list.length <= 1 ? list.join('') : list.slice(0, -1).join(', ') + ' và ' + list[list.length - 1]; }

  /* ---- Trang 1: Toàn cơ quan ---- */
  function ldOrgHtml(d) {
    var m = ldModel(d, false), wait = d.people.filter(function (p) { return p.status === 'cho_duyet'; }).length;
    var kpi = ldKpi(ldSum(d.people.map(function (p) { return p.p2; }))), prev = d.prev ? ldKpi(d.prev.p2) : null, delta = kpi != null && prev != null ? (kpi - prev) * 100 : null;
    var max = Math.max.apply(null, m.depts.map(function (x) { return x.pct * 100; }).concat([110])), step = max <= 150 ? 25 : max <= 300 ? 50 : 100, top = Math.ceil(max / step) * step, ticks = [];
    for (var v = 0; v <= top; v += step) ticks.push(v);
    var sorted = m.depts.slice().sort(function (a, b) { return b.pct - a.pct || b.sh - a.sh; });
    var bars = !m.depts.length ? '<div class="muted">Chưa có dữ liệu.</div>' : '<div class="ld-unit">Đơn vị: % tổng giờ chuẩn so với định mức giờ của đơn vị</div><div class="ld-hbars">' + sorted.map(function (x) {
      return '<button class="ld-hbar" data-act="ldUnit" data-u="' + h(x.id) + '" title="' + h(x.name) + ': ' + ldN(x.sh, 1) + ' giờ / định mức ' + ldN(x.quota, 1) + ' giờ (' + x.people + ' cán bộ), ' + x.n + ' việc. Bấm để xem từng cán bộ."><span class="nm">' + h(x.name) + '<small>' + ldN(x.sh, 0) + '/' + ldN(x.quota, 0) + ' giờ · ' + x.n + ' việc</small></span><span class="tr"><i class="' + LD_ST[x.st][1] + '" style="width:' + Math.max(x.pct * 100 / top * 100, x.sh ? 8 : 0) + '%"><em>' + ldPct(x.pct) + '</em></i></span></button>';
    }).join('') + '<div class="ld-axis"><span class="nm"></span><span class="tr">' + ticks.map(function (t) { return '<small style="left:' + (t / top * 100) + '%">' + t + '%</small>'; }).join('') + '</span></div></div>' +
      '<p class="muted small" style="margin:14px 0 0">Định mức giờ của đơn vị = số cán bộ × ' + ldN(m.quota, 2) + ' giờ (8 giờ/ngày, ' + ldN(m.load.year, 0) + ' giờ chuẩn/năm). Từ 110% là quá tải, từ 50% đến dưới 110% là cân bằng, dưới 50% là ít việc. Bấm vào một đơn vị để xem từng cán bộ.</p>';
    var orgCols = ldCols(sorted.map(function (x) { return { name: x.name, short: x.name.replace(/^Ban\s+/i, '').split(/[,–-]/)[0].trim(), sh: x.sh, n: x.n, st: x.st, quota: x.quota, act: 'ldUnit', u: x.id }; }), { avgH: m.depts.length ? m.totalH / m.depts.length : 0, avgN: m.depts.length ? m.totalN / m.depts.length : 0, per: 'đơn vị', label: 'Tổng giờ và tổng số việc theo phòng/ban' }) +
      '<p class="muted small" style="margin:8px 0 0">Toàn phạm vi: <b>' + ldN(m.totalH, 1) + ' giờ chuẩn</b> / định mức ' + ldN(m.rows.length * m.quota, 1) + ' giờ của ' + m.rows.length + ' cán bộ (' + ldPct(m.rows.length ? m.totalH / (m.rows.length * m.quota) : 0) + '), <b>' + m.totalN + ' việc</b>. Bình quân mỗi cán bộ: ' + ldN(m.avgH, 1) + ' giờ, ' + ldN(m.avg, 1) + ' việc.</p>';
    var cnt = { qua: 0, can: 0, it: 0 }; m.depts.forEach(function (x) { cnt[x.st]++; });
    var state = [['qua', 'Nhiều việc (quá tải)', '!'], ['can', 'Cân bằng', '!'], ['it', 'Ít việc', '✓']].map(function (x) {
      return '<button type="button" class="ld-state ' + LD_ST[x[0]][1] + (x[0] === 'can' ? ' ld-amber' : '') + '" data-act="ldState" data-k="' + x[0] + '" title="Xem các đơn vị ở mức này"><i>' + x[2] + '</i><span>' + x[1] + '</span><b>' + cnt[x[0]] + ' đơn vị</b></button>';
    }).join('');
    var over = sorted.filter(function (x) { return x.st === 'qua'; }), low = sorted.filter(function (x) { return x.st === 'it'; }).reverse();
    var tip = !m.totalN ? 'Kỳ này chưa có công việc nào được kê khai.' : over.length ? 'Hỗ trợ thêm cho <b>' + ldNames(over.map(function (x) { return h(x.name); })) + '</b> để giảm quá tải.' + (low.length ? ' Có thể điều phối từ <em>' + ldNames(low.map(function (x) { return h(x.name); })) + '</em> (đang ít việc).' : '')
      : low.length ? 'Chưa có đơn vị quá tải. <em>' + ldNames(low.map(function (x) { return h(x.name); })) + '</em> đang ít việc, có thể nhận thêm nhiệm vụ.' : 'Tổng giờ của các đơn vị đều trong mức cân bằng so với định mức, chưa cần điều phối.';
    var pri = sorted.slice().sort(function (a, b) { return (b.st === 'qua') - (a.st === 'qua') || b.wait - a.wait || b.pct - a.pct; }).filter(function (x) { return x.st === 'qua' || x.wait > 0; }).slice(0, 5);
    var table = !pri.length ? '<div class="muted">Hôm nay chưa có đơn vị nào cần ưu tiên: không có đơn vị quá tải và không có phiếu chờ chấm.</div>' :
      '<div class="tbl-wrap"><table class="ld-tbl"><thead><tr><th>TT</th><th>Phòng/Ban</th><th>Cán bộ</th><th>Số việc</th><th>Tổng giờ</th><th>Định mức giờ</th><th>Tỷ lệ</th><th>Phiếu chờ chấm</th><th>Tình trạng</th><th>Ưu tiên</th></tr></thead><tbody>' + pri.map(function (x, i) {
        return '<tr class="click" data-act="ldUnit" data-u="' + h(x.id) + '"><td class="c">' + (i + 1) + '</td><td><b>' + h(x.name) + '</b></td><td class="c">' + x.people + '</td><td class="c">' + x.n + '</td><td class="c ' + (x.st === 'qua' ? 'hot' : '') + '">' + ldN(x.sh, 1) + '</td><td class="c">' + ldN(x.quota, 1) + '</td><td class="c ' + (x.st === 'qua' ? 'hot' : '') + '">' + ldPct(x.pct) + '</td><td class="c">' + (x.wait || '–') + '</td><td class="c">' + ldChip(x.st) + '</td><td class="c">' + (x.st === 'qua' ? '<span class="ld-pill red">Ưu tiên cao</span>' : '<span class="ld-pill amber">Chấm phiếu</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return '<div class="ld">' + ldHead('', 'DASHBOARD LÃNH ĐẠO – ' + (d.admin ? 'TOÀN CƠ QUAN' : 'PHẠM VI PHỤ TRÁCH'), 'Tổng quan khối lượng theo giờ chuẩn, tình trạng quá tải theo Phòng/Ban · ' + h(d.period.name)) +
      '<div class="ld-kpis k4">' + ldCard('bank', 'Phòng/Ban', m.depts.length, '', '', 'scroll:ldBars') + ldCard('people', 'Cán bộ', d.people.length, '', '', 'staff') + ldCard('doc', 'Hồ sơ chờ duyệt', wait, wait ? 'red' : '', '', '#/pp2duyet') +
      ldCard('target', 'KPI bình quân', ldPc(kpi), '', delta == null ? '' : '<span class="ld-delta ' + (delta >= 0 ? 'up' : 'down') + '" title="So với ' + h(d.prev.name) + '">' + (delta >= 0 ? '▲ +' : '▼ ') + ldN(delta, 1) + '%</span>', '#/baocao') + '</div>' + '<div id="ldDetail"></div>' +
      '<div class="ld-grid g0">' + ldPanel('chart', 'TỔNG GIỜ VÀ TỔNG SỐ VIỆC THEO PHÒNG/BAN', orgCols, '', '<span class="ld-when">' + h(d.period.name) + '</span>') + '</div>' +
      '<div class="ld-grid g1" id="ldBars">' + ldPanel('chart', 'MỨC SỬ DỤNG GIỜ CHUẨN THEO PHÒNG/BAN', bars, 'a') +
      ldPanel('layers', 'TÌNH TRẠNG KHỐI LƯỢNG', state, 'b') + ldPanel('bulb', 'GỢI Ý ĐIỀU PHỐI', '<div class="ld-tip"' + (over[0] || low[0] ? ' data-act="ldUnit" data-u="' + h((over[0] || low[0]).id) + '" role="button" tabindex="0" title="Xem cán bộ của đơn vị này"' : '') + '><div class="ld-swap"><i class="p1">' + LD_IC.people + '</i><span>➜</span><i class="p2">' + LD_IC.people + '</i></div><p>' + tip + '</p></div>', 'c') +
      ldPanel('list', 'ĐƠN VỊ CẦN ƯU TIÊN HÔM NAY', table, 'e') + '</div>' + ldFoot() + '</div>';
  }
  function ldFoot() {
    return '<div class="ld-legend"><b>TRẠNG THÁI KHỐI LƯỢNG:</b><button type="button" data-act="ldSt" data-k="qua"><i class="ld-red"></i>Quá tải (từ 110% định mức giờ)</button><button type="button" data-act="ldSt" data-k="can"><i class="ld-green"></i>Cân bằng (50% đến dưới 110%)</button><button type="button" data-act="ldSt" data-k="it"><i class="ld-blue"></i>Ít việc (dưới 50%)</button><span class="muted small">Định mức: 8 giờ/ngày, 1.904 giờ chuẩn/năm.</span>' +
      '<button class="btn sm no-print" data-act="ldReload">Làm mới số liệu</button></div>';
  }

  /* ---- Trang 2: Khối lượng theo cán bộ ---- */
  function ldStaffHtml(d) {
    var all = ldModel(d, true), deptIds = all.depts.map(function (x) { return x.id; });
    if (LD.unit && deptIds.indexOf(LD.unit) < 0) LD.unit = '';
    var rows = (LD.unit ? all.depts.filter(function (x) { return x.id === LD.unit; })[0].rows : all.rows).slice().sort(function (a, b) { return b.sh - a.sh || b.n - a.n || a.p.user.fullName.localeCompare(b.p.user.fullName, 'vi'); });
    var tot = rows.reduce(function (s, r) { return s + r.n; }, 0), totH = rows.reduce(function (s, r) { return s + r.sh; }, 0), avg = rows.length ? tot / rows.length : 0, avgH = rows.length ? totH / rows.length : 0, quota = all.quota, L = all.load, max = Math.max.apply(null, rows.map(function (r) { return r.pct; }).concat([L.over]));
    var allRows = rows, unitQ = rows.length * quota, unitSt = ldClass(totH, unitQ, L);
    var chart = ldCols(allRows.map(function (r) { return { name: r.p.user.fullName, short: ldShort(r.p.user.fullName), sh: r.sh, n: r.n, st: r.st, quota: quota, act: 'ldWho', u: r.p.user.id }; }), { quota: quota, over: L.over, under: L.under, avgH: avgH, avgN: avg, per: 'người', scrollW: 1500, label: 'Tổng giờ và tổng số việc của từng cán bộ' }) +
      '<div class="ld-sumline">' + ldChip(unitSt) + '<span>' + (LD.unit ? h(unitName(LD.unit)) : 'Toàn phạm vi') + ': <b>' + ldN(totH, 1) + ' giờ chuẩn</b> / định mức <b>' + ldN(unitQ, 1) + ' giờ</b> (' + rows.length + ' cán bộ × ' + ldN(quota, 2) + ' giờ) = <b>' + ldPct(unitQ > 0 ? totH / unitQ : 0) + '</b> · <b>' + tot + ' việc</b> · bình quân ' + ldN(avgH, 1) + ' giờ và ' + ldN(avg, 1) + ' việc mỗi người (' + ldN(avgH / (quota / L.day || 1), 1) + ' giờ/ngày làm việc).</span></div>';
    if (LD.st) rows = rows.filter(function (r) { return r.st === LD.st; });
    var open = allRows.reduce(function (s, r) { return s + r.open; }, 0), today = allRows.reduce(function (s, r) { return s + r.today; }, 0), over = allRows.filter(function (r) { return r.st === 'qua'; }), low = allRows.filter(function (r) { return r.st === 'it'; }).reverse();
    var w = ldWeek(d.today), timeName = LD.time === 'tuan' ? 'Tuần: ' + fdate(w[0]).slice(0, 5) + ' – ' + fdate(w[1]) : LD.time === 'nay' ? 'Hôm nay: ' + fdate(d.today) : h(d.period.name);
    var table = !rows.length ? '<div class="muted">' + (LD.st ? 'Không có cán bộ nào ở mức “' + LD_ST[LD.st][0] + '” trong phạm vi này.' : 'Chưa có cán bộ nào trong phạm vi này.') + '</div>' : '<div class="ld-rank"><div class="hd"><span>TT</span><span>Cán bộ</span><span>Tổng giờ chuẩn so với định mức ' + ldN(quota, 1) + ' giờ</span><span></span></div>' + rows.map(function (r, i) {
      return '<button class="rw" data-act="ldWho" data-u="' + h(r.p.user.id) + '" title="Mở hồ sơ cán bộ"><span class="tt">' + (i + 1) + '</span><span class="nm"><b>' + h(r.p.user.fullName) + '</b><small>' + h(unitName(r.p.user.unitId)) + ' · ' + r.n + ' việc' + (r.g ? ' · điểm chuẩn ' + ldN(r.g) : '') + (r.hrs ? ' · thực tế ' + ldN(r.hrs, 1) + ' giờ' : '') + '</small></span>' +
        '<span class="br"><i class="tr"><i class="' + LD_ST[r.st][1] + '" style="width:' + Math.min(r.pct / max * 100, 100) + '%"></i></i><b class="hp">' + ldN(r.sh, 1) + ' giờ<small>' + ldPct(r.pct) + '</small></b></span><span class="st">' + ldChip(r.st) + '</span></button>';
    }).join('') + '</div>';
    // Đề xuất: chuyển một việc chưa chấm của người nhiều giờ nhất sang người ít giờ nhất cùng phạm vi
    var from = over[0], to = low[0] || allRows.filter(function (r) { return r.st !== 'qua'; }).slice(-1)[0], sug = ''; // không có người ít việc thì chọn người đang ít giờ nhất trong phạm vi
    if (from && to) {
      var cand = from.tasks.filter(function (t) { return !t.lk; }).sort(function (a, b) { return (b.dl || '9').localeCompare(a.dl || '9'); })[0];
      sug = cand ? '<div class="ld-sug"><p>' + ldIc('doc') + '<span>Giao mới: <b>' + h(cand.name || cand.type) + '</b></span></p><div class="ft"><span class="ld-chip ld-red">Từ: ' + h(from.p.user.fullName) + '</span><i>➜</i><span class="ld-chip ld-green">Đến: ' + h(to.p.user.fullName) + '</span></div>' +
        (S.canAssign ? '<button class="ld-go no-print" data-act="ldAssign" data-u="' + h(to.p.user.id) + '" data-n="' + h(cand.name) + '">GIAO VIỆC NGAY</button>' : '') +
        '<small class="muted">Gợi ý để tham khảo: việc chưa chấm của người nhiều giờ nhất, người nhận đang ít giờ nhất. Bấm nút để mở trang Giao việc đã chọn sẵn người nhận.</small></div>' : '';
    }
    if (!sug) sug = '<div class="muted">' + (!over.length ? 'Chưa có cán bộ quá tải (từ 110% định mức giờ) nên chưa cần điều chuyển công việc.' : 'Chưa tìm được người đang ít việc để nhận bớt.') + '</div>';
    var need = !over.length ? '<div class="muted">Không có cán bộ nào vượt ngưỡng quá tải.</div>' : over.slice(0, 6).map(function (r, i) {
      return '<button class="ld-need" data-act="ldWho" data-u="' + h(r.p.user.id) + '"><i>' + (i + 1) + '</i><b>' + h(r.p.user.fullName) + '</b>' + ldChip('qua', ' (' + ldN(r.sh, 0) + ' giờ · ' + ldPct(r.pct) + ')') + '</button>';
    }).join('');
    var filter = '<label><span>' + ldIc('people') + 'Chọn phòng/ban</span><select data-ld="unit"><option value="">Tất cả phòng/ban</option>' + all.depts.map(function (x) { return '<option value="' + h(x.id) + '"' + (x.id === LD.unit ? ' selected' : '') + '>' + h(x.name) + '</option>'; }).join('') + '</select></label>' +
      '<label><span>' + ldIc('cal') + 'Chọn thời gian</span><select data-ld="time">' + [['ky', 'Cả kỳ đang chọn'], ['tuan', 'Tuần hiện tại'], ['nay', 'Hôm nay']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === LD.time ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label><span>' + ldIc('layers') + 'Tình trạng</span><select data-ld="st">' + [['', 'Tất cả'], ['qua', 'Quá tải'], ['can', 'Cân bằng'], ['it', 'Ít việc']].map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === LD.st ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<button class="ld-view no-print" data-act="ldReload">' + ldIc('search') + 'XEM DỮ LIỆU</button><p class="muted small">Tuần, hôm nay: tính theo ngày thực hiện, hạn hoàn thành hoặc ngày hoàn thành của công việc; định mức khi đó là 40 giờ/tuần, 8 giờ/ngày.</p>';
    return '<div class="ld">' + ldHead('2', 'DASHBOARD LÃNH ĐẠO – KHỐI LƯỢNG THEO CÁN BỘ', 'Khối lượng theo giờ chuẩn của từng cán bộ • Nhận diện quá tải – ít việc theo định mức 8 giờ/ngày • Đề xuất phân bổ hợp lý') +
      '<div class="ld-kpis k3">' + ldCard('doc', 'CÔNG VIỆC CHỜ CHẤM', open, '', '<span class="ld-tag">Công việc</span>', '#/pp2duyet') + ldCard('cal', 'CÔNG VIỆC HÔM NAY', today, '', '<span class="ld-tag">Công việc</span>', 'time:nay') + ldCard('bell', 'CẢNH BÁO QUÁ TẢI', over.length, 'red', '<span class="ld-tag">Cán bộ</span>', 'st:qua') + '</div>' +
      '<div class="ld-grid g0">' + ldPanel('chart', 'TỔNG GIỜ VÀ TỔNG SỐ VIỆC CỦA TỪNG CÁN BỘ' + (LD.unit ? ' – ' + h(unitName(LD.unit)).toUpperCase() : ''), chart, '', '<span class="ld-when">' + timeName + '</span>') + '</div>' +
      '<div class="ld-grid g2">' + ldPanel('layers', 'BỘ LỌC DỮ LIỆU', filter, 'f flt') + ldPanel('chart', 'KHỐI LƯỢNG THEO CÁN BỘ (GIỜ CHUẨN)', table, 'm', '<span class="ld-when">' + timeName + '</span>') +
      '<div class="r">' + ldPanel('target', 'ĐỀ XUẤT GIAO VIỆC', sug) + ldPanel('people', 'CÁN BỘ CẦN HỖ TRỢ', need) + '</div></div>' + ldFoot() + '</div>';
  }

  /* ---- Trang 3: Hồ sơ cán bộ ---- */
  function ldLine(tr) {
    var pts = tr.map(function (x) { var k = ldKpi(x.p2); return k == null ? null : k * 100; }), vals = pts.filter(function (v) { return v != null; });
    if (!vals.length) return '<div class="muted">Chưa có kỳ nào có công việc được chấm.</div>';
    var lo = Math.floor((Math.min.apply(null, vals) - 5) / 5) * 5, hi = Math.ceil((Math.max.apply(null, vals) + 3) / 5) * 5, W = 380, H = 200, L = 40, R = 22, T = 28, B = 32;
    if (hi - lo < 10) hi = lo + 10;
    var x = function (i) { return L + (tr.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (tr.length - 1)); }, y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); }, grid = '', path = '', dots = '', first = null, last = null;
    for (var g = lo; g <= hi; g += (hi - lo) / 4) grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + ldN(g, 0) + '</text>';
    pts.forEach(function (v, i) {
      dots += '<text class="xl" x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle">' + h(tr[i].name.replace(/^Tháng\s*/i, 'T').replace(/\/\d{4}$/, '')) + '</text>';
      if (v == null) return;
      path += (path ? ' L' : 'M') + x(i) + ' ' + y(v); if (first == null) first = i; last = i;
      dots += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="5"/><text class="vl' + (i === pts.length - 1 ? ' cur' : '') + '" x="' + x(i) + '" y="' + (y(v) - 11) + '" text-anchor="middle">' + ldN(v, 1) + '</text>';
    });
    return '<svg class="ld-line-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="KPI theo các kỳ"><g class="gr">' + grid + '</g>' + (first !== last ? '<path class="ar" d="' + path + ' L' + x(last) + ' ' + y(lo) + ' L' + x(first) + ' ' + y(lo) + ' Z"/>' : '') + '<path class="ln" d="' + path + '"/>' + dots + '</svg>';
  }
  var LD_COL = ['#2b7de9', '#22a652', '#f5a524', '#e5383b', '#7c3aed', '#06b6d4', '#94a3b8'];
  function ldDonut(tasks) {
    var by = {}, keys = [];
    tasks.forEach(function (t) { var k = t.type || 'Khác'; if (!(k in by)) { by[k] = 0; keys.push(k); } by[k]++; });
    if (!tasks.length) return '<div class="muted">Kỳ này chưa có công việc nào.</div>';
    keys.sort(function (a, b) { return by[b] - by[a]; });
    if (keys.length > 6) { var rest = keys.slice(5).reduce(function (s, k) { return s + by[k]; }, 0); keys = keys.slice(0, 5); by['Loại khác'] = rest; keys.push('Loại khác'); }
    var C = 2 * Math.PI * 42, off = 0, arcs = '';
    keys.forEach(function (k, i) { var len = by[k] / tasks.length * C; arcs += '<circle cx="60" cy="60" r="42" fill="none" stroke="' + LD_COL[i % LD_COL.length] + '" stroke-width="22" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '"/>'; off += len; });
    return '<div class="ld-donut"><svg viewBox="0 0 120 120" role="img" aria-label="Loại công việc"><g transform="rotate(-90 60 60)">' + arcs + '</g><text class="n" x="60" y="60" text-anchor="middle">' + tasks.length + '</text><text class="t" x="60" y="74" text-anchor="middle">công việc</text></svg>' +
      '<ul>' + keys.map(function (k, i) { return '<li><i style="background:' + LD_COL[i % LD_COL.length] + '"></i>' + h(k) + ' (' + Math.round(by[k] / tasks.length * 100) + '%)</li>'; }).join('') + '</ul></div>';
  }
  function ldProfileHtml(d, pf) {
    var staff = d.people.filter(function (p) { return p.user.selfEval; }).sort(function (a, b) { return a.user.fullName.localeCompare(b.user.fullName, 'vi'); });
    var pick = '<label class="ld-pick no-print"><span>Cán bộ:</span><select data-ld="who"><option value="">– chọn cán bộ –</option>' + staff.map(function (p) { return '<option value="' + h(p.user.id) + '"' + (pf && p.user.id === pf.owner.id ? ' selected' : '') + '>' + h(p.user.fullName) + ' · ' + h(unitName(p.user.unitId)) + '</option>'; }).join('') + '</select></label>';
    var head = ldHead('3', 'HỒ SƠ CÁN BỘ – THEO DÕI VÀ ĐÁNH GIÁ', 'Theo dõi kết quả công việc, chất lượng thực hiện và đánh giá toàn diện cán bộ');
    var crumb = function (name) { return '<div class="ld-crumb"><span class="hm">⌂</span><a href="#/ldtong">Dashboard lãnh đạo</a><i>›</i><a href="#/ldcanbo">Hồ sơ cán bộ</a>' + (name ? '<i>›</i><b>' + h(name) + '</b>' : '') + '<span class="sp"></span>' + pick + '<span class="ky">Kỳ theo dõi: <b>' + h(d.period.name) + '</b></span></div>'; };
    if (!pf) return '<div class="ld">' + head + crumb('') + '<div class="card">Chọn một cán bộ ở ô <b>Cán bộ</b> phía trên, hoặc bấm tên cán bộ ở trang <a href="#/ldcanbo">Khối lượng theo cán bộ</a>.</div></div>';
    var o = pf.owner, cur = pf.trend[pf.trend.length - 1] || { p2: {} }, p2 = cur.p2, G = p2.G || 0, has2 = G > 0, a = has2 ? p2.GH / G : null, b = has2 ? p2.GHQ / G : null, c = has2 ? p2.GHT / G : null, kpi = ldKpi(p2), pre = pf.trend.length > 1 ? ldKpi(pf.trend[pf.trend.length - 2].p2) : null;
    var lab = function (v) { return v == null ? 'Chưa chấm' : v >= 1 ? 'Tốt' : v >= 0.9 ? 'Đạt' : 'Cần cố gắng'; }, f2 = function (v) { return v == null ? '–' : Number(v).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var idx = [['G', 'g', has2 ? f2(G) : '–', 'Điểm chuẩn'], ['P', 'p', has2 ? f2(p2.P) : '–', 'Thực đạt'], ['a', 'a', f2(a), lab(a)], ['b', 'b', f2(b), lab(b)], ['c', 'c', f2(c), lab(c)], ['KPI', 'k', ldPc(kpi), kpi == null ? 'Chưa chấm' : kpi >= 1 ? 'Hoàn thành tốt' : kpi >= 0.9 ? 'Hoàn thành' : 'Cần cố gắng']]
      .map(function (x) { return '<button type="button" class="ld-idx i-' + x[1] + '" data-act="ldGo" data-go="#/pp2phieu/' + encodeURIComponent(o.id) + '" title="Mở phiếu đánh giá"><i>' + x[0] + '</i><b>' + x[2] + '</b><span>' + x[3] + '</span></button>'; }).join('');
    var T = pf.tasks, late = T.filter(function (t) { return t.dl && ((t.dn && t.dn > t.dl) || (!t.dn && !t.lk && t.dl < pf.today)); }).length, noEv = T.filter(function (t) { return !t.ev; }).length, fbs = Math.max(pf.fbs, T.filter(function (t) { return t.fb; }).length);
    var withDl = T.filter(function (t) { return t.dl; }).length, scored = T.filter(function (t) { return t.lk; }), qAvg = scored.filter(function (t) { return t.Q != null; }), qv = qAvg.length ? qAvg.reduce(function (s, t) { return s + Number(t.Q); }, 0) / qAvg.length : null;
    var errs = [['Chậm tiến độ (quá hạn hoàn thành)', late, 'việc'], ['Thiếu minh chứng', noEv, 'việc'], ['Bị yêu cầu sửa, đánh giá lại', pf.redo, 'lần'], ['Phản hồi không tán thành kết quả', fbs, 'lần']].map(function (x) {
      return '<button type="button" class="ld-err' + (x[1] ? '' : ' ok') + '" data-act="ldGo" data-go="#/pp2phieu/' + encodeURIComponent(o.id) + '" title="Mở phiếu để xem chi tiết"><span>' + x[0] + '</span><b>' + (x[1] ? x[1] + ' ' + x[2] : 'Không') + '</b></button>';
    }).join('');
    var stOf = function (t) { return t.lk ? ['Đã chấm', 'ld-green', '✓'] : pf.status === 'yeu_cau_sua' ? ['Cần bổ sung', 'ld-red', '!'] : pf.status === 'cho_duyet' || pf.status === 'da_chot' ? ['Chờ duyệt', 'ld-amber', '◷'] : ['Đang soạn', 'ld-gray', '…']; };
    var recent = T.slice().sort(function (x, y) { return (y.date || y.wd || y.dn || y.dl || '').localeCompare(x.date || x.wd || x.dn || x.dl || ''); }).slice(0, 8);
    var tbl = !T.length ? '<div class="muted">Kỳ này cán bộ chưa kê khai công việc nào.</div>' : '<div class="tbl-wrap"><table class="ld-tbl"><thead><tr><th>TT</th><th>Nội dung công việc</th><th>Ngày</th><th>Trạng thái</th></tr></thead><tbody>' + recent.map(function (t, i) {
      var s = stOf(t);
      return '<tr class="click" data-act="ldGo" data-go="#/pp2phieu/' + encodeURIComponent(o.id) + '" title="Mở phiếu đánh giá"><td class="c">' + (i + 1) + '</td><td>' + h(t.name || t.type) + (t.by ? '<div class="muted small">Giao bởi ' + h(t.by) + '</div>' : '') + '</td><td class="c">' + (fdate(t.wd || t.dn || t.dl || t.date) || '–') + '</td><td class="c"><span class="ld-chip ' + s[1] + '"><em>' + s[2] + '</em> ' + s[0] + '</span></td></tr>';
    }).join('') + '</tbody></table></div>' + (T.length > recent.length ? '<p class="muted small" style="margin:8px 0 0">Hiện ' + recent.length + '/' + T.length + ' việc gần nhất. </p>' : '') + '<p style="margin:10px 0 0" class="no-print"><a href="#/pp2phieu/' + encodeURIComponent(o.id) + '">Mở phiếu đánh giá của ' + h(o.fullName) + ' ›</a></p>';
    var good = [], need = [];
    if (withDl && !late) good.push('Hoàn thành đúng hạn ' + withDl + '/' + withDl + ' việc có hạn');
    if (qv != null && qv >= 1) good.push('Chất lượng sản phẩm đạt yêu cầu trở lên');
    if (T.length && !noEv) good.push('Minh chứng đầy đủ cho mọi công việc');
    if (kpi != null && kpi >= 1) good.push('KPI đạt từ 100% trở lên');
    if (pre != null && kpi != null && kpi > pre) good.push('Kết quả tăng so với kỳ trước');
    if (late) need.push('Cập nhật tiến độ, hoàn thành đúng hạn (' + late + ' việc chậm)');
    if (noEv) need.push('Bổ sung minh chứng cho ' + noEv + ' việc');
    if (pf.redo) need.push('Rà soát kỹ phiếu trước khi nộp (' + pf.redo + ' lần phải sửa)');
    if (qv != null && qv < 1) need.push('Nâng chất lượng sản phẩm (hệ số chất lượng bình quân ' + f2(qv) + ')');
    if (pf.status === 'chua_lap' || pf.status === 'nhap') need.push('Kê khai và nộp phiếu của kỳ');
    var li = function (a2, empty) { return a2.length ? '<ul>' + a2.map(function (x) { return '<li>' + h(x) + '</li>'; }).join('') + '</ul>' : '<ul><li class="muted">' + empty + '</li></ul>'; };
    var quick = !T.length ? 'Kỳ ' + h(pf.period.name) + ' cán bộ chưa kê khai công việc nên chưa có số liệu để nhận định.' :
      '<b>Kết quả ' + h(pf.period.name) + ': ' + (kpi == null ? 'chưa có việc nào được chấm' : 'KPI ' + ldPc(kpi) + (pre != null ? ' (' + (kpi >= pre ? 'tăng ' : 'giảm ') + ldN(Math.abs(kpi - pre) * 100, 1) + ' điểm % so với kỳ trước)' : '')) + '.</b> ' +
      'Đã chấm ' + scored.length + '/' + T.length + ' việc' + (has2 ? ', điểm chuẩn ' + f2(G) + ', thực đạt ' + f2(p2.P) : '') + '. ' +
      (need.length ? 'Cần lưu ý: ' + h(need[0].charAt(0).toLowerCase() + need[0].slice(1)) + (need[1] ? '; ' + h(need[1].charAt(0).toLowerCase() + need[1].slice(1)) : '') + '.' : 'Chưa ghi nhận lỗi nào về tiến độ, minh chứng trong kỳ.') + (pf.result ? ' Xếp loại kỳ: <b>' + h(pf.result) + '</b>.' : '');
    var PL = ldLoad(pf), hasH = pf.trend.some(function (x) { return x.sh != null; }), curH = cur.sh || 0, curQ = cur.quota || PL.quota, curSt = ldClass(curH, curQ, PL);
    var mcols = !hasH ? '<div class="muted">Máy chủ chưa trả số giờ theo tháng. Bấm “Làm mới số liệu” ở trang Khối lượng theo cán bộ rồi mở lại hồ sơ.</div>' :
      ldCols(pf.trend.map(function (x, i) { var q = x.quota || PL.quota; return { name: x.name, short: x.name.replace(/^Tháng\s*/i, 'T'), sh: x.sh || 0, n: x.n || 0, st: ldClass(x.sh || 0, q, PL), quota: q, cur: i === pf.trend.length - 1 }; }), { quota: curQ, over: PL.over, under: PL.under, minW: 520, label: 'Tổng giờ và tổng số việc theo tháng của cán bộ' }) +
      '<div class="ld-sumline">' + ldChip(curSt) + '<span>' + h(pf.period.name) + ': <b>' + ldN(curH, 1) + ' giờ chuẩn</b> / định mức <b>' + ldN(curQ, 1) + ' giờ</b> = <b>' + ldPct(curQ > 0 ? curH / curQ : 0) + '</b> · <b>' + (cur.n || 0) + ' việc</b> · chia đều ' + ldN(curH / (curQ / PL.day || 1), 1) + ' giờ/ngày làm việc (chuẩn ' + PL.day + ' giờ/ngày).</span></div>';
    var ini = o.fullName.trim().split(/\s+/).slice(-2).map(function (w2) { return w2.charAt(0); }).join('').toUpperCase();
    return '<div class="ld">' + head + crumb(o.fullName) +
      '<div class="ld-grid g3a">' + ldPanel('people', 'THÔNG TIN CÁN BỘ', '<div class="ld-who"><div class="av">' + h(ini) + '</div><div><h3>' + h(o.fullName) + '</h3><p>' + ldIc('bank') + h(unitName(o.unitId)) + '</p><p>' + ldIc('people') + h(o.title || LEVEL[o.level]) + '</p><p class="muted small">Người phụ trách đánh giá: ' + h(pf.managerName || 'chưa khai') + ' · ' + badge(pf.status) + '</p></div></div>') +
      ldPanel('target', 'CHỈ SỐ ĐÁNH GIÁ (' + h(pf.period.name.toUpperCase()) + ')', '<div class="ld-idxs">' + idx + '</div>', '', '<span class="ld-when">KPI: <b>' + ldPc(kpi) + '</b></span>') + '</div>' +
      '<div class="ld-grid g0">' + ldPanel('chart', 'TỔNG GIỜ VÀ TỔNG SỐ VIỆC TRONG THÁNG', mcols, '', '<span class="ld-when">' + ldChip(curSt) + '</span>') + '</div>' +
      '<div class="ld-grid g3">' + ldPanel('chart', 'KẾT QUẢ THEO THỜI GIAN', ldLine(pf.trend) + '<p class="muted small" style="margin:4px 0 0">KPI (%) của các kỳ gần nhất, tính trên các việc đã được chấm.</p>') + ldPanel('pie', 'LOẠI CÔNG VIỆC', ldDonut(T)) + ldPanel('warn', 'LỖI THƯỜNG GẶP', errs) +
      ldPanel('doc', 'HỒ SƠ / CÔNG VIỆC GẦN ĐÂY', tbl) + ldPanel('cup', 'ĐIỂM MẠNH & CẦN HỖ TRỢ', '<div class="ld-sw good"><b>★ Điểm mạnh</b>' + li(good, 'Chưa đủ số liệu để ghi nhận') + '</div><div class="ld-sw need"><b>✚ Cần hỗ trợ</b>' + li(need, 'Chưa ghi nhận điểm nào cần hỗ trợ') + '</div>') +
      ldPanel('target', 'NHẬN ĐỊNH NHANH', '<div class="ld-quick">' + ldIc('chart') + '<p>' + quick + '</p></div>') + '</div></div>';
  }
  async function ldProfile(id) {
    if (!id) return null;
    var key = S.periodId + '|' + id;
    if (LD.prof && LD.profKey === key) return LD.prof;
    LD.prof = await api('leaderProfile', { periodId: S.periodId, userId: id }); LD.profKey = key;
    return LD.prof;
  }
  ACT.ldUnit = function (el) { LD.unit = el.dataset.u; LD.st = ''; location.hash = '#/ldcanbo'; };
  ACT.ldWho = function (el) { location.hash = '#/ldhoso/' + encodeURIComponent(el.dataset.u); };
  /** Thẻ, ô trông như nút: bấm là tới đúng nơi xem chi tiết. */
  ACT.ldGo = function (el) {
    var go = el.dataset.go || '';
    if (go.charAt(0) === '#') { location.hash = go; return; }
    if (go === 'staff') { LD.unit = ''; LD.st = ''; location.hash = '#/ldcanbo'; return; }
    if (go.indexOf('scroll:') === 0) { var box = document.getElementById(go.slice(7)); if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (go.indexOf('time:') === 0) { LD.time = LD.time === go.slice(5) ? 'ky' : go.slice(5); render(); return; }
    if (go.indexOf('st:') === 0) { LD.st = LD.st === go.slice(3) ? '' : go.slice(3); render(); }
  };
  ACT.ldSt = function (el) { LD.st = LD.st === el.dataset.k ? '' : el.dataset.k; if (location.hash.indexOf('#/ldcanbo') === 0) render(); else { LD.unit = ''; location.hash = '#/ldcanbo'; } };
  /** Trang 1: bấm một dòng tình trạng thì liệt kê ngay các đơn vị ở mức đó. */
  ACT.ldState = function (el) {
    var box = document.getElementById('ldDetail'), k = el.dataset.k;
    if (!box || !LD.d) return;
    if (box.dataset.k === k) { box.innerHTML = ''; box.dataset.k = ''; return; }
    var list = ldModel(LD.d, false).depts.filter(function (x) { return x.st === k; });
    box.dataset.k = k;
    box.innerHTML = '<div class="ld-detail ' + LD_ST[k][1] + '"><b>' + LD_ST[k][0] + ' (' + list.length + ' đơn vị):</b> ' + (list.length ? list.map(function (x) {
      return '<button type="button" class="ld-chip ' + LD_ST[k][1] + '" data-act="ldUnit" data-u="' + h(x.id) + '">' + h(x.name) + ' · ' + ldN(x.sh, 0) + '/' + ldN(x.quota, 0) + ' giờ (' + ldPct(x.pct) + ') · ' + x.n + ' việc · ' + x.people + ' người</button>';
    }).join(' ') : 'không có đơn vị nào.') + '</div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  ACT.ldReload = function () { LD.d = null; LD.prof = null; try { sessionStorage.removeItem('kpi_c:ld:' + S.periodId); } catch (e) { /* bỏ qua */ } toast('Đang tải lại số liệu mới nhất…'); render(); };
  ACT.ldAssign = function (el) {
    GV.pick = {}; GV.pick[el.dataset.u] = true;
    var name = el.dataset.n || '', n = 0;
    location.hash = '#/giaoviec/moi';
    var id = el.dataset.u;
    var iv = setInterval(function () {
      var box = document.getElementById('gvName'), gone = location.hash.indexOf('#/giaoviec') !== 0;
      if (box) { if (!box.value) box.value = name; clearInterval(iv); if (![].some.call(document.querySelectorAll('[data-gvp]'), function (c) { return c.dataset.gvp === id; })) toast('Cán bộ được đề xuất không nằm trong phạm vi giao việc của anh/chị. Hãy chọn người nhận khác hoặc nhờ người phụ trách giao.', true); }
      else if (gone || ++n > 120) clearInterval(iv);
      else if (n > 6 && document.querySelector('#view .card') && !document.querySelector('#view .loading')) { clearInterval(iv); if (!document.getElementById('gvPeople')) toast('Anh/chị chưa có ai trong phạm vi giao việc nên không giao trực tiếp được từ đây.', true); }
    }, 150);
  };
  document.addEventListener('change', function (ev) {
    var el = ev.target, k = el && el.dataset ? el.dataset.ld : '';
    if (!k) return;
    if (k === 'who') { location.hash = '#/ldhoso/' + encodeURIComponent(el.value); return; }
    LD[k] = el.value; render();
  });

  /* ======================= KHUNG CỦA BẢN CÁ NHÂN ======================= */
  var MUC = [['ldtong', 'Tổng quan'], ['ldcanbo', 'Khối lượng theo cán bộ'], ['ldhoso', 'Hồ sơ cán bộ'], ['kpild', 'KPI lãnh đạo (15 công cụ)'], ['chieutivi', 'Chiếu tivi'], ['quantri', 'Quản trị']];
  var luot = 0;
  var lamMoiGoc = ACT.ldReload;
  ACT.ldReload = function () { API.lamMoi(); lamMoiGoc(); };   // «Làm mới số liệu»: đọc lại bảng tính
  function chuaDangNhap(loi) {
    document.getElementById('cn-nav').innerHTML = '';
    view.innerHTML = '<div class="card" style="max-width:620px;margin:60px auto"><h2>Dashboard lãnh đạo – cá nhân</h2><p style="margin:10px 0 14px">' + h(loi) + '</p><a class="btn" href="index.html">Mở trang quản trị để đăng nhập</a></div>';
  }
  async function veTrang() {
    var my = ++luot, p = location.hash.replace(/^#\/?/, '').split('/'), route = p[0] || 'ldcanbo', arg = p[1] ? decodeURIComponent(p[1]) : '';
    if (!MUC.some(function (m) { return m[0] === route; })) route = 'ldcanbo';
    document.getElementById('cn-nav').innerHTML = MUC.map(function (m) { return '<a href="#/' + m[0] + '" class="' + (m[0] === route ? 'on' : '') + '">' + h(m[1]) + '</a>'; }).join('');
    document.getElementById('cn-ky').style.visibility = route === 'kpild' || route === 'quantri' ? 'hidden' : 'visible';
    if (route === 'quantri') return veQuanTri(my, arg);
    if (route === 'chieutivi') { location.href = 'tivi-kpi.html#k=ca-nhan'; return; }
    if (route === 'kpild') { view.innerHTML = '<iframe src="kpi-lanh-dao.html?khung=1" title="KPI lãnh đạo – 15 công cụ" style="display:block;width:100%;height:calc(100vh - 70px);min-height:560px;border:0;border-radius:14px;background:#f4f7fc"></iframe>'; return; }
    if (!view.querySelector('.ld')) view.innerHTML = '<div class="loading">Đang tải số liệu…</div>';
    try {
      var html;
      if (route === 'ldtong') html = ldOrgHtml(await ldData());
      else if (route === 'ldcanbo') html = ldStaffHtml(await ldData());
      else { var ba = await Promise.all([ldData(), ldProfile(arg || S.user.id)]); html = ldProfileHtml(ba[0], ba[1]); }
      if (my === luot) view.innerHTML = html;
    } catch (e) { if (my === luot) view.innerHTML = '<div class="card">Chưa lấy được số liệu: ' + h(e.message || e) + '</div>'; }
  }
  /* ======================= QUẢN TRỊ (bản cá nhân, độc lập với phần mềm KPI cơ quan) =======================
   * Thẻ «Bảng dữ liệu»: tình trạng các bảng, chép bảng còn thiếu từ CSDL KPI, thêm cột còn thiếu cho KPIPHONG.
   * Các thẻ còn lại: xem – tìm – thêm – sửa – xoá từng dòng của một bảng nền trong bảng tính cá nhân, xuất CSV. */
  var QT_THE = [['bang', 'Bảng dữ liệu'], ['DonVi', 'Đơn vị'], ['NguoiDung', 'Người dùng'], ['KyDanhGia', 'Kỳ đánh giá'], ['DanhMucSanPham', 'Danh mục sản phẩm'],
    ['khocongviecmau', 'Kho công việc mẫu'], ['CauHinh', 'Cấu hình'], ['mo_hinh', 'Giải thích 15 công cụ'], ['XepLoai', 'Xếp loại'], ['TongHopPhieu', 'Tổng hợp phiếu'],
    ['DanhGia', 'Kết quả chấm'], ['MinhChung', 'Minh chứng'], ['LichSu', 'Lịch sử']];
  var QT = { d: null, kq: null, ban: false, bang: {}, tim: '', sua: null };
  function qtThanh(the) {
    return '<div class="cn-the">' + QT_THE.map(function (t) { return '<a href="#/quantri/' + t[0] + '" class="' + (t[0] === the ? 'on' : '') + '">' + h(t[1]) + '</a>'; }).join('') + '</div>';
  }
  async function veQuanTri(my, the) {
    the = QT_THE.some(function (t) { return t[0] === the; }) ? the : 'bang';
    if (the !== 'bang') return veBangQt(my, the);
    if (!QT.d) view.innerHTML = qtThanh(the) + '<div class="loading">Đang kiểm tra các bảng dữ liệu…</div>';
    try { QT.d = await API.quanTri('kpi_bang'); } catch (e) { if (my === luot) view.innerHTML = qtThanh(the) + '<div class="card"><h2>Quản trị</h2><p>' + h(e.message || e) + '</p></div>'; return; }
    if (my !== luot) return;
    var d = QT.d, thieu = d.bang.filter(function (b) { return !b.co; }).length, kq = {};
    (QT.kq || []).forEach(function (x) { kq[x.ten] = x.kq; });
    var dong = function (b, goc) { return '<tr><td><b>' + (goc ? h(b.ten) : '<a href="#/quantri/' + h(b.ten) + '">' + h(b.ten) + '</a>') + '</b></td><td>' + h(b.mo_ta || (goc ? 'Dữ liệu gốc của bản cá nhân' : '')) + '</td><td>' + (b.co ? '<span class="badge b-green">Đã có</span>' : '<span class="badge b-amber">Còn thiếu</span>') + '</td><td style="text-align:right">' + (b.co ? b.dong : '–') + '</td><td>' + h(kq[b.ten] || '') + '</td></tr>'; };
    var cot = d.cot_thieu || [];
    view.innerHTML = qtThanh(the) + '<div class="card"><h2>Quản trị – các bảng dữ liệu của bản cá nhân</h2>' +
      '<p class="muted" style="margin:6px 0 12px">Hệ thống này <b>độc lập</b> với phần mềm KPI cơ quan: mọi bảng nằm trong bảng tính cá nhân, sửa ở đây không ảnh hưởng bên kia. Số liệu công việc lấy từ trang <b>KPIPHONG</b> (không dùng PhieuDanhGia). ' +
      'Khi chép từ CSDL KPI: <b>chỉ chép dữ liệu của riêng Sếp</b>, không chép mật khẩu, khoá bí mật và nhật ký của cả cơ quan.</p>' +
      '<p style="margin:0 0 12px"><button class="btn" data-act="qtChep"' + (QT.ban ? ' disabled' : '') + '>' + (QT.ban ? 'Đang làm…' : 'Chép các bảng còn thiếu từ CSDL KPI' + (thieu ? ' (' + thieu + ' bảng)' : '')) + '</button> ' +
      '<button class="btn sm" data-act="qtChepLai"' + (QT.ban ? ' disabled' : '') + '>Chép lại tất cả (ghi đè bản đang có)</button> ' +
      '<a class="btn sm" href="' + h(d.url) + '" target="_blank" rel="noopener">Mở bảng tính ↗</a> <button class="btn sm" data-act="qtXem">Kiểm tra lại</button></p>' +
      '<p style="margin:0 0 12px">' + (cot.length ? '<span class="badge b-amber">KPIPHONG còn thiếu cột</span> ' + h(cot.join(', ')) + ' – các công cụ về hạn và tiến độ cần hai cột này. <button class="btn sm" data-act="qtThemCot"' + (QT.ban ? ' disabled' : '') + '>Thêm cột còn thiếu vào KPIPHONG</button>'
        : '<span class="badge b-green">KPIPHONG đủ cột</span> đã có «Hạn hoàn thành» và «Ngày hoàn thành»; nhập ngày dạng dd/mm/yyyy, để trống cũng được.') + '</p>' +
      '<table class="tbl" style="width:100%"><thead><tr><th>Bảng</th><th>Nội dung</th><th>Tình trạng</th><th style="text-align:right">Số dòng</th><th>Lần chép vừa rồi</th></tr></thead><tbody>' +
      d.khac.map(function (b) { return dong(b, true); }).join('') + d.bang.map(function (b) { return dong(b); }).join('') + '</tbody></table></div>';
  }
  async function qtLam(lenh, them, xong) {
    QT.ban = true; veTrang();
    try { var r = await API.quanTri(lenh, them); if (r.ket_qua) QT.kq = r.ket_qua; toast(xong(r)); LD.d = null; LD.prof = null; QT.bang = {}; }
    catch (e) { toast(e.message || String(e), true); }
    QT.ban = false; QT.d = null; veTrang();
  }
  ACT.qtChep = function () { qtLam('kpi_sao_chep', { ghi_de: false }, function () { return 'Đã chép xong'; }); };
  ACT.qtChepLai = function () {
    if (confirm('Chép lại TẤT CẢ các bảng nền từ CSDL KPI và GHI ĐÈ bản đang có? Những dòng Sếp đã sửa ở các thẻ Quản trị sẽ mất. (KPIPHONG, DM_SAN_PHAM, KE_KHAI không bị đụng tới.)')) qtLam('kpi_sao_chep', { ghi_de: true }, function () { return 'Đã chép lại'; });
  };
  ACT.qtThemCot = function () { qtLam('kpi_them_cot', {}, function (r) { return r.them && r.them.length ? 'Đã thêm cột: ' + r.them.join(', ') : 'KPIPHONG đã đủ cột'; }); };
  ACT.qtXem = function () { QT.d = null; QT.bang = {}; API.lamMoi(); veTrang(); };

  /* ---- một bảng: danh sách, tìm, thêm, sửa, xoá ---- */
  async function veBangQt(my, ten) {
    var tenThe = QT_THE.filter(function (t) { return t[0] === ten; })[0][1];
    if (!QT.bang[ten]) {
      view.innerHTML = qtThanh(ten) + '<div class="loading">Đang đọc bảng ' + h(ten) + '…</div>';
      try { QT.bang[ten] = await API.quanTri('kpi_bang_doc', { bang: ten }); } catch (e) { if (my === luot) view.innerHTML = qtThanh(ten) + '<div class="card"><h2>' + h(tenThe) + '</h2><p>' + h(e.message || e) + '</p><p><a class="btn sm" href="#/quantri/bang">Về thẻ Bảng dữ liệu</a></p></div>'; return; }
    }
    if (my !== luot) return;
    var B = QT.bang[ten], q = QT.tim.trim().toLowerCase(), cotHien = B.dau.map(function (x, j) { return j; }).filter(function (j) { return !B.kin[j] && String(B.dau[j]).trim(); });
    var ds = B.dong.map(function (r, i) { return { r: r, so: i + 2 }; }).filter(function (x) { return !q || x.r.join(' ').toLowerCase().indexOf(q) >= 0; });
    var o = function (v) { v = String(v == null ? '' : v); return '<td title="' + h(v.length > 60 ? v.slice(0, 600) : '') + '">' + h(v.length > 60 ? v.slice(0, 58) + '…' : v) + '</td>'; };
    view.innerHTML = qtThanh(ten) + '<div class="card"><h2>' + h(tenThe) + ' <span class="muted small" style="font-weight:400">· trang tính ' + h(ten) + ' · ' + B.dong.length + ' dòng' + (q ? ' · đang lọc còn ' + ds.length : '') + '</span></h2>' +
      '<p style="margin:10px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="qtTim" placeholder="Tìm trong bảng…" value="' + h(QT.tim) + '" style="width:260px;padding:7px 10px;border:1px solid #c9d6ee;border-radius:9px">' +
      '<button class="btn" data-act="qtThem" data-b="' + h(ten) + '">+ Thêm dòng</button><button class="btn sm" data-act="qtCsv" data-b="' + h(ten) + '">Xuất CSV</button><button class="btn sm" data-act="qtTai" data-b="' + h(ten) + '">Tải lại bảng</button></p>' +
      (ds.length ? '<div style="overflow:auto;max-height:68vh"><table class="tbl cn-bang"><thead><tr><th></th>' + cotHien.map(function (j) { return '<th>' + h(B.dau[j]) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        ds.slice(0, 400).map(function (x) { return '<tr><td style="white-space:nowrap"><button class="btn sm" data-act="qtSua" data-b="' + h(ten) + '" data-r="' + x.so + '">Sửa</button> <button class="btn sm" data-act="qtXoa" data-b="' + h(ten) + '" data-r="' + x.so + '" style="color:#b42318">Xoá</button></td>' + cotHien.map(function (j) { return o(x.r[j]); }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>' + (ds.length > 400 ? '<p class="muted small">Đang hiện 400 dòng đầu trên ' + ds.length + ' dòng – gõ ô tìm để thu hẹp.</p>' : '')
        : '<p class="muted">' + (q ? 'Không có dòng nào khớp.' : 'Bảng chưa có dòng nào. Bấm «+ Thêm dòng».') + '</p>') + '</div>' +
      (QT.sua && QT.sua.bang === ten ? qtKhungSua(B) : '');
    var tim = document.getElementById('qtTim');
    if (tim) tim.oninput = function () { QT.tim = tim.value; clearTimeout(tim._t); tim._t = setTimeout(function () { var vt = tim.selectionStart; veTrang().then(function () { var m = document.getElementById('qtTim'); if (m) { m.focus(); try { m.setSelectionRange(vt, vt); } catch (e) { /* bỏ qua */ } } }); }, 250); };
  }
  function qtKhungSua(B) {
    var S0 = QT.sua, r = S0.dong ? B.dong[S0.dong - 2] : B.dau.map(function () { return ''; });
    return '<div class="cn-phu"><div class="cn-hop"><h3>' + (S0.dong ? 'Sửa dòng ' + S0.dong : 'Thêm dòng mới') + ' · ' + h(S0.bang) + '</h3><div class="cn-o">' +
      B.dau.map(function (c, j) { if (B.kin[j] || !String(c).trim()) return ''; var v = String(r[j] == null ? '' : r[j]);
        return '<label><span>' + h(c) + '</span>' + (v.length > 70 || /\n/.test(v) ? '<textarea data-qo="' + j + '" rows="' + Math.min(8, Math.ceil(v.length / 80) + 1) + '">' + h(v) + '</textarea>' : '<input data-qo="' + j + '" value="' + h(v) + '">') + '</label>'; }).join('') +
      '</div><p style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end"><button class="btn sm" data-act="qtHuy">Huỷ</button><button class="btn" data-act="qtLuu"' + (QT.ban ? ' disabled' : '') + '>' + (QT.ban ? 'Đang lưu…' : 'Lưu') + '</button></p></div></div>';
  }
  ACT.qtThem = function (el) { QT.sua = { bang: el.dataset.b, dong: 0 }; veTrang(); };
  ACT.qtSua = function (el) { QT.sua = { bang: el.dataset.b, dong: +el.dataset.r }; veTrang(); };
  ACT.qtHuy = function () { QT.sua = null; veTrang(); };
  ACT.qtTai = function (el) { delete QT.bang[el.dataset.b]; veTrang(); };
  ACT.qtLuu = async function () {
    var S0 = QT.sua, B = QT.bang[S0.bang], gt = B.dau.map(function (c, j) { var e = document.querySelector('[data-qo="' + j + '"]'); return e ? e.value : ''; });
    QT.ban = true;
    try { await API.quanTri('kpi_bang_luu', { bang: S0.bang, dong: S0.dong, gia_tri: gt, cu: S0.dong ? B.dong[S0.dong - 2] : null }); toast(S0.dong ? 'Đã lưu' : 'Đã thêm dòng'); QT.sua = null; delete QT.bang[S0.bang]; LD.d = null; LD.prof = null; }
    catch (e) { toast(e.message || String(e), true); }
    QT.ban = false; veTrang();
  };
  ACT.qtXoa = async function (el) {
    var ten = el.dataset.b, so = +el.dataset.r, B = QT.bang[ten], r = B.dong[so - 2];
    if (!confirm('Xoá dòng ' + so + ' của bảng ' + ten + '?\n\n' + r.filter(function (x) { return String(x).trim(); }).slice(0, 4).join(' · ').slice(0, 200))) return;
    try { await API.quanTri('kpi_bang_xoa', { bang: ten, dong: so, cu: r }); toast('Đã xoá'); delete QT.bang[ten]; LD.d = null; LD.prof = null; }
    catch (e) { toast(e.message || String(e), true); }
    veTrang();
  };
  ACT.qtCsv = function (el) {
    var B = QT.bang[el.dataset.b], q = function (v) { v = String(v == null ? '' : v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var giu = B.dau.map(function (x, j) { return j; }).filter(function (j) { return !B.kin[j]; });
    var txt = '﻿' + [B.dau].concat(B.dong).map(function (r) { return giu.map(function (j) { return q(r[j]); }).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = el.dataset.b + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act]'); if (!el) return;
    var fn = ACT[el.dataset.act]; if (fn) { ev.preventDefault(); fn(el, ev); }
  });
  window.addEventListener('hashchange', veTrang);
  (async function () {
    try { if (!(localStorage.getItem('qt_phien') || sessionStorage.getItem('qt_phien'))) return chuaDangNhap('Anh/chị chưa đăng nhập. Đăng nhập ở trang quản trị rồi quay lại trang này.'); } catch (e) { /* bỏ qua */ }
    view.innerHTML = '<div class="loading">Đang tải số liệu…</div>';
    try {
      var b = await api('bootstrap', {});
      S.user = b.user; S.units = b.units; S.periods = b.periods;
      var luu = ''; try { luu = sessionStorage.getItem('cn_ky') || ''; } catch (e) { /* bỏ qua */ }
      S.periodId = (b.periods.filter(function (x) { return x.id === luu; })[0] || b.periods.filter(function (x) { return x.phase === 'mo'; })[0] || b.periods[0]).id;
      var ky = document.getElementById('cn-ky');
      ky.innerHTML = b.periods.map(function (x) { return '<option value="' + h(x.id) + '"' + (x.id === S.periodId ? ' selected' : '') + '>' + h(x.name) + '</option>'; }).join('');
      ky.addEventListener('change', function () { S.periodId = ky.value; try { sessionStorage.setItem('cn_ky', ky.value); } catch (e) { /* bỏ qua */ } LD.d = null; LD.prof = null; veTrang(); });
      document.getElementById('cn-ten').textContent = b.user.fullName;
      veTrang();
    } catch (e) { chuaDangNhap(e.message || String(e)); }
  })();
})();
