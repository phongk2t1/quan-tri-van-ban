// Quy định nghiệp vụ: mốc giờ, tính điểm, chuyển ngày, gợi ý mã. Không phụ thuộc giao diện.
// Các mốc giờ và quy định chấm điểm là CẤU HÌNH: quản trị sửa trên trang Cấu hình, không cần sửa mã nguồn.
// Giá trị dưới đây chỉ là mặc định khi hệ thống chưa có cấu hình nào.
export let CUT = 16 * 60 + 45, PHO_END = 19 * 60, TRUONG_END = 22 * 60; // phút trong ngày
export let REVIEW = 0.3, W = { H: 1 / 3, Q: 1 / 3, T: 1 / 3 }, HS = [], QS = [], TS = [], GUIDE = {}, ZERO_RULE = true;
export const ROLES = { cv: 'Chuyên viên', pho: 'Phó Ban / Phó CVP', truong: 'Trưởng Ban / CVP', tt: 'Thường trực', qt: 'Quản trị hệ thống' };
export const BANS = { VP: 'Văn phòng', TCKT: 'Ban Tổ chức, kiểm tra', DC: 'Ban Dân chủ, giám sát và phản biện xã hội', TG: 'Ban Tuyên giáo, Công tác xã hội', TT: 'Thường trực' };
const L = (v, label, desc) => ({ v, label, desc });
// Mặc định theo Báo cáo phương án KPI chính thức lần 1 (mục 2–5)
export const DEFAULT_TIME = { cut: 1440, phoEnd: 1140, truongEnd: 1320 };
export const DEFAULT_CFG = {
  from: '2026-01-01', review: 0.3, w: { H: 1 / 3, Q: 1 / 3, T: 1 / 3 }, zeroRule: true, by: 'Mặc định', why: 'Theo Báo cáo phương án KPI chính thức lần 1',
  title: { H: 'Hoàn thành khối lượng (H)', Q: 'Chất lượng sản phẩm (Q)', T: 'Tiến độ (T)' },
  rule: {
    H: 'Tính theo số lượng sản phẩm đã hoàn thành và được chấp nhận so với số lượng được giao, không theo phần trăm cán bộ tự ước lượng. Một sản phẩm đã được chấp nhận nhưng còn thiếu sót nội dung vẫn tính H = 100%; thiếu sót trừ ở Chất lượng (Q), không trừ cả hai.',
    Q: 'Mỗi sản phẩm chỉ áp dụng một mức theo lỗi nặng nhất, không cộng dồn. Lãnh đạo sửa văn phong, cách diễn đạt, bố cục mà không đổi bản chất nội dung thì không tính là lỗi. Sai do số liệu đơn vị khác cung cấp: xem xét trách nhiệm kiểm tra, đối chiếu của cán bộ.',
    T: 'Chỉ trừ khi việc có thời hạn cụ thể được giao; không có hạn cụ thể thì T = 100%. Chậm tính theo ngày làm việc, kể từ thời điểm cán bộ gửi sản phẩm đủ điều kiện tiếp nhận (yêu cầu sửa về chất lượng không làm đổi thời điểm này). Không trừ khi chậm vì lý do khách quan: chờ thông tin đơn vị khác, thay đổi yêu cầu, hoặc được lãnh đạo xác nhận.',
  },
  levels: {
    H: [L(1, 'Hoàn thành 100%', 'Hoàn thành và được chấp nhận đủ số lượng được giao.'), L(.8, 'Hoàn thành từ 80% đến dưới 100%', 'Ví dụ giao tổng hợp 10 đơn vị, được chấp nhận kết quả 8 đơn vị.'), L(.5, 'Hoàn thành từ 60% đến dưới 80%', 'Ví dụ giao tổng hợp 10 đơn vị, được chấp nhận kết quả 7 đơn vị (70%).'), L(0, 'Hoàn thành dưới 60%', 'Được chấp nhận dưới 60% số lượng giao, hoặc sản phẩm không sử dụng được.')],
    Q: [L(1, 'Đạt yêu cầu', 'Đúng nội dung, căn cứ, số liệu, thể thức; sử dụng được sau quy trình xem xét thông thường.'), L(.8, 'Sai sót cơ bản', 'Chỉ cần 01 lỗi chính tả ở lần trình chính thức thứ nhất; hoặc sai thể thức do người soạn thảo; hoặc thiếu nội dung cơ bản phải bổ sung nhưng không phải làm lại phần lớn sản phẩm.'), L(.5, 'Sai sót nghiêm trọng', 'Còn lỗi chính tả ở lần trình chính thức thứ hai sau khi đã yêu cầu rà soát, chỉnh sửa; hoặc sai nội dung nghiêm trọng, phải sửa, xây dựng lại từ 50% dự thảo trở lên.'), L(0, 'Sản phẩm không sử dụng được', 'Không đáp ứng yêu cầu, không được chấp nhận, phải làm lại về cơ bản. Khi chọn mức này, H tự chuyển về mức thấp nhất và không ghi nhận điểm thực đạt.')],
    T: [L(1, 'Đúng hoặc trước thời hạn', 'Đúng hoặc trước thời hạn được giao, hoặc việc không có thời hạn cụ thể.'), L(.8, 'Chậm dưới 01 ngày', 'Chậm dưới 01 ngày làm việc so với hạn.'), L(.5, 'Chậm từ 01 ngày đến dưới 02 ngày', 'Chậm từ 01 ngày đến dưới 02 ngày làm việc.'), L(0, 'Chậm từ 02 ngày trở lên', 'Chậm từ 02 ngày làm việc trở lên.')],
  },
};
let VERS = [DEFAULT_CFG];
// Phiên bản quy định áp dụng cho một ngày: bản mới nhất có ngày áp dụng <= ngày đó.
export function cfgFor(day) { let c = VERS[0]; for (const v of VERS) if (v.from <= day) c = v; return c; }
export function versions() { return VERS.slice(); }
export function setConfig(vers, time, today) {
  VERS = (vers && vers.length ? vers : [DEFAULT_CFG]).slice().sort((a, b) => a.from < b.from ? -1 : 1);
  if (VERS[0].from > '2000-01-01') VERS.unshift({ ...DEFAULT_CFG, from: '2000-01-01' });
  const t = { ...DEFAULT_TIME, ...(time || {}) };
  CUT = 1440; PHO_END = t.phoEnd; TRUONG_END = t.truongEnd; TIMECFG = time || {};
  // Lịch quản trị đã lưu được ưu tiên; năm nào quản trị chưa nhập ngày nào thì dùng lịch mặc định của năm đó.
  HOL.clear(); const saved = (time && Array.isArray(time.hol)) ? time.hol : [], ys = new Set(saved.map(d => d.slice(0, 4)));
  // Lịch lưu trước 11/12/2026 dùng lịch 2027 tạm tính: tự chuyển sang lịch chính thức (bỏ 01/09/2027; thêm 24/11/2026, 03/09/2027, 24/11/2027).
  const old = !time || !time.holAt || time.holAt < '2026-12-11';
  saved.filter(d => !(old && d === '2027-09-01')).forEach(d => HOL.add(d)); if (old) ['2026-11-24', '2027-09-03', '2027-11-24'].forEach(d => HOL.add(d));
  DEFAULT_HOL.filter(d => !ys.has(d.slice(0, 4))).forEach(d => HOL.add(d));
  const c = cfgFor(today);
  REVIEW = c.review; W = c.w; ZERO_RULE = c.zeroRule !== false;
  const lv = k => c.levels[k].slice().sort((a, b) => b.v - a.v);
  HS = lv('H').map(l => [l.v, l.label]); QS = lv('Q').map(l => [l.v, l.label]); TS = lv('T').map(l => [l.v, l.label]);
  GUIDE = Object.fromEntries(['H', 'Q', 'T'].map(k => [k, { title: c.title[k], rule: c.rule[k], lv: Object.fromEntries(c.levels[k].map(l => [l.v, l.desc])) }]));
}
export const label = (arr, v) => (arr.find(x => x[0] === v) || [, Math.round(v * 100) + '%'])[1];

// Ngày nghỉ lễ: mặc định tạm tính; quản trị sửa ở Cấu hình (lưu trong config/time.hol) khi có lịch chính thức từng năm.
// 2027 chính thức theo Thông báo 11483/TB-BNV ngày 09/10/2026: Tết Nguyên đán nghỉ 04–10/02/2027; Quốc khánh nghỉ 02–05/09/2027.
// Tết Dương lịch 01/01; Giỗ Tổ 16/04 (10/3 âm lịch); 30/4 và 1/5 (thứ Bảy, nghỉ bù thứ Hai 03/05); Ngày Văn hoá Việt Nam 24/11 (từ năm 2026).
export const DEFAULT_HOL = ['2026-01-01', '2026-02-16', '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20', '2026-04-27', '2026-04-30', '2026-05-01', '2026-09-01', '2026-09-02', '2026-11-24',
  '2027-01-01', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-04-16', '2027-04-30', '2027-05-03', '2027-09-02', '2027-09-03', '2027-11-24'];
export const HOL = new Set(DEFAULT_HOL);
export let TIMECFG = {};
export const FIRST_YEAR = 2026; // năm bắt đầu dùng hệ thống; danh sách năm trên bảng điều hành tự kéo dài đến năm hiện tại
setConfig(null, null, '2100-01-01');
export const isWork = s => { const w = new Date(s + 'T00:00:00Z').getUTCDay(); return w > 0 && w < 6 && !HOL.has(s); };
export const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
export function workdaysBetween(a, b) { let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) if (isWork(d)) n++; return n; }

export const endFor = role => role === 'truong' ? TRUONG_END : PHO_END;
export const passed = (day, end, now) => day < now.day || (day === now.day && now.mins >= end);
// Hạn chấm: lãnh đạo được chấm đến mốc giờ khoá của NGÀY HÔM SAU (ngày lịch, kể cả thứ Bảy, Chủ nhật, ngày lễ).
export const scoreDay = day => addDays(day, 1);
export const scorePassed = (day, end, now) => passed(scoreDay(day), end, now);

// Quyền thao tác theo giờ
// Quản trị mở lại cho lãnh đạo chấm việc đã quá hạn (ví dụ cán bộ quên chọn người chấm): còn hiệu lực đến reopenUntil.
export const reopenOn = (t, now) => !!t.reopenUntil && now.date.getTime() - 25200000 < t.reopenUntil;
export const canSubmit = (t, now) => t.status === 'draft' && t.day === now.day && now.mins < CUT;
export const canScore1 = (t, now) => t.status === 'done' && !t.s1 && t.day <= now.day && (!scorePassed(t.day, endFor(t.l1role), now) || reopenOn(t, now));
export const canScore2 = (t, now) => t.status === 'done' && t.s1 && t.l2uid && !t.s2 && t.day <= now.day && (!scorePassed(t.day, TRUONG_END, now) || reopenOn(t, now));

// Mỗi việc sinh ra phần ghi nhận cho người làm và cho lãnh đạo chỉ đạo.
// Việc tham dự (họp, hội nghị, tập huấn, đi cơ sở, tiếp khách…): bắt buộc chọn Phó Ban hoặc Trưởng Ban chấm.
// Lãnh đạo chấm vẫn được tính điểm chỉ đạo (G) như việc khác nhưng KHÔNG tính giờ (chỉ cán bộ đi mới tốn giờ).
export const TD_LOAI = 'Tham dự (tính theo giờ)';
export const isTD = t => !!t && t.loai === TD_LOAI;
// từ ngày áp dụng quy định này: việc trước đó giữ nguyên cách tính cũ
const TD_FROM = '2026-12-15';
// Từ 17/12/2026 mở rộng: BTL02 (tham luận cá nhân), TD01–TD12, ĐN01–ĐN03, TL01 — lãnh đạo chọn chấm vẫn tính điểm, KHÔNG tính giờ.
export const NOH_CODES = ['BTL02', ...Array.from({ length: 12 }, (_, i) => 'TD' + String(i + 1).padStart(2, '0')), 'ĐN01', 'ĐN02', 'ĐN03', 'TL01'];
const NOH_SET = new Set(NOH_CODES.map(c => c.normalize('NFC')));
const NOH_FROM = '2026-12-17';
export const noCd = t => !!t && ((isTD(t) && t.day >= TD_FROM) || (NOH_SET.has(String(t.code || '').normalize('NFC')) && t.day >= NOH_FROM));
const rvOf = (t, rv) => noCd(t) ? 0 : rv;
export function credits(t, now) {
  const out = [], one = { H: 1, Q: 1, T: 1 };
  const cf = cfgFor(t.day), rv = cf.review;
  const base = { day: t.day, G: t.G, code: t.code, task: t, w: cf.w };
  // Việc bị lãnh đạo trả lại (chọn sai mã): không tính cho ai; cán bộ kê khai lại việc mới.
  // Việc quản trị đã xoá (trùng, khai sai): không tính cho ai, vẫn lưu vết.
  if (t.status === 'returned' || t.status === 'cancelled' || t.status === 'deleted') return out;
  // Việc đang làm, chưa trình: tạm tính giờ dự kiến trong ngày (cho cả người làm và lãnh đạo phụ trách), không tính vào KPI.
  if (t.status === 'draft') {
    if (t.day === now.day) {
      out.push({ ...base, uid: t.uid, kind: 'own', hours: t.hours, ...one, state: 'live' });
      if (t.l1uid) out.push({ ...base, uid: t.l1uid, kind: 'cd', hours: t.hours * rvOf(t, rv), ...one, state: 'live' });
    }
    return out;
  }
  // người làm
  let own;
  if (!t.l1uid) own = { ...one, state: 'final' };
  else if (t.s1) own = { H: t.s1.H, Q: t.s1.Q, T: t.s1.T, state: 'final' };
  else if (scorePassed(t.day, endFor(t.l1role), now) && !reopenOn(t, now)) own = { ...one, state: 'final', note: 'Lãnh đạo không chấm đúng hạn, tính 100%' };
  else own = { ...one, state: 'pending' };
  out.push({ ...base, uid: t.uid, kind: 'own', hours: t.hours, ...own });
  // lãnh đạo cấp 1: chỉ được tính khi đã chấm đúng hạn; đã trình mà chưa chấm thì hiện giờ dự kiến trong giờ chấm
  if (t.l1uid && !t.s1 && (!scorePassed(t.day, endFor(t.l1role), now) || reopenOn(t, now))) out.push({ ...base, uid: t.l1uid, kind: 'cd', hours: t.hours * rvOf(t, rv), ...one, state: 'live' });
  if (t.l1uid && t.s1) {
    let c;
    if (t.l1role === 'truong' || !t.l2uid) c = { ...one, state: 'final' };
    else if (t.s2) c = { H: t.s2.H, Q: t.s2.Q, T: t.s2.T, state: 'final' };
    else if (scorePassed(t.day, TRUONG_END, now) && !reopenOn(t, now)) c = { ...one, state: 'final', note: 'Trưởng Ban không chấm đúng hạn, tính 100%' };
    else c = { ...one, state: 'pending' };
    out.push({ ...base, uid: t.l1uid, kind: 'cd', hours: t.hours * rvOf(t, rv), ...c });
  }
  // lãnh đạo cấp 2
  if (t.l2uid && t.s2) out.push({ ...base, uid: t.l2uid, kind: 'cd2', hours: t.hours * rvOf(t, rv), ...one, state: 'final' });
  return out;
}

export function kpi(list) {
  const G = list.reduce((a, c) => a + c.G, 0);
  // P = G × H × (wH + wQ·Q + wT·T); trọng số theo quy định áp dụng tại ngày của việc
  const P = list.reduce((a, c) => { const w = c.w || W; return a + c.G * c.H * (w.H + w.Q * c.Q + w.T * c.T); }, 0);
  if (!G) return { G: 0, P: 0, a: null, b: null, c: null, k: null };
  const s = f => list.reduce((a, c) => a + c.G * f(c), 0) / G;
  return { G, P, a: s(c => c.H), b: s(c => c.H * c.Q), c: s(c => c.H * c.T), k: P / G };
}
export const cls = h => h <= 0 ? 'c0' : h < 4 ? 'c1' : h < 6 ? 'c2' : h < 8 ? 'c3' : h <= 10 ? 'c4' : 'c5';

// ---------- gợi ý mã theo từ khoá ----------
export const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const STOP = new Set('va cua cho ve viec v/v cac nam thang tai theo voi trong de lan ban dot quy so ngay phan noi dung tham muu thuc hien cong tac mat tran to quoc viet nam tinh quang tri uy ubmttq mttq'.split(' '));
const toks = s => fold(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w) && !/^\d+$/.test(w));
const RULES = [
  [/\b(hoc|quan triet)\b.*nghi quyet|hoc tap nghi quyet/, ['TD09']],
  [/tap huan|boi duong/, ['TD08']],
  [/(?<!(tong|phoi|to|ket|lien|thich|tich) )\bhop\b(?! (dong|tac|le|nhat|ly|phap|thuc|chuan|tuyen))|du hoi nghi|sinh hoat chi bo|hoi nghi/, ['TD01']],
  [/tiep khach|don tiep|tiep doan/, ['ĐN01']],
  [/van ban den/, ['VT03']],
  [/gop y|tham gia y kien|cho y kien/, ['CV06', 'CV07', 'CV05']],
  [/^\W*(tham muu |du thao |soan )?(cong van|cv\b|v\/v)/, ['CV09', 'CV11', 'CV01']],
  [/ke hoach/, ['KH01', 'KH02']], [/bao cao/, ['BC02', 'BC03', 'BC01']], [/thong bao/, ['TB01', 'TB02']],
  [/quyet dinh/, ['QĐ01', 'QĐ02', 'QĐ04']], [/to trinh/, ['TTr01']], [/giay moi/, ['GM01']], [/bien ban/, ['BB01', 'BB02']],
  [/phat bieu/, ['BPB01', 'BPB02']], [/tham luan/, ['BTL03', 'BTL01']], [/\btin\b|bai viet|viet bai/, ['TIN02', 'TIN03']],
  [/lich xe|bo tri xe/, ['HC15']], [/kich ban/, ['KB02', 'KB01']], [/de an/, ['ĐA01', 'ĐA02']], [/hop dong/, ['HĐ01', 'HĐ02']],
];
let IDX = null;
function index(cat) {
  const df = {};
  const docs = cat.map(c => { const nm = toks(c.ten + ' ' + c.mucdich + ' ' + c.loai), ex = toks(c.vidu); const set = new Set([...nm, ...ex]); set.forEach(w => df[w] = (df[w] || 0) + 1); return { c, nm: new Set(nm), ex: new Set(ex) }; });
  IDX = { docs, df, n: cat.length, cat };
}
export function suggest(text, cat, k = 3) {
  if (!text || text.trim().length < 4) return [];
  if (!IDX || IDX.cat !== cat) index(cat);
  const s = fold(text), q = toks(text), score = {};
  const hits = RULES.map(([re, codes]) => { const m = s.match(re); return m ? { codes, at: m.index } : null; }).filter(Boolean);
  const first = Math.min(...hits.map(h => h.at));
  for (const h of hits) h.codes.forEach((c, i) => score[c] = (score[c] || 0) + 6 - i + (h.at === first ? 5 : 0));
  for (const d of IDX.docs) {
    let v = 0;
    for (const w of q) { const idf = Math.log(1 + IDX.n / (IDX.df[w] || IDX.n)); if (d.nm.has(w)) v += 2 * idf; else if (d.ex.has(w)) v += idf; }
    if (v) score[d.c.code] = (score[d.c.code] || 0) + v;
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1]).map(([c]) => cat.find(x => x.code === c)).filter(Boolean).slice(0, k);
}

// ---------- cảnh báo có khả năng sai mã ----------
// Đối chiếu nội dung việc với từ khoá của danh mục niêm yết. Chỉ là lời nhắc, không chặn kê khai.
// 1) Nội dung mở đầu (trong khoảng 25 ký tự đầu) bằng tên một loại sản phẩm (công văn, kế hoạch, báo cáo, họp, tập huấn…) mà mã đã chọn khác loại đó.
// 2) Không có từ khoá loại sản phẩm: mã đã chọn không có từ nào trùng nội dung, trong khi có mã khác trùng rõ.
export function codeWarn(text, code, cat) {
  if (!text || !code || text.trim().length < 6) return null;
  if (!IDX || IDX.cat !== cat) index(cat);
  const me = cat.find(c => c.code === code); if (!me) return null;
  const nfc = String(text).normalize('NFC'), s = fold(nfc), q = toks(text), same = s.length === nfc.length;
  const hits = RULES.map(([re, codes]) => { const m = s.match(re); return m ? { codes, at: m.index, w: (same ? nfc.slice(m.index, m.index + m[0].length) : m[0]).trim().toLowerCase() } : null; }).filter(Boolean);
  // chỉ xét từ khoá loại sản phẩm đứng ở đầu nội dung (sau các từ như tham mưu, dự thảo, xây dựng…)
  if (hits.length && Math.min(...hits.map(h => h.at)) <= 25) {
    const first = Math.min(...hits.map(h => h.at)), lead = hits.filter(h => h.at === first);
    const want = lead.flatMap(h => h.codes), wl = new Set(want.map(c => (cat.find(x => x.code === c) || {}).loai).filter(Boolean));
    if (want.includes(code) || wl.has(me.loai)) return null;
    if (hits.some(h => h.codes.includes(code))) return null; // mã đã chọn khớp một từ khoá khác trong câu: chấp nhận
    return { why: `nội dung có “${lead[0].w}”`, sug: want.filter(c => cat.some(x => x.code === c)).slice(0, 3) };
  }
  if (q.length < 2) return null;
  const sc = d => { let v = 0; for (const w of q) { const idf = Math.log(1 + IDX.n / (IDX.df[w] || IDX.n)); if (d.nm.has(w)) v += 2 * idf; else if (d.ex.has(w)) v += idf; } return v; };
  const all = IDX.docs.map(d => [d.c, sc(d)]).sort((a, b) => b[1] - a[1]), mine = (all.find(x => x[0].code === code) || [, 0])[1];
  if (mine > 0 || all[0][1] < 6) return null;
  return { why: 'nội dung không có từ khoá nào của mã này', sug: all.slice(0, 3).filter(x => x[1] >= 3).map(x => x[0].code) };
}

// ---------- hồ sơ lỗi: phân loại lý do giảm Chất lượng (Q) theo từ khoá; H, T có nhóm riêng ----------
// (Sau này có thể thay bằng AI đọc toàn bộ lý do; dữ liệu lý do đã lưu riêng theo từng tiêu chí H/Q/T.)
export const ERR_GROUPS = [
  ['Chính tả', /chinh ta|loi go|go sai|sai chu|viet sai|dau cau|viet hoa/],
  ['Thể thức, trình bày', /the thuc|ky hieu|trinh bay|dinh dang|can le|font|phong chu|co chu|mau van ban|nghi dinh 30/],
  ['Số liệu', /so lieu|con so|thong ke|lech|khong khop|chua khop|tinh sai|tong hop sai/],
  ['Căn cứ, quy định', /can cu|quy dinh|phap ly|dieu khoan|trich dan|van ban phap/],
  ['Thiếu nội dung', /thieu(?! can cu| co so)|chua day du|bo sung|sot|chua neu|chua co/],
  ['Sai nội dung, phải làm lại', /sai noi dung|khong dung y|lam lai|xay dung lai|viet lai|chua dat|khong dat|khong su dung/],
];
export function errGroups(text) {
  const t = fold(text); const g = ERR_GROUPS.filter(([, re]) => re.test(t)).map(([n]) => n);
  return g.length ? g : ['Khác'];
}
// Lấy các lần bị trừ điểm của một người: việc tự làm (s1) và việc chỉ đạo của Phó bị Trưởng chấm (s2).
export function deductions(tasks, uid) {
  const MX = { H: HS[0][0], Q: QS[0][0], T: TS[0][0] }, out = [];
  for (const t of tasks) {
    const pick = (sc, kind) => { if (!sc) return; const low = ['H', 'Q', 'T'].filter(k => sc[k] < MX[k]); if (!low.length) return; out.push({ t, sc, kind, low, day: t.day, by: sc.by, groups: low.flatMap(k => k === 'T' ? [[k, 'Chậm tiến độ']] : k === 'H' ? [[k, 'Chưa đủ khối lượng']] : errGroups((sc.notes || {})[k] || sc.note || '').map(g => [k, g])) }); };
    if (t.uid === uid) pick(t.s1, 'own');
    if (t.l1uid === uid && t.l2uid) pick(t.s2, 'cd');
  }
  return out.sort((a, b) => a.day < b.day ? 1 : -1);
}

// ---------- tên đăng nhập: họ tên viết liền, không dấu, thêm đuôi .mttq (Đoàn Văn Hiệu → doanvanhieu.mttq) ----------
export const LOGIN_SUFFIX = '.mttq';
export const LOGIN_RE = /^[a-z0-9]+(\.[a-z0-9]+)*$/;
export function makeLogin(name, taken = new Set()) {
  const base = fold(name).replace(/[^a-z0-9]/g, '');
  if (!base) return '';
  let id = base + LOGIN_SUFFIX, k = 2;
  while (taken.has(id)) id = base + (k++) + LOGIN_SUFFIX; // trùng họ tên: doanvanhieu2.mttq
  return id;
}
// Người dùng gõ thiếu đuôi thì tự thêm: "doanvanhieu" → "doanvanhieu.mttq"
export const normLogin = v => { v = String(v || '').trim().toLowerCase(); return v && !v.includes('.') ? v + LOGIN_SUFFIX : v; };

// ---------- phân tích năng lực, sở trường theo loại việc đã làm ----------
// Mỗi nhóm: [tên, biểu thức mã, câu nhận xét khi làm nhiều]
export const CAPS = [
  ['Báo cáo', /^BC/, 'có thế mạnh tổng hợp, viết báo cáo'],
  ['Kế hoạch, đề án, văn bản định hướng', /^(KH|ĐA|QC|QiĐ|NQ|CTr02|HD02)/, 'có khả năng tham mưu xây dựng kế hoạch, đề án, văn bản chủ trương'],
  ['Góp ý văn bản, chính sách', /^CV0[5-7]$/, 'có khả năng nghiên cứu, góp ý văn bản, chính sách'],
  ['Đơn thư, kiến nghị', /^CV04$/, 'có kinh nghiệm xử lý đơn thư, kiến nghị'],
  ['Công văn điều hành, phối hợp', /^CV(0[1-38-9]|1\d)$/, 'đảm nhận tốt công văn điều hành, phối hợp'],
  ['Kiểm tra, giám sát, khảo sát', /^(TD0[4-7]|TB04)$/, 'tham gia nhiều hoạt động kiểm tra, giám sát, khảo sát; nắm sát thực tiễn'],
  ['Đi cơ sở', /^TD1[01]$/, 'đi cơ sở nhiều, nắm được tình hình cơ sở'],
  ['Truyền thông, tin bài', /^(TIN|VID|INF|MK|SL|KB)/, 'có khả năng truyền thông: viết tin bài, thiết kế, làm video'],
  ['Phát biểu, tham luận', /^(BPB|BTL)/, 'có khả năng viết bài phát biểu, tham luận'],
  ['Tài liệu tập huấn, câu hỏi, tiêu chí', /^(BTH|CH|ĐC|TC)\d/, 'có khả năng biên soạn tài liệu tập huấn, đề cương, bộ tiêu chí'],
  ['Tổ chức hội nghị, sự kiện', /^(CTr01|GM01|TD0[23]|HC0[1-3]|HC12|BB02)$/, 'có kinh nghiệm tổ chức, phục vụ hội nghị, sự kiện'],
  ['Thẩm định hồ sơ, quyết định', /^(QĐ0[5-7]|TTr01)$/, 'tham mưu thẩm định hồ sơ, quyết định nhân sự, kinh phí'],
  ['Kế toán, tài chính', /^(KT|HĐ|HC1[01]$)/, 'vững nghiệp vụ kế toán, tài chính'],
  ['Văn thư, hành chính', /^(VT|HC(0[4-9]|1[3-9]))/, 'đảm nhận tốt công tác văn thư, hành chính'],
  ['Đối ngoại', /^ĐN/, 'tham gia nhiều hoạt động đối ngoại, tiếp khách'],
  ['Hỗ trợ, hướng dẫn cơ sở', /^TL01$/, 'thường xuyên hỗ trợ, giải đáp cho cơ sở'],
  ['Hồ sơ, danh sách', /^(HS|DS)\d/, 'cẩn thận trong tổng hợp hồ sơ, danh sách'],
  ['Học tập, bồi dưỡng', /^TD0[89]$/, 'tích cực học tập, bồi dưỡng'],
];
export const capOf = code => (CAPS.find(c => c[1].test(code || '')) || ['Khác'])[0];
// sel: phần ghi nhận của một người trong kỳ; all: của toàn cơ quan cùng kỳ (để so với mặt bằng chung)
export function abilities(sel, all) {
  const by = (list) => { const o = {}; list.forEach(c => { const g = capOf(c.code); (o[g] = o[g] || { h: 0, n: 0, own: [] }); o[g].h += c.hours; o[g].n++; if (c.kind === 'own') o[g].own.push(c); }); return o; };
  const me = by(sel), H = sel.reduce((a, c) => a + c.hours, 0) || 1;
  const cg = by(all || []), CH = (all || []).reduce((a, c) => a + c.hours, 0) || 1;
  const rows = Object.entries(me).filter(([g]) => g !== 'Khác').map(([g, x]) => {
    const share = x.h / H, base = cg[g] ? cg[g].h / CH : 0, cap = CAPS.find(c => c[0] === g);
    const scored = x.own.filter(c => c.state === 'final' && c.task.s1), full = scored.filter(c => c.H * c.Q * c.T === 1).length;
    const errs = {}; scored.filter(c => c.Q < 1).forEach(c => errGroups(((c.task.s1 || {}).notes || {}).Q || c.task.s1.note).forEach(e => errs[e] = (errs[e] || 0) + 1));
    return { g, n: x.n, h: x.h, share, base, ratio: base ? share / base : null, says: cap ? cap[2] : '', scored: scored.length, full, errs };
  }).sort((a, b) => b.h - a.h);
  const strong = rows.filter(r => r.n >= 3 && r.share >= 0.12 && (r.ratio == null || r.ratio >= 1.3));
  return { rows, strong };
}

// ---------- văn bản yêu cầu cấp xã (cơ sở) báo cáo, cung cấp thông tin ----------
// Nhận diện theo trích yếu; cán bộ/quản trị đánh dấu rõ (ycxa true/false) thì theo đánh dấu.
export const YC_LOAI = new Set(['Công văn', 'Kế hoạch', 'Thông báo', 'Hướng dẫn', 'Đề cương, biểu mẫu, tiêu chí', 'Giấy mời, chương trình', 'Quyết định']);
const YC_RE = /(de nghi|yeu cau)\b.{0,60}?\b(cung cap|gui|nhap|dang ky|bao cao|thong ke|tong hop|ra soat|cap nhat)|cung cap thong tin|nhap (thong tin|so lieu|du lieu)|bao cao nhanh|bao cao so lieu/;
export const ycGuess = (nd, loai) => YC_LOAI.has(loai) && YC_RE.test(fold(nd));
export const isYc = t => t.ycxa === true || (t.ycxa == null && ycGuess(t.nd, t.loai || ''));
