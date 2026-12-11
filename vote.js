/* 수꾸 「골라줘」: 수영복에 어울리는 수모 투표 (회원가입 없음, 24시간 뒤 삭제, 익명 통계만 남김)
   DB: SUKKU_DB.url 이 있으면 Supabase rpc, 없으면 로컬 서버(tools/serve.py → tools/vote_local.py) */
const SUKKU_DB = { url: 'https://rscoxrookkjyeslrybdj.supabase.co', key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJzY294cm9va2tqeWVzbHJ5YmRqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5NzE3MzcsImV4cCI6MjExMjU0NzczN30.kvKwaPt6q21pFdzbPq63nh5VW25HuFIsVMEtFfJ71Pw' }; // Supabase 프로젝트 URL, anon(public) key (공개해도 되는 키)
const VQ = ['이 수영복엔 어떤 수모?', '깔맞춤 vs 포인트, 뭐가 나아요?', '새 수모 하나만 고른다면?', '이 조합 어때요?'];
const UID_KEY = 'sukku_uid';
const UID = (() => {
  let u = localStorage.getItem(UID_KEY);
  if (!u || u.length < 16) { u = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(UID_KEY, u); }
  return u;
})();

async function rpc(name, args = {}) {
  let r;
  if (SUKKU_DB.url) {
    r = await fetch(`${SUKKU_DB.url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: SUKKU_DB.key, Authorization: 'Bearer ' + SUKKU_DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  } else if (LOCAL) {
    r = await fetch('api/rpc/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  } else throw new Error('투표 기능 준비 중이에요');
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && j.message) || '잠깐 문제가 생겼어요');
  return j;
}

const byId = (id) => CAPS.find((p) => p.id === id) || SUITS.find((p) => p.id === id);
const pct = (n, t) => (t ? Math.round((n * 100) / t) : 0);
function leftTime(iso) {
  const m = Math.max(0, Math.round((new Date(iso) - Date.now()) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}시간 남음` : `${m}분 남음`;
}
const img = (p, cls = '') => (p?.image ? `<img class="${cls}" loading="lazy" src="${esc(p.image)}" alt="" onerror="this.style.visibility='hidden'">` : '');
const swatch = (c, cls = 'vsw') => `<span class="${cls}" style="background:${bg(c) || '#ddd'}"></span>`;
function suitThumb(v, cls) {
  const s = suitOf(v.suit_id);
  return s ? `<div class="${cls}">${img(s)}</div>` : `<div class="${cls} only">${swatch(v.suit_color, 'vsw big')}<span>${esc(v.suit_color)} 수영복</span></div>`;
}

/* ───────── 목록 ───────── */
const VS = { sort: 'new' };
async function voteList() {
  const [list, stats] = await Promise.all([rpc('list_polls', { p_token: UID, p_sort: VS.sort, p_limit: 40 }), rpc('get_stats', {}).catch(() => null)]);
  VS.ids = list.map((x) => x.id);
  const top = (stats?.by_suit_color || []).slice(0, 6);
  return `<div class="vhead"><div><h1>골라줘</h1><p>수영복에 어울리는 수모, 한 표씩. 투표는 24시간 뒤 사라져요.</p></div></div>
    <div class="vrings">
      <a class="vring add" href="#/vote/new"><span><b>+</b></span><em>투표 올리기</em></a>
      ${list.map((x) => { const s = suitOf(x.suit_id); return `<a class="vring ${x.my_vote != null || x.mine ? 'seen' : ''}" href="#/vote/${x.id}"><span>${s ? img(s) : swatch(x.suit_color, 'vsw fill')}</span><em>${esc(x.suit_color)} 수영복</em></a>`; }).join('')}
    </div>
    ${stats && stats.votes ? `<a class="vstat-teaser" href="#/vote/stats"><b>지금까지 ${stats.votes.toLocaleString()}표</b><span>${top.map((x) => `${swatch(x.color)}${esc(x.color)}`).join(' ')}</span><em>수영복 색별 인기 수모 ›</em></a>` : ''}
    <div class="vtabs">${[['new', '최신순'], ['hot', '표 많은 순']].map(([k, t]) => `<button class="tg ${VS.sort === k ? 'on' : ''}" data-vsort="${k}">${t}</button>`).join('')}</div>
    ${list.length ? `<div class="vgrid">${list.map(pollCard).join('')}</div>` : `<div class="empty">아직 올라온 투표가 없어요. 첫 투표를 올려 보세요.</div>`}`;
}
function pollCard(v) {
  const total = v.counts.reduce((a, b) => a + b, 0), s = suitOf(v.suit_id);
  return `<a class="vcard2" href="#/vote/${v.id}">
    <div class="vc2-suit" style="${s ? '' : `background:${storyBg(v.suit_color)}`}">${s ? img(s) : `<span>${esc(v.suit_color)} 수영복</span>`}</div>
    <div class="vc2-caps n${v.cap_ids.length}">${v.cap_ids.map((id, i) => { const p = byId(id); return `<i>${p ? img(p) : swatch(v.cap_colors[i], 'vsw fill')}</i>`; }).join('')}</div>
    <b class="vc2-q">${esc(v.question)}</b>
    <div class="vc2-m">${total}표 · ${leftTime(v.expires_at)}${v.mine ? ' · 내 투표' : ''}</div></a>`;
}
const storyBg = (c) => { const h = HEX[c]; return !h || h === 'multi' ? 'linear-gradient(160deg,#833ab4,#fd1d1d,#fcb045)' : `linear-gradient(160deg,${h},${h}99 60%,#111)`; };

/* ───────── 상세 ───────── */
let CUR = null;
async function voteDetail(id) {
  if (!VS.ids) VS.ids = (await rpc('list_polls', { p_token: UID, p_sort: VS.sort, p_limit: 40 }).catch(() => [])).map((x) => x.id);
  CUR = await rpc('get_poll', { p_id: id, p_token: UID });
  if (!CUR) return `<div class="empty">끝났거나 없는 투표예요. 투표는 24시간 뒤 사라져요.<br><br><a class="vbtn" href="#/vote">다른 투표 보기</a></div>`;
  return detailHtml(CUR);
}
function detailHtml(v) {
  const total = v.counts.reduce((a, b) => a + b, 0);
  const show = v.my_vote != null || v.mine;
  const s = suitOf(v.suit_id);
  const max = Math.max(...v.counts);
  const ids = VS.ids || [], at = ids.indexOf(v.id);
  const spent = 1 - Math.max(0, new Date(v.expires_at) - Date.now()) / 864e5;
  return `<div class="vstory-wrap">
   ${at > 0 ? `<a class="vnav prev" href="#/vote/${ids[at - 1]}" aria-label="이전">‹</a>` : ''}
   <div class="vstory" style="background:${storyBg(v.suit_color)}">
    <div class="vs-sh"></div>
    <div class="vs-prog"><i style="width:${Math.round(spent * 100)}%"></i></div>
    <div class="vs-top"><span class="vs-av">수꾸</span><b>골라줘</b><em>${leftTime(v.expires_at)}</em>
      <button class="vs-more" data-vmenu aria-label="더보기">⋯</button><a class="vs-x" href="#/vote" aria-label="닫기">✕</a>
      <div class="vs-menu" hidden>${v.my_vote != null ? '<button data-vcancel>내 표 취소</button>' : ''}${v.mine ? '<button class="warn" data-vdel>투표 지우기</button>' : '<button data-vreport>신고</button>'}</div></div>
    <div class="vs-suitbox">${s ? `${img(s, 'vs-suitimg')}<a class="vs-suit" data-out="${esc(s.id)}" data-brand="${esc(s.brand)}" data-place="vote_suit" data-poll="${esc(v.id)}" href="${esc(out(s.url, 'vote'))}" target="_blank" rel="noopener">👙 ${esc(s.brand)} · ${esc(s.name)}</a>` : `<div class="vs-color">${swatch(v.suit_color, 'vsw big')}<b>${esc(v.suit_color)} 수영복</b></div>`}</div>
    <div class="vs-sticker">
      <div class="vs-q">${esc(v.question)}</div>
      <div class="vs-tiles n${v.cap_ids.length}">${v.cap_ids.map((cid, i) => {
        const p = byId(cid), n = v.counts[i], pc = pct(n, total);
        return `<div class="vs-tile ${v.my_vote === i ? 'mine' : ''} ${show && n === max && n > 0 ? 'best' : ''}">
          <button class="vs-tbtn" data-vote="${i}" aria-label="${esc(p?.name || v.cap_colors[i])}에 투표">${p ? img(p) : swatch(v.cap_colors[i], 'vsw fill')}
            ${v.my_vote === i ? '<span class="vs-me">내 선택</span>' : ''}
            ${show ? `<span class="vs-pc"><i style="height:${pc}%"></i><b>${pc}%</b></span>` : ''}</button>
          <div class="vs-cn">${p ? `<b>${esc(p.brand)}</b>${esc(capName(p.name))}` : `${esc(v.cap_colors[i])} 수모`}</div>
          ${p && show ? `<a class="vs-go" data-out="${esc(p.id)}" data-brand="${esc(p.brand)}" data-place="vote_cap" data-poll="${esc(v.id)}" href="${esc(out(p.url, 'vote'))}" target="_blank" rel="noopener" aria-label="${esc(p.brand)} 쇼핑몰에서 보기">↗</a>` : ''}
        </div>`; }).join('')}</div>
      <div class="vs-foot">${show ? `${total}명 참여 · 다시 누르면 바꿀 수 있어요` : '마음에 드는 수모를 누르면 결과가 보여요'}</div>
    </div>
    <div class="vs-bot"><button class="vs-send" data-vshare><svg viewBox="0 0 24 24" width="20" height="20"><path d="M22 3L9.5 13.5M22 3l-7 19-5.5-8.5L1 10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>친구한테 물어보기</button></div>
   </div>
   ${at >= 0 && at < ids.length - 1 ? `<a class="vnav next" href="#/vote/${ids[at + 1]}" aria-label="다음">›</a>` : ''}
  </div>`;
}
/* 수모 이름: [이월] 같은 머리말·괄호 정리 */
function capName(n) { return n.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(); }
/* 수영복은 상품 사진만 보여 줌. 모델 착용 사진이면 null → 색 카드로 */
function suitOf(id) { const s = id && byId(id); return s && s.photo_ok ? s : null; }
/* ───────── 만들기 ───────── */
const VB = { mode: 'item', suit: null, suitColor: '', sc: '', sq: '', sLimit: 24, caps: [], cc: '', cq: '', cLimit: 24, q: VQ[0], busy: false };
function suitPool() {
  let l = SUITS.filter((p) => !p.not_cap && p.image && p.photo_ok && p.gender === '여성' && !p.bikini); // 상품 사진만, 여성만 (남성·키즈·비키니 제외, 2026-12-11)
  if (VB.sc) l = l.filter((p) => inColor(p, VB.sc));
  if (VB.sq) { const w = VB.sq.toLowerCase(); l = l.filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(w)); }
  const day = new Date().toISOString().slice(0, 10);
  return mix(l.sort((a, b) => a.soldout - b.soldout || hash(a.id + day) - hash(b.id + day)));
}
function capPool() {
  let l = CAPS.filter((p) => !p.not_cap && !p.fashion && p.image);
  const c = VB.cc;
  if (c) l = l.filter((p) => inColor(p, c));
  if (VB.cq) { const w = VB.cq.toLowerCase(); l = l.filter((p) => (p.name + ' ' + p.brand).toLowerCase().includes(w)); }
  const day = new Date().toISOString().slice(0, 10);
  l.sort((a, b) => a.soldout - b.soldout || !!LIKES[b.id] - !!LIKES[a.id] || (c ? (b.main === c) - (a.main === c) : 0) || hash(a.id + day) - hash(b.id + day));
  const liked = l.filter((p) => LIKES[p.id]);
  return [...liked, ...mix(l.filter((p) => !LIKES[p.id]))];
}
const colorChips = (sel, attr, all = true) => `<div class="vchips">${all ? `<button class="chip ${!sel ? 'on' : ''}" ${attr}=""><i class="all"></i>전체</button>` : ''}${COLORS.map(([c]) => `<button class="chip ${sel === c ? 'on' : ''}" ${attr}="${c}"><i style="background:${bg(c)}"></i>${c}</button>`).join('')}</div>`;
function pickTile(p, on, attr) {
  return `<button class="vpick ${on ? 'on' : ''} ${p.soldout ? 'sold' : ''}" ${attr}="${esc(p.id)}">${img(p)}${LIKES[p.id] ? '<i class="vheart">♥</i>' : ''}<span>${esc(p.brand)}</span>${on ? '<b>✓</b>' : ''}</button>`;
}
function suitColorOf() { return VB.mode === 'color' ? VB.suitColor : VB.suit?.main || ''; }
function builderHtml() {
  const sc = suitColorOf(), ready = sc && VB.caps.length >= 2;
  const sp = suitPool(), cp = capPool();
  return `<div class="vnew"><a class="vback" href="#/vote">‹ 골라줘</a><h1>투표 올리기</h1>
  <section class="vstep"><h2><em>1</em>수영복</h2>
    <div class="vtabs">${[['item', '상품에서 고르기'], ['color', '색만 고르기']].map(([k, t]) => `<button class="tg ${VB.mode === k ? 'on' : ''}" data-vmode="${k}">${t}</button>`).join('')}</div>
    ${VB.mode === 'color'
      ? `<p class="vsub">내 수영복 색을 골라 주세요</p>${colorChips(VB.suitColor, 'data-vsuitcolor', false)}`
      : VB.suit
        ? `<div class="vsel">${img(VB.suit)}<div><b>${esc(VB.suit.brand)}</b><span>${esc(VB.suit.name)}</span><small>${swatch(VB.suit.main)}${esc(VB.suit.main)}</small></div><button class="vbtn ghost" data-vsuitclear>바꾸기</button></div>`
        : `<input class="vsearch" data-vsq placeholder="브랜드나 이름으로 수영복 찾기" value="${esc(VB.sq)}">${colorChips(VB.sc, 'data-vsc')}
           <div class="vpicks">${sp.slice(0, VB.sLimit).map((p) => pickTile(p, false, 'data-vsuit')).join('')}</div>
           ${sp.length > VB.sLimit ? `<button class="vbtn ghost wide" data-vmore="s">더 보기 (${(sp.length - VB.sLimit).toLocaleString()}개)</button>` : ''}`}
  </section>
  <section class="vstep ${sc ? '' : 'off'}"><h2><em>2</em>후보 수모 <small>2~4개 · 찜한 수모가 먼저 나와요</small></h2>
    <div class="vtray">${[0, 1, 2, 3].map((i) => { const p = VB.caps[i]; return p ? `<button class="vslot on" data-vcap="${esc(p.id)}">${img(p)}<b>×</b></button>` : `<div class="vslot">${i < 2 ? '필수' : '선택'}</div>`; }).join('')}</div>
    <input class="vsearch" data-vcq placeholder="브랜드나 이름으로 수모 찾기" value="${esc(VB.cq)}">${colorChips(VB.cc, 'data-vcc')}
    <div class="vpicks">${cp.slice(0, VB.cLimit).map((p) => pickTile(p, VB.caps.some((x) => x.id === p.id), 'data-vcap')).join('')}</div>
    ${cp.length > VB.cLimit ? `<button class="vbtn ghost wide" data-vmore="c">더 보기 (${(cp.length - VB.cLimit).toLocaleString()}개)</button>` : ''}
  </section>
  <section class="vstep ${sc ? '' : 'off'}"><h2><em>3</em>질문</h2>
    <div class="vqs">${VQ.map((q) => `<button class="tg ${VB.q === q ? 'on' : ''}" data-vq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
  </section>
  <div class="vsubmit"><button class="vbtn pri big" data-vcreate ${ready && !VB.busy ? '' : 'disabled'}>${ready ? '올리기 · 24시간 동안 투표 받아요' : !sc ? '수영복을 먼저 골라 주세요' : '수모를 2개 이상 골라 주세요'}</button>
    <p class="vd-note">이름이나 연락처는 안 받아요. 내가 올린 투표는 이 브라우저에서 언제든 지울 수 있어요.</p></div>
  </div>`;
}
function renderBuilder(keepFocus) {
  const f = document.activeElement, sel = f && (f.dataset.vsq !== undefined ? '[data-vsq]' : f.dataset.vcq !== undefined ? '[data-vcq]' : null), pos = f?.selectionStart;
  $('#view').innerHTML = builderHtml();
  if (keepFocus && sel) { const el = $(sel); el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
}
async function createPoll() {
  const sc = suitColorOf(); if (!sc || VB.caps.length < 2 || VB.busy) return;
  VB.busy = true; renderBuilder();
  try {
    const s = VB.mode === 'item' ? VB.suit : null;
    const v = await rpc('create_poll', {
      p_token: UID, p_question: VB.q, p_suit_id: s?.id || null, p_suit_color: sc, p_suit_type: s?.type || null, p_suit_pattern: s?.patterns?.[0] || null,
      p_cap_ids: VB.caps.map((p) => p.id), p_cap_colors: VB.caps.map((p) => p.main || '멀티'), p_cap_mats: VB.caps.map((p) => p.mat || null), p_cap_pats: VB.caps.map((p) => p.patterns?.[0] || null),
    });
    track('vote_create', { suit_color: sc, n_caps: VB.caps.length, product_id: VB.suit?.id || '', vote_mode: VB.mode, question: VB.q });
    Object.assign(VB, { suit: null, suitColor: '', caps: [], sq: '', cq: '', busy: false });
    location.hash = '/vote/' + v.id;
    setTimeout(() => toast('올렸어요. 링크를 복사해서 물어보세요'), 300);
  } catch (e) { VB.busy = false; renderBuilder(); toast(e.message); }
}

/* ───────── 통계 ───────── */
let STC = '';
async function voteStats() {
  const s = await rpc('get_stats', { p_suit_color: STC || null });
  const all = await rpc('get_stats', {});
  const t = s.votes || 0;
  return `<div class="vstats"><a class="vback" href="#/vote">‹ 골라줘</a>
    <h1>${STC ? esc(STC) + ' 수영복엔' : '수영복 색 전체'} 어떤 수모?</h1>
    <p class="vsub">끝난 투표까지 모은 익명 통계예요. 누가 어디에 투표했는지는 남기지 않아요. 지금 ${t.toLocaleString()}표.</p>
    <div class="vchips"><button class="chip ${!STC ? 'on' : ''}" data-stc=""><i class="all"></i>전체</button>${(all.by_suit_color || []).map((x) => `<button class="chip ${STC === x.color ? 'on' : ''}" data-stc="${esc(x.color)}"><i style="background:${bg(x.color)}"></i>${esc(x.color)} <small>${x.votes}</small></button>`).join('')}</div>
    ${t ? `<h2>수모 색</h2><div class="vbars">${s.by_cap_color.map((x) => `<div class="vbr">${swatch(x.color)}<span>${esc(x.color)}</span><div><i style="width:${pct(x.votes, t)}%;background:${bg(x.color)}"></i></div><b>${pct(x.votes, t)}%</b></div>`).join('')}</div>
    <h2>표 많이 받은 수모</h2><div class="vpicks">${s.top_caps.map((x) => { const p = byId(x.cap_id); return p ? `<a class="vpick" data-out="${esc(p.id)}" data-brand="${esc(p.brand)}" data-place="vote_stats" href="${esc(out(p.url, 'vote_stats'))}" target="_blank" rel="noopener">${img(p)}<span>${esc(p.brand)} · ${x.votes}표</span></a>` : ''; }).join('')}</div>`
      : '<div class="empty">아직 표가 없어요</div>'}
  </div>`;
}

/* ───────── 라우팅·이벤트 ───────── */
async function votePage(path) {
  const seq = (votePage.seq = (votePage.seq || 0) + 1);
  if (path === '/vote/new') { renderBuilder(); return; }
  try {
    const html = path === '/vote' || path === '/vote/' ? await voteList() : path === '/vote/stats' ? await voteStats() : await voteDetail(path.slice(6));
    if (seq === votePage.seq) $('#view').innerHTML = html;
  } catch (e) { if (seq === votePage.seq) $('#view').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}
async function voteAct(fn) {
  try { CUR = await fn(); $('#view').innerHTML = CUR ? detailHtml(CUR) : '<div class="empty">끝난 투표예요</div>'; }
  catch (e) { toast(e.message); }
}
document.addEventListener('click', async (e) => {
  if (!location.hash.startsWith('#/vote')) return;
  const t = e.target, d = (sel) => t.closest(sel);
  let el;
  if ((el = d('[data-vsort]'))) { VS.sort = el.dataset.vsort; votePage('/vote'); }
  else if ((el = d('[data-stc]'))) { STC = el.dataset.stc; votePage('/vote/stats'); }
  else if ((el = d('[data-vote]')) && CUR) {
    const i = +el.dataset.vote;
    track('vote_cast', { suit_color: CUR.suit_color, poll_id: CUR.id, product_id: CUR.cap_ids[i] || '', vote_idx: i, n_caps: CUR.cap_ids.length });
    voteAct(() => rpc('cast_vote', { p_id: CUR.id, p_token: UID, p_idx: i }));
  }
  else if (d('[data-vmenu]')) { const m = $('.vs-menu'); if (m) m.hidden = !m.hidden; }
  else if (d('[data-vcancel]') && CUR) voteAct(() => rpc('cancel_vote', { p_id: CUR.id, p_token: UID }));
  else if (d('[data-vdel]') && CUR) {
    if (!confirm('이 투표를 지울까요? 지우면 되돌릴 수 없어요.')) return;
    try { await rpc('delete_poll', { p_id: CUR.id, p_token: UID }); toast('지웠어요'); location.hash = '/vote'; } catch (er) { toast(er.message); }
  }
  else if (d('[data-vreport]') && CUR) {
    const r = prompt('신고 이유를 짧게 적어 주세요 (광고, 수영과 상관없음 등)'); if (r === null) return;
    try { await rpc('report_poll', { p_id: CUR.id, p_token: UID, p_reason: r }); toast('신고했어요. 3번 쌓이면 바로 숨겨져요'); } catch (er) { toast(er.message); }
  }
  else if (d('[data-vshare]') && CUR) {
    const url = location.origin + location.pathname + '#/vote/' + CUR.id, text = CUR.question + ' 골라줘!';
    track('vote_share', { poll_id: CUR.id, suit_color: CUR.suit_color, share_via: navigator.share && /Mobi/i.test(navigator.userAgent) ? 'share_sheet' : 'copy' });
    if (navigator.share && /Mobi/i.test(navigator.userAgent)) { navigator.share({ title: '수꾸 골라줘', text, url }).catch(() => {}); }
    else { try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요'); } catch { prompt('이 링크를 복사하세요', url); } }
  }
  // 만들기
  else if ((el = d('[data-vmode]'))) { VB.mode = el.dataset.vmode; renderBuilder(); }
  else if ((el = d('[data-vsuitcolor]'))) { VB.suitColor = el.dataset.vsuitcolor; if (!VB.cc) VB.cc = VB.suitColor; renderBuilder(); }
  else if ((el = d('[data-vsc]'))) { VB.sc = el.dataset.vsc; VB.sLimit = 24; renderBuilder(); }
  else if ((el = d('[data-vcc]'))) { VB.cc = el.dataset.vcc; VB.cLimit = 24; renderBuilder(); }
  else if ((el = d('[data-vsuit]'))) { VB.suit = byId(el.dataset.vsuit); if (VB.suit && !VB.cc) VB.cc = VB.suit.main === '멀티' ? '' : VB.suit.main; renderBuilder(); }
  else if (d('[data-vsuitclear]')) { VB.suit = null; renderBuilder(); }
  else if ((el = d('[data-vcap]'))) {
    const id = el.dataset.vcap, i = VB.caps.findIndex((p) => p.id === id);
    if (i >= 0) VB.caps.splice(i, 1); else if (VB.caps.length >= 4) toast('후보는 4개까지예요'); else VB.caps.push(byId(id));
    renderBuilder();
  }
  else if ((el = d('[data-vq]'))) { VB.q = el.dataset.vq; renderBuilder(); }
  else if ((el = d('[data-vmore]'))) { if (el.dataset.vmore === 's') VB.sLimit += 24; else VB.cLimit += 24; renderBuilder(); }
  else if (d('[data-vcreate]')) createPoll();
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.vsq !== undefined) { VB.sq = e.target.value; VB.sLimit = 24; renderBuilder(true); }
  if (e.target.dataset.vcq !== undefined) { VB.cq = e.target.value; VB.cLimit = 24; renderBuilder(true); }
});
