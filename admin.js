// 수모찾기 대시보드 · GA4 Data API를 브라우저에서 직접 조회 (서버 없음)
// 로그인한 구글 계정이 GA 속성에 권한이 있어야 숫자가 보여요.
const CLIENT_ID = '17367265452-966b1sr5hodoaafb0e5j59q14ee5mpfm.apps.googleusercontent.com';
const PROPERTY = '567529365';
const SCOPE = 'https://www.googleapis.com/auth/analytics.readonly';
const API = `https://analyticsdata.googleapis.com/v1beta/properties/${PROPERTY}`;
const TK = 'sumo_admin_token';

const HEX = { 빨강: '#E5343A', 주황: '#FF8A3D', 노랑: '#FFD43B', 초록: '#3FB950', 하늘: '#7CC8F2', 파랑: '#2F6BE0', 남색: '#1E2A5A', 보라: '#8B5CF6', 분홍: '#F78FB3', 검정: '#111111', 흰색: '#FFFFFF', 회색: '#9AA0A6', 멀티: 'conic-gradient(#E5343A,#FFD43B,#3FB950,#2F6BE0,#8B5CF6,#E5343A)' };
const EVT = { outbound_click: '쇼핑몰 이동', view_item: '상품 열람', select_color: '색 선택', search: '검색', add_to_wishlist: '찜', use_filter: '필터 사용', page_view: '페이지 조회', session_start: '세션 시작', first_visit: '첫 방문', user_engagement: '참여', scroll: '스크롤', click: '외부 링크 클릭' };
const DEV = { mobile: '모바일', desktop: 'PC', tablet: '태블릿' };

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
let token = null, range = '7', PRODUCTS = {}, tokenClient = null;

/* ── 로그인 ── */
function saved() {
  try { const t = JSON.parse(sessionStorage.getItem(TK)); if (t && t.exp > Date.now() + 60000) return t.v; } catch (e) {}
  return null;
}
function initClient() {
  if (tokenClient || !window.google?.accounts?.oauth2) return;
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID, scope: SCOPE, hint: 'k132406@gmail.com',
    callback: (r) => {
      if (r.error) { showLogin('로그인이 취소됐거나 실패했어요: ' + r.error); return; }
      token = r.access_token;
      sessionStorage.setItem(TK, JSON.stringify({ v: token, exp: Date.now() + (r.expires_in - 60) * 1000 }));
      load();
    },
  });
}
function login() { initClient(); if (tokenClient) tokenClient.requestAccessToken({ prompt: token ? '' : 'consent' }); }
function showLogin(err) {
  $('#app').innerHTML = `<div class="login"><h2>수모찾기 대시보드</h2>
    ${err ? `<div class="err">${esc(err)}</div>` : ''}
    <p>GA4 권한이 있는 구글 계정(어기)으로 로그인하면<br>방문·클릭·이동 숫자를 볼 수 있어요.</p>
    <button class="btn pri" id="login">구글로 로그인</button></div>`;
}

/* ── GA 조회 ── */
function dates() {
  if (range === 'today') return [{ startDate: 'today', endDate: 'today' }];
  return [{ startDate: `${Number(range) - 1}daysAgo`, endDate: 'today' }];
}
const evFilter = (name) => ({ filter: { fieldName: 'eventName', stringFilter: { value: name } } });
async function report(body, realtime) {
  const r = await fetch(`${API}:${realtime ? 'runRealtimeReport' : 'runReport'}`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(realtime ? body : { dateRanges: dates(), ...body }),
  });
  const j = await r.json();
  if (!r.ok) { const e = new Error(j.error?.message || r.status); e.status = r.status; throw e; }
  const dh = (j.dimensionHeaders || []).map((h) => h.name), mh = (j.metricHeaders || []).map((h) => h.name);
  return (j.rows || []).map((row) => {
    const o = {};
    (row.dimensionValues || []).forEach((v, i) => (o[dh[i]] = v.value));
    (row.metricValues || []).forEach((v, i) => (o[mh[i]] = Number(v.value)));
    return o;
  });
}
const safe = (p) => p.catch((e) => { if (e.status === 401) throw e; console.warn(e); return { err: e.message }; });
const topBy = (dim, ev, limit = 10, metric = 'eventCount') => safe(report({
  dimensions: [{ name: dim }], metrics: [{ name: metric }], dimensionFilter: ev ? evFilter(ev) : undefined,
  orderBys: [{ metric: { metricName: metric }, desc: true }], limit,
}));

async function load() {
  $('#app').innerHTML = '<div class="empty">불러오는 중…</div>';
  try {
    const [tot, ev, live, daily, src, dev, brands, outItems, views, colors, terms, likes, filters, kinds, place, city] = await Promise.all([
      report({ metrics: ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'userEngagementDuration', 'engagedSessions'].map((name) => ({ name })) }),
      report({ dimensions: [{ name: 'eventName' }], metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }], orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }] }),
      safe(report({ metrics: [{ name: 'activeUsers' }] }, true)),
      report({ dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'sessions' }], orderBys: [{ dimension: { dimensionName: 'date' } }], limit: 100 }),
      safe(report({ dimensions: [{ name: 'sessionSourceMedium' }], metrics: [{ name: 'sessions' }], orderBys: [{ metric: { metricName: 'sessions' }, desc: true }], limit: 10 })),
      safe(report({ dimensions: [{ name: 'deviceCategory' }], metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }] })),
      topBy('customEvent:brand', 'outbound_click', 15),
      topBy('customEvent:product_id', 'outbound_click', 10),
      topBy('customEvent:product_id', 'view_item', 10),
      topBy('customEvent:color', 'select_color', 13),
      topBy('searchTerm', 'search', 15),
      topBy('customEvent:product_id', 'add_to_wishlist', 10),
      safe(report({ dimensions: [{ name: 'customEvent:filter_type' }, { name: 'customEvent:filter_value' }], metrics: [{ name: 'eventCount' }], dimensionFilter: evFilter('use_filter'), orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }], limit: 15 })),
      topBy('customEvent:kind', 'view_item', 5),
      topBy('customEvent:place', 'outbound_click', 5),
      safe(report({ dimensions: [{ name: 'city' }], metrics: [{ name: 'activeUsers' }], orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }], limit: 8 })),
    ]);
    // 일별 쇼핑몰 이동
    const dOut = await safe(report({ dimensions: [{ name: 'date' }], metrics: [{ name: 'eventCount' }], dimensionFilter: evFilter('outbound_click'), limit: 100 }));
    render({ tot: tot[0] || {}, ev, live, daily, dOut, src, dev, brands, outItems, views, colors, terms, likes, filters, kinds, place, city });
  } catch (e) {
    if (e.status === 401) { sessionStorage.removeItem(TK); token = null; showLogin('로그인이 만료됐어요. 다시 로그인해 주세요.'); return; }
    if (e.status === 403) { showLogin('이 구글 계정에는 수모찾기 GA 권한이 없어요. 어기(k132406) 계정으로 로그인해 주세요.'); return; }
    $('#app').innerHTML = `<div class="err">불러오지 못했어요: ${esc(e.message)}</div>`;
  }
}

/* ── 그리기 ── */
const evc = (ev, name) => ev.find((r) => r.eventName === name) || { eventCount: 0, totalUsers: 0 };
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 + '%' : '-');
function prod(id) {
  const p = PRODUCTS[id];
  return p ? { label: `${p.brand} · ${p.name}`, img: p.image, url: p.url } : { label: id || '(알 수 없음)' };
}
function bars(rows, key, val, opt = {}) {
  if (!rows || rows.err) return `<div class="empty">${rows?.err ? '아직 집계 전이에요 (새 측정기준은 하루쯤 걸려요)' : '아직 데이터 없음'}</div>`;
  rows = rows.filter((r) => r[key] && r[key] !== '(not set)');
  if (!rows.length) return '<div class="empty">아직 데이터 없음</div>';
  const max = Math.max(...rows.map((r) => r[val]));
  return `<div class="bars">${rows.map((r) => {
    const k = r[key];
    let label = esc(opt.label ? opt.label(r) : k), pre = '';
    if (opt.product) { const p = prod(k); label = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.label)}</a>` : esc(p.label); if (p.img) pre = `<img src="${esc(p.img)}" referrerpolicy="no-referrer" alt="">`; }
    if (opt.color) pre = `<i style="background:${HEX[k] || '#ddd'}"></i>`;
    return `<div class="bar"><span class="f" style="width:${Math.max(4, (r[val] / max) * 100)}%"></span><span class="n">${pre}${label}</span><span class="c">${fmt(r[val])}</span></div>`;
  }).join('')}</div>`;
}
function lineChart(daily, dOut) {
  if (!daily.length) return '<div class="empty">아직 데이터 없음</div>';
  const out = Object.fromEntries((dOut.err ? [] : dOut).map((r) => [r.date, r.eventCount]));
  const pts = daily.map((r) => ({ d: r.date, u: r.activeUsers, s: r.sessions, o: out[r.date] || 0 }));
  const W = 1000, H = 220, P = 30, max = Math.max(1, ...pts.flatMap((p) => [p.u, p.s, p.o]));
  const x = (i) => P + (pts.length === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (pts.length - 1));
  const y = (v) => H - P - (v / max) * (H - 2 * P);
  const line = (k, c) => `<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${pts.map((p, i) => `${x(i)},${y(p[k])}`).join(' ')}"/>` + pts.map((p, i) => `<circle cx="${x(i)}" cy="${y(p[k])}" r="3" fill="${c}"><title>${p.d.slice(4, 6)}/${p.d.slice(6)} ${fmt(p[k])}</title></circle>`).join('');
  const step = Math.ceil(pts.length / 10);
  const labels = pts.map((p, i) => (i % step === 0 || i === pts.length - 1 ? `<text x="${x(i)}" y="${H - 8}" font-size="12" fill="#999" text-anchor="middle">${+p.d.slice(4, 6)}/${+p.d.slice(6)}</text>` : '')).join('');
  const grid = [0, 0.5, 1].map((f) => `<line x1="${P}" x2="${W - P}" y1="${y(max * f)}" y2="${y(max * f)}" stroke="#f0f0f0"/><text x="${P - 6}" y="${y(max * f) + 4}" font-size="11" fill="#bbb" text-anchor="end">${fmt(Math.round(max * f))}</text>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${grid}${line('s', '#c7d2fe')}${line('u', '#4f46e5')}${line('o', '#f97316')}${labels}</svg>
    <div class="legend"><span><i style="background:#4f46e5"></i>방문자</span><span><i style="background:#c7d2fe"></i>세션</span><span><i style="background:#f97316"></i>쇼핑몰 이동</span></div></div>`;
}
function render(d) {
  const t = d.tot, out = evc(d.ev, 'outbound_click'), view = evc(d.ev, 'view_item'), like = evc(d.ev, 'add_to_wishlist');
  const liveN = d.live.err ? '-' : (d.live[0]?.activeUsers || 0);
  const avg = t.activeUsers ? Math.round(t.userEngagementDuration / t.activeUsers) : 0;
  const kpi = (l, v, s = '', cls = '') => `<div class="kpi ${cls}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
  $('#app').innerHTML = `
  <div class="kpis">
    ${kpi('지금 접속 중', fmt(liveN), '최근 30분', 'live')}
    ${kpi('방문자', fmt(t.activeUsers), `신규 ${fmt(t.newUsers)}명`)}
    ${kpi('세션', fmt(t.sessions), `참여 세션 ${pct(t.engagedSessions, t.sessions)}`)}
    ${kpi('페이지 조회', fmt(t.screenPageViews), `평균 머문 시간 ${Math.floor(avg / 60)}분 ${avg % 60}초`)}
    ${kpi('쇼핑몰 이동', fmt(out.eventCount), `이동한 사람 ${fmt(out.totalUsers)}명 · 방문자의 ${pct(out.totalUsers, t.activeUsers)}`)}
    ${kpi('상품 열람', fmt(view.eventCount), `연 사람 ${fmt(view.totalUsers)}명`)}
    ${kpi('찜', fmt(like.eventCount), `찜한 사람 ${fmt(like.totalUsers)}명`)}
    ${kpi('검색', fmt(evc(d.ev, 'search').eventCount), `색 선택 ${fmt(evc(d.ev, 'select_color').eventCount)}번`)}
  </div>
  <div class="grid">
    <div class="card wide"><h2>일별 추이</h2>${lineChart(d.daily, d.dOut)}</div>
    <div class="card"><h2>어디로 많이 이동했나 <small>브랜드별 쇼핑몰 이동</small></h2>${bars(d.brands, 'customEvent:brand', 'eventCount')}</div>
    <div class="card"><h2>이동이 많은 상품</h2>${bars(d.outItems, 'customEvent:product_id', 'eventCount', { product: 1 })}</div>
    <div class="card"><h2>많이 본 상품 <small>상세 열람</small></h2>${bars(d.views, 'customEvent:product_id', 'eventCount', { product: 1 })}</div>
    <div class="card"><h2>찜 많은 상품</h2>${bars(d.likes, 'customEvent:product_id', 'eventCount', { product: 1 })}</div>
    <div class="card"><h2>많이 고른 색</h2>${bars(d.colors, 'customEvent:color', 'eventCount', { color: 1 })}</div>
    <div class="card"><h2>검색어</h2>${bars(d.terms, 'searchTerm', 'eventCount')}</div>
    <div class="card"><h2>필터 사용</h2>${bars(d.filters, 'customEvent:filter_type', 'eventCount', { label: (r) => `${r['customEvent:filter_type']} · ${r['customEvent:filter_value']}` })}</div>
    <div class="card"><h2>어디서 들어왔나 <small>소스 / 매체</small></h2>${bars(d.src, 'sessionSourceMedium', 'sessions', { label: (r) => r.sessionSourceMedium.replace('(direct) / (none)', '직접 입력·링크').replace(' / referral', ' (링크)').replace(' / organic', ' (검색)') })}</div>
    <div class="card"><h2>기기</h2>${bars(d.dev, 'deviceCategory', 'activeUsers', { label: (r) => DEV[r.deviceCategory] || r.deviceCategory })}</div>
    <div class="card"><h2>지역</h2>${bars(d.city, 'city', 'activeUsers')}</div>
    <div class="card"><h2>수모 vs 수영복 <small>상품 열람 기준</small></h2>${bars(d.kinds, 'customEvent:kind', 'eventCount', { label: (r) => (r['customEvent:kind'] === 'suit' ? '수영복' : '수모') })}</div>
    <div class="card"><h2>이동 버튼 위치</h2>${bars(d.place, 'customEvent:place', 'eventCount', { label: (r) => ({ detail: '상품 상세 버튼', seller: '다른 판매처', like: '찜 목록' }[r['customEvent:place']] || r['customEvent:place']) })}</div>
    <div class="card wide"><h2>전체 이벤트</h2>${bars(d.ev, 'eventName', 'eventCount', { label: (r) => `${EVT[r.eventName] || r.eventName} (${r.eventName})` })}</div>
  </div>
  <p class="note">GA4 속성 ${PROPERTY} 기준 · 오늘 데이터는 몇 시간 늦게 잡힐 수 있어요(지금 접속 중은 실시간). 내 맥(127.0.0.1)에서 본 건 집계에서 빠져요.<br>
  브랜드·상품·색 같은 항목은 2026-12-06에 새로 단 거라 그 전 데이터는 비어 있어요.</p>`;
}

/* ── 상품 이름 붙이기 (사이트 데이터) ── */
async function loadProducts() {
  for (const f of ['data/products.json', 'data/suits.json']) {
    try { const j = await (await fetch(f)).json(); (Array.isArray(j) ? j : j.products || []).forEach((p) => (PRODUCTS[p.id] = p)); } catch (e) {}
  }
}

/* ── 시작 ── */
document.addEventListener('click', (e) => {
  if (e.target.id === 'login') login();
  const rb = e.target.closest('[data-r]');
  if (rb) { range = rb.dataset.r; document.querySelectorAll('#range button').forEach((b) => b.classList.toggle('on', b === rb)); if (token) load(); }
  if (e.target.id === 'reload' && token) load();
});
loadProducts();
token = saved();
if (token) load(); else showLogin();
window.addEventListener('load', initClient);
