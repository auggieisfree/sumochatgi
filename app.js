
// ---- 유입 추적: 쇼핑몰 링크에 UTM, GA4 이벤트 ----
const LOCAL = ['127.0.0.1', 'localhost'].includes(location.hostname); // 내 맥에서만 검수 기능
if (!LOCAL) document.documentElement.classList.add('prod');
const GA_ID = 'G-PFFLKE1XQZ'; // GA4 측정 ID(G-XXXX)를 넣으면 켜져요
function out(url, where) {
  try {
    const u = new URL(url);
    u.searchParams.set('utm_source', 'sumochatgi');
    u.searchParams.set('utm_medium', 'referral');
    u.searchParams.set('utm_campaign', KIND === 'suit' ? 'suit' : 'cap');
    if (where) u.searchParams.set('utm_content', where);
    return u.toString();
  } catch (e) { return url; }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-out]');
  if (!a) return;
  track('outbound_click', { brand: a.dataset.brand || '', product_id: a.dataset.out, place: a.dataset.place || '', link_url: a.href.slice(0, 100), poll_id: a.dataset.poll || '', price: Number(a.dataset.price) || undefined });
});
/* 여정(journey): 이 탭에서 사용자가 지금까지 뭘 찾았고 어디서 눌렀는지. 모든 이벤트에 같이 실어 보냄 */
const JN = (() => { try { return JSON.parse(sessionStorage.getItem('sukku_j')) || {}; } catch { return {}; } })();
function jn(patch) { Object.assign(JN, patch); try { sessionStorage.setItem('sukku_j', JSON.stringify(JN)); } catch {} }
if (!JN.entry) jn({ entry: (location.hash.slice(1) || '/').split('?')[0].slice(0, 90), entry_ref: (document.referrer ? new URL(document.referrer).hostname : 'direct'), steps: 0 });
function ctx() {
  const f = typeof st !== 'undefined' ? [st.mat, st.type, st.pat, st.theme].filter(Boolean).join('|') : '';
  return {
    page_path: (() => { const p = (location.hash.slice(1) || '/').split('?')[0]; try { return decodeURIComponent(p).slice(0, 90); } catch { return p.slice(0, 90); } })(), // 지금 화면
    list_name: JN.list || '',            // 지금 보고 있는 목록 (home / color:주황 / search:주황 수모 / like / vote ...)
    ctx_search: JN.search || '',         // 이 방문에서 마지막 검색어
    ctx_color: JN.color || '',           // 이 방문에서 마지막으로 고른 색
    ctx_filters: f,                      // 켜진 필터 (소재|종류|무늬|테마)
    ctx_sort: typeof st !== 'undefined' ? st.sort : '',
    item_from: JN.from || '',            // 상품을 어디서 열었나 (list / hero / similar / like)
    item_pos: JN.pos ?? '',              // 목록 몇 번째였나 (1부터)
    entry_page: JN.entry || '', entry_ref: JN.entry_ref || '', step: JN.steps || 0,
  };
}
function track(name, params = {}) { jn({ steps: (JN.steps || 0) + 1 }); if (window.gtag) gtag('event', name, { kind: KIND, ...ctx(), ...params }); }
if (GA_ID && !LOCAL) {
  const g = document.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID; document.head.appendChild(g);
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date()); gtag('config', GA_ID);
}
// 수모찾기 v0.2 · 쇼핑몰형 화면 + 색 검수
const COLORS = [
  ['빨강', '#E5343A'], ['주황', '#FF8A3D'], ['노랑', '#FFD43B'], ['초록', '#3FB950'], ['하늘', '#7CC8F2'],
  ['파랑', '#2F6BE0'], ['남색', '#1E2A5A'], ['보라', '#8B5CF6'], ['분홍', '#F78FB3'], ['검정', '#111111'],
  ['흰색', '#FFFFFF'], ['회색', '#9AA0A6'], ['멀티', 'multi'],
];
const HEX = Object.fromEntries(COLORS);
const MULTI_BG = 'conic-gradient(#E5343A,#FFD43B,#3FB950,#2F6BE0,#8B5CF6,#E5343A)';
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'm']; // 검수 단축키 (화면설계서 AD-01)
const SYN = {
  빨강: ['빨강', '빨간', '레드', 'red', '와인'], 주황: ['주황', '오렌지', 'orange', '탠저린', '귤', '코랄'],
  노랑: ['노랑', '노란', '옐로우', 'yellow', '레몬', '머스타드'], 초록: ['초록', '녹색', '그린', 'green', '라임', '카키', '민트'],
  하늘: ['하늘', '스카이', 'sky', '라이트블루', '아쿠아'], 파랑: ['파랑', '파란', '블루', 'blue', '코발트'],
  남색: ['남색', '네이비', 'navy', '곤색'], 보라: ['보라', '퍼플', 'purple', '라벤더', '바이올렛'],
  분홍: ['분홍', '핑크', 'pink', '로즈'], 검정: ['검정', '검은', '블랙', 'black'],
  흰색: ['흰', '하양', '화이트', 'white', '아이보리'], 회색: ['회색', '그레이', 'gray', 'grey', '실버'],
  멀티: ['멀티', '패턴', '프린트', '무늬'],
};
const CONTACT = 'kangdugong.studio@gmail.com';
const MATS = ['실리콘', '메쉬', '스판', '코팅', '바이오']; // 브랜드 등록 신청 메일

// 찜: 이 기기 브라우저(localStorage)에만 저장. 로그인·서버 없음
const LIKE_KEY = 'sumo_likes_v1';
let LIKES = (() => { try { return JSON.parse(localStorage.getItem(LIKE_KEY)) || {}; } catch { return {}; } })();
const liked = (id) => !!LIKES[id];
function toggleLike(p) {
  if (LIKES[p.id]) delete LIKES[p.id];
  else LIKES[p.id] = { kind: KIND, name: p.name, brand: p.brand, image: p.image, price: p.price, url: p.url, at: Date.now() };
  localStorage.setItem(LIKE_KEY, JSON.stringify(LIKES));
  if (LIKES[p.id]) track('add_to_wishlist', { product_id: p.id, brand: p.brand, color: p.main || '', price: p.price || undefined });
  document.querySelectorAll(`[data-like="${CSS.escape(p.id)}"]`).forEach((b) => b.classList.toggle('on', liked(p.id)));
  updateLikeCount();
  toast(liked(p.id) ? '찜했어요' : '찜 해제했어요');
}
function updateLikeCount() { const n = Object.keys(LIKES).length; const el = document.querySelector('#likeN'); if (el) el.textContent = n ? n : ''; }
const HEART = '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8 3.6 4.5 7.1 4.5c2 0 3.4 1 4.9 2.8 1.5-1.8 2.9-2.8 4.9-2.8 3.5 0 5.6 3.5 4.4 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
let ALL = [], CAPS = [], SUITS = [], BR = {}, OV = {}, MAT = {}, AL = {};
let KIND = 'cap'; // 'cap' 수모 | 'suit' 수영복
const B = () => (KIND === 'suit' ? '/suit' : '');
const NOUN = () => (KIND === 'suit' ? '수영복' : '수모');
const TYPES = ['원피스', '반신', '투피스·비키니', '남성', '아동'];
// 무늬·테마: 상품명 키워드 + (무늬 단어가 없으면) 사진 색 비중으로 무지/무늬 구분
const PATTERNS = [
  ['단색', /솔리드|solid|무지|plain|베이직\s*(블랙|네이비|화이트)/i],
  ['플라워', /플라워|flower|floral|꽃|로즈|rose|데이지|daisy|튤립|tulip|블룸|bloom|블라썸|blossom|페탈|petal|가든|garden|해바라기|sunflower|피오니|peony|릴리|lily|들꽃/i],
  ['체크·깅엄', /체크|check|깅엄|gingham|타탄|tartan|플래드|plaid|격자/i],
  ['스트라이프', /스트라이프|stripe|줄무늬|보더/i],
  ['도트', /도트|dot|땡땡이|polka|물방울/i],
  ['애니멀', /레오파드|leopard|호피|지브라|zebra|얼룩말|치타|cheetah|파이톤|python|스네이크|snake|애니멀|animal|젖소/i],
  ['그라데이션·타이다이', /그라데이션|gradation|gradient|타이다이|tie\s*dye|옴브레|ombre|마블|marble|오로라|aurora|홀로그램|프리즘|prism/i],
  ['기하·추상', /기하|geometric|웨이브|wave|물결|추상|abstract|패치워크|patchwork|페이즐리|paisley|에스닉|ethnic|모자이크|카모|camo/i],
  ['그래픽·레터링', /레터링|lettering|로고|logo|그래픽|graphic|타이포|typo|문구/i],
  ['컬러블록', /컬러블록|color\s*block|배색|투톤|two\s*tone/i],
  ['캐릭터·일러스트', /캐릭터|일러스트|베티|betty|산리오|sanrio|키티|kitty|스누피|snoopy|디즈니|disney|무민|moomin|피카츄|포켓몬|짱구/i],
];
const THEMES = [
  ['크리스마스·겨울', /크리스마스|christmas|xmas|x-mas|홀리데이|holiday|산타|santa|루돌프|rudolph|크리스마스\s*트리|tree|snow|스노우|눈사람|눈꽃|겨울|winter|진저|ginger|노엘|noel|윈터/i],
  ['여름·트로피컬', /여름|summer|썸머|트로피컬|tropical|야자|palm|하와이|hawaii|알로하|aloha|비치|beach|선셋|sunset|서핑|surf|바캉스|선샤인|sunshine|하이비스커스|hibiscus/i],
  ['과일', /딸기|strawberry|체리|cherry|레몬|lemon|복숭아|수박|watermelon|멜론|melon|파인애플|pineapple|자몽|키위|kiwi|포도|grape|과일|fruit|귤|바나나|banana|블루베리|토마토|tomato|시트러스|citrus/i],
  ['바다·물고기', /바다|ocean|\bsea\b|고래|whale|돌고래|dolphin|상어|shark|거북|turtle|물고기|fish|피쉬|해파리|jellyfish|조개|shell|문어|octopus|크랩|crab|인어|mermaid|산호|coral|펭귄|penguin|오리|duck/i],
  ['하트·리본', /하트|heart|러브|love|리본|ribbon|발레|ballet|코케트|coquette/i],
  ['할로윈', /할로윈|halloween|호박|pumpkin|유령|ghost|해골|skull|박쥐/i],
];
const PAT_NAMES = [...PATTERNS.map((x) => x[0]), '무늬 있음'];
function tagItem(p) {
  const n = p.name;
  const hit = PATTERNS.filter(([, r]) => r.test(n)).map(([k]) => k);
  const top = (p.colors || [])[0] || [null, 0];
  if (!hit.length) hit.push(top[1] >= 80 && p.pred !== '멀티' && !p.pred_base ? '단색' : '무늬 있음');
  const al = AL[p.id] || {};
  p.patterns = al.pat?.length ? al.pat : hit;
  p.themes = [...new Set([...THEMES.filter(([, r]) => r.test(n)).map(([k]) => k), ...(al.theme || [])])];
  p.by_aside = !!AL[p.id];
}
const st = { small: false, sort: 'rec', limit: 40, mat: '', type: '', pat: '', theme: '' };
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const won = (n) => (n ? n.toLocaleString('ko-KR') + '원' : '');
const bg = (c) => (HEX[c] === 'multi' ? MULTI_BG : HEX[c]);
const isSmall = (p) => BR[p.brand]?.size === '소규모';
const share = (p, c) => (p.colors || []).find((x) => x[0] === c)?.[1] || 0;
const visible = () => ALL.filter((p) => !p.not_cap && !p.fashion); // 패션 수모는 지금 목록에서 숨김 (2026-12-11)

function autoCols(p) {
  // 자동 판정으로 이 수모가 들어가는 색 목록 (대표색 먼저)
  if (p.pred === '멀티') return ['멀티', ...(p.colors || []).filter((x) => x[1] >= 30).map((x) => x[0])];
  const set = [p.pred];
  for (const [c, v] of p.colors || []) if (v >= 30 && !set.includes(c)) set.push(c);
  for (const c of p.also || []) if (!set.includes(c)) set.push(c);
  if (p.pred_base && !set.includes(p.pred_base)) set.push(p.pred_base);
  return set;
}
function applyOv(p) {
  const o = OV[p.id] || {};
  p.main = p.pred; p.base = p.pred_base; p.not_cap = false; p.fashion = false; p.ok = false; p.fixed = false;
  p.auto = autoCols(p); p.cols = p.auto;
  if (o.not_cap) p.not_cap = true;
  if (o.fashion) p.fashion = true; // 패션 수모(귀덮개·보닛형). 나중에 필터로 따로 보여 줄 수 있게 분류만 해 둠 (2026-12-11)
  if (o.cols || o.main) { p.cols = o.cols || [o.main]; p.main = p.cols[0]; p.base = null; p.fixed = true; }
  if (o.ok) p.ok = true;
  p.mat = o.mat || MAT[p.id]?.m || AL[p.id]?.mat || null;
  p.mat_src = o.mat ? '검수' : MAT[p.id]?.m ? MAT[p.id].src : AL[p.id]?.mat ? 'Aside 1차 판정' : '';
}
function inColor(p, c) { return p.cols.includes(c); }
// 같은 브랜드 연속 최대 2개
function mix(list) {
  const out = [], rest = [...list];
  while (rest.length) {
    let i = rest.findIndex((p) => !(out.length >= 2 && out.at(-1).brand === p.brand && out.at(-2).brand === p.brand));
    out.push(rest.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return out;
}
function hash(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
function sortList(l, c) {
  l = [...l];
  if (st.small) l = l.filter(isSmall);
  if (KIND === 'cap' && st.mat) l = l.filter((p) => p.mat === st.mat);
  if (KIND === 'suit' && st.type) l = l.filter((p) => p.type === st.type);
  if (st.pat) l = l.filter((p) => p.patterns.includes(st.pat));
  if (st.theme) l = l.filter((p) => p.themes.includes(st.theme));
  const day = new Date().toISOString().slice(0, 10);
  if (st.sort === 'rec') { l.sort((a, b) => (c ? (b.main === c) - (a.main === c) : 0) || (isSmall(b) - isSmall(a)) || hash(a.id + day) - hash(b.id + day)); l = mix(l); }
  if (st.sort === 'share' && c) l.sort((a, b) => (b.main === c) - (a.main === c) || share(b, c) - share(a, c));
  if (st.sort === 'low') l.sort((a, b) => (a.price || 9e9) - (b.price || 9e9));
  if (st.sort === 'high') l.sort((a, b) => (b.price || 0) - (a.price || 0));
  l.sort((a, b) => a.soldout - b.soldout);
  return l;
}

function dots(p) {
  return `<div class="dots">${p.cols.slice(0, 4).map((c) => `<i style="background:${bg(c)}" title="${c}"></i>`).join('')}</div>`;
}
function card(p) {
  return `<button class="card ${p.soldout ? 'sold' : ''}" data-id="${esc(p.id)}">
    <div class="th"><img loading="lazy" src="${esc(p.image)}" alt="" onerror="this.remove()"><div class="fb">이미지는 쇼핑몰에서</div>${p.soldout ? '<span class="so">품절</span>' : ''}<span class="like ${liked(p.id) ? 'on' : ''}" data-like="${esc(p.id)}" role="button" aria-label="찜">${HEART}</span></div>
    <div class="c-b">${esc(p.brand)}</div>
    <div class="c-n">${esc(p.name)}</div><div class="c-p">${won(p.price)}</div><div class="c-f">${dots(p)}${KIND === 'suit' ? `<span class="mat">${p.type}${p.cut ? ' · ' + p.cut : ''}</span>` : p.mat ? `<span class="mat">${p.mat}</span>` : ''}</div>
  </button>`;
}
function chips(active) {
  $('#chips').innerHTML = `<a class="chip ${!active ? 'on' : ''}" href="#${B()}/"><i class="all"></i>전체</a>` +
    COLORS.map(([c]) => `<a class="chip ${active === c ? 'on' : ''}" href="#${B()}/c/${encodeURIComponent(c)}"><i style="background:${bg(c)}"></i>${c}</a>`).join('');
}
function heroPicks() {
  const want = KIND === 'suit' ? ['빨강', '노랑', '파랑', '분홍', '초록'] : ['노랑', '분홍', '파랑', '주황', '초록'];
  const used = new Set(), out = [];
  for (const c of want) {
    const cand = visible().filter((p) => p.image && !p.soldout && /수모|수영모|캡|cap/i.test(p.name) && p.cols[0] === c && share(p, c) >= 45 && !used.has(p.brand)).sort((a, b) => share(b, c) - share(a, c) || hash('h' + a.id) - hash('h' + b.id));
    if (cand[0]) { out.push(cand[0]); used.add(cand[0].brand); }
  }
  return out;
}
function hero() {
  const v = visible(), n = new Set(v.map((p) => p.brand)).size;
  return `<section class="hero">
    <div class="hero-t">
      <p class="hero-k">오늘의 수코디</p>
      <h2>수영복 샀으면<br>수모도 맞춰야 수코디 완성</h2>
    </div>
    <div class="hero-i">${heroPicks().map((p, i) => `<button class="card hero-p p${i}" data-id="${esc(p.id)}" aria-label="${esc(p.name)}"><img src="${esc(p.image)}" alt="" onerror="this.parentNode.remove()"></button>`).join('')}</div>
  </section>`;
}
function listPage(title, list, c, lead = '') {
  const l = sortList(list, c);
  const sorts = [['rec', '추천순'], ...(c ? [['share', '색 많이 든 순']] : []), ['low', '낮은 가격순'], ['high', '높은 가격순']];
  if (st.sort === 'share' && !c) st.sort = 'rec';
  return `<div class="bar"><h1>${esc(title)}<small>${l.length.toLocaleString()}개</small></h1>
    <div class="opts">
    <select class="tg" id="sort">${sorts.map(([k, t]) => `<option value="${k}" ${st.sort === k ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
    ${KIND === 'suit'
      ? `<div class="mats"><span>종류</span>${['', ...TYPES].map((m) => `<button class="tg ${st.type === m ? 'on' : ''}" data-type="${m}">${m || '전체'}</button>`).join('')}</div>`
      : `<div class="mats"><span>소재</span>${['', ...MATS].map((m) => `<button class="tg ${st.mat === m ? 'on' : ''}" data-mat="${m}">${m || '전체'}</button>`).join('')}</div>
    ${st.mat ? `<p class="lead">소재를 못 찾은 수모 ${list.filter((p) => !p.mat).length}개는 빠져 있어요${LOCAL ? ' · <a href="#/review?mode=mat" style="text-decoration:underline">소재 채우기</a>' : ''}</p>` : ''}`}
    <div class="mats"><span>무늬</span>${['', ...PAT_NAMES].map((m) => `<button class="tg ${st.pat === m ? 'on' : ''}" data-pat="${m}">${m || '전체'}</button>`).join('')}</div>
    <div class="mats"><span>테마</span>${['', ...THEMES.map((t) => t[0])].map((m) => `<button class="tg ${st.theme === m ? 'on' : ''}" data-theme="${m}">${m || '전체'}</button>`).join('')}</div>
    ${lead ? `<p class="lead">${lead}</p>` : ''}
    ${l.length ? `<div class="grid">${l.slice(0, st.limit).map(card).join('')}</div>${l.length > st.limit ? `<button class="more" data-more>더 보기 (${l.length - st.limit})</button>` : ''}` : '<div class="empty">조건에 맞는 수모가 아직 없어요</div>'}`;
}
function parseQuery(q) {
  q = q.trim().toLowerCase();
  const colors = Object.entries(SYN).filter(([, ws]) => ws.some((w) => q.includes(w))).map(([c]) => c);
  let rest = q;
  for (const ws of Object.values(SYN)) for (const w of ws) rest = rest.replaceAll(w, ' ');
  const mat = MATS.find((m) => rest.includes(m)) || (/매쉬|mesh/.test(rest) ? '메쉬' : /silicon/.test(rest) ? '실리콘' : '');
  if (mat) rest = rest.replace(mat, ' ');
  rest = rest.replace(/수모|수영모|캡|cap|색/g, ' ').trim();
  return { colors, mat, words: rest.split(/\s+/).filter(Boolean) };
}
function likesPage() {
  const ids = Object.entries(LIKES).sort((a, b) => b[1].at - a[1].at);
  const find = (id) => CAPS.find((x) => x.id === id) || SUITS.find((x) => x.id === id);
  const items = ids.map(([id, v]) => ({ id, v, p: find(id) }));
  const sec = (k, t) => {
    const l = items.filter((x) => x.v.kind === k);
    if (!l.length) return '';
    return `<h2 class="likes-h">${t} <small>${l.length}</small></h2><div class="grid">${l.map(({ id, v, p }) => p && !p.not_cap
      ? card(p).replace('class="card', `data-k="${k}" class="card`)
      : `<div class="card gone"><div class="th"><img src="${esc(v.image)}" alt="" onerror="this.remove()"><span class="so">목록에서 빠짐</span><span class="like on" data-like="${esc(id)}" role="button">${HEART}</span></div><div class="c-b">${esc(v.brand)}</div><div class="c-n">${esc(v.name)}</div><a class="c-p" href="${esc(out(v.url, 'like'))}" data-out="${esc(id)}" data-brand="${esc(v.brand)}" data-place="like" target="_blank" rel="noopener">쇼핑몰에서 확인 ↗</a></div>`).join('')}</div>`;
  };
  return `<div class="bar"><h1>찜<small>${ids.length}개</small></h1></div>
    <p class="lead">찜은 이 기기 브라우저에만 저장돼요. 다른 기기나 방문 기록을 지우면 사라져요.</p>
    ${ids.length ? sec('cap', '수모') + sec('suit', '수영복') : '<div class="empty">아직 찜한 게 없어요. 상품 사진의 하트를 눌러 보세요.</div>'}`;
}
/* 개인정보처리방침 (2026-12-10 초안). 공개 전 운영자 연락처·시행일 채우기 */
const PRIVACY_DATE = '2026년 12월 11일'; // 공개하는 날로 바꾸기
function privacy() {
  const mail = CONTACT ? `<a href="mailto:${CONTACT}">${CONTACT}</a>` : '<b>[운영자 이메일 — 공개 전 입력]</b>';
  return `<div class="about privacy"><h1>개인정보처리방침</h1>
  <p class="muted">수꾸(이하 "사이트")는 회원가입이 없고, 이름·전화번호·이메일 같은 개인정보를 직접 받지 않아요. 아래는 사이트를 쓰는 동안 자동으로 생기거나 기기에 저장되는 정보와, 그 처리 방법이에요.</p>
  <h2>1. 처리하는 정보와 목적</h2>
  <ul class="policy">
    <li><b>방문 통계 (Google 애널리틱스)</b>: 방문한 화면, 검색어, 고른 색·필터, 누른 상품과 쇼핑몰 링크, 방문 경로, 접속 기기·브라우저 종류, 대략적인 지역(국가·도시), 쿠키 식별값. 어떤 수모를 많이 찾고 누르는지 알아서 사이트를 고치는 데 써요. 사람을 알아볼 수 있는 정보(이름, IP 원본 등)는 받지 않아요.</li>
    <li><b>골라줘 투표</b>: 이 브라우저에서 만든 무작위 익명 번호를 한 번 더 암호화(해시)한 값, 올린 투표 내용(수영복·후보 수모·질문), 투표 선택, 신고 사유. 한 사람이 같은 투표에 여러 번 표를 넣지 못하게 하고, 내가 올린 투표를 지울 수 있게 하는 데 써요. 도배를 막으려고 접속 IP도 암호화(해시)한 값으로만 함께 저장하고, 원래 IP는 저장하지 않아요.</li>
    <li><b>기기에만 저장되는 정보</b>: 찜 목록, 골라줘 익명 번호, 이번 방문에서 본 화면 순서. 이 브라우저 안에만 저장되고 사이트 서버로 보내지 않아요(익명 번호는 해시한 값만 보내요).</li>
    <li><b>메일 문의</b>: 메일로 연락하시면 보낸 분의 이메일 주소와 내용. 답장과 요청 처리에만 써요.</li>
  </ul>
  <h2>2. 보관 기간</h2>
  <ul class="policy">
    <li>골라줘 투표와 표, 신고, IP 해시: 투표를 올린 뒤 <b>24시간이 지나면 자동으로 삭제</b>해요. 올린 사람이 언제든 직접 지울 수도 있어요.</li>
    <li>투표 통계: "빨간 수영복에 흰 수모 몇 표"처럼 누가·어느 투표인지 알 수 없는 합계만 계속 남겨요.</li>
    <li>방문 통계: Google 애널리틱스 보관 기간 설정(최대 14개월)에 따라 지워져요.</li>
    <li>메일 문의: 처리가 끝나고 1년 뒤 지워요.</li>
  </ul>
  <h2>3. 처리를 맡기거나 국외로 보내는 곳</h2>
  <ul class="policy">
    <li><b>Google LLC (미국)</b> — 방문 통계(Google 애널리틱스). 사이트를 볼 때 통계 정보가 Google 서버로 보내져요.</li>
    <li><b>Supabase Inc. (미국 법인, 서버 위치는 운영 시 지정)</b> — 골라줘 투표 저장.</li>
    <li><b>GitHub Inc. (미국)</b> — 사이트 파일 호스팅. 접속 기록이 GitHub 서버에 남을 수 있어요.</li>
  </ul>
  <p class="muted">이 밖에 개인정보를 다른 곳에 팔거나 넘기지 않아요.</p>
  <h2>4. 거부하는 방법</h2>
  <ul class="policy">
    <li>브라우저 설정에서 쿠키를 막거나, Google 애널리틱스 차단 부가기능을 쓰면 방문 통계가 수집되지 않아요. 사이트는 그대로 쓸 수 있어요.</li>
    <li>브라우저의 사이트 데이터를 지우면 찜 목록과 익명 번호도 지워져요.</li>
  </ul>
  <h2>5. 쇼핑몰로 넘어간 뒤</h2>
  <p>상품을 누르면 각 브랜드 쇼핑몰로 이동해요. 그 뒤의 구매·결제·회원 정보는 해당 쇼핑몰의 개인정보처리방침을 따르고, 수꾸는 받지 않아요. 쇼핑몰 링크에는 수꾸에서 왔다는 표시(utm 꼬리표)만 붙어요.</p>
  <h2>6. 만 14세 미만</h2>
  <p>나이를 묻지 않고, 아이를 알아볼 수 있는 정보도 받지 않아요.</p>
  <h2>7. 문의·요청</h2>
  <p>개인정보 관련 문의, 열람·삭제 요청은 ${mail} 로 보내 주세요. 받은 날로부터 10일 안에 처리해요. 개인정보 보호책임자: 수꾸 운영자.</p>
  <p class="muted">개인정보 침해 신고·상담: 개인정보침해신고센터(국번 없이 118, privacy.kisa.or.kr), 개인정보 분쟁조정위원회(1833-6972, kopico.go.kr)</p>
  <h2>8. 바뀌는 경우</h2>
  <p>내용이 바뀌면 이 페이지에 바뀐 날짜와 함께 알려요.</p>
  <p class="muted">시행일: ${PRIVACY_DATE}</p></div>`;
}
function about() {
  const brands = new Set(visible().map((p) => p.brand)).size;
  return `<div class="about"><h1>작은 브랜드 수모까지, 색으로.</h1>
  <p>자사몰을 운영하는 수영 브랜드 ${brands}곳의 ${KIND === 'suit' ? '수영복' : '수모'} ${visible().length.toLocaleString()}개를 색깔별로 모아 뒀어요. 상품을 누르면 그 브랜드 쇼핑몰로 이동해요. 가격·재고는 쇼핑몰 기준이에요.</p>
  <p class="muted">색은 상품 사진으로 자동 판정해서 가끔 틀릴 수 있어요.</p>
  <h2>어떻게 모았나요</h2>
  <ul class="policy">
    <li>각 브랜드 <b>자사 쇼핑몰의 공개 상품 페이지</b>에서 상품명·가격·사진 주소·상품 링크만 가져와요.</li>
    <li>쇼핑몰이 robots.txt로 허용한 곳만, 몰마다 1초 넘는 간격을 두고 천천히 가져와요. 로그인이나 차단 우회는 하지 않아요.</li>
    <li>사진은 이 사이트에 저장하거나 고치지 않고 쇼핑몰 원본을 그대로 보여 줘요. 모델이 입은 사진은 쓰지 않고 상품 사진만 써요. 공유할 때는 사진 없이 링크만 보내요. 상세 설명은 가져오지 않아요(소재 확인용으로 소재 칸만 읽어요).</li>
    <li>스마트스토어 상품은 자동으로 모으지 않아요. 브랜드가 허락한 상품만 직접 올려요.</li>
    <li>구매·결제·배송은 모두 각 브랜드 쇼핑몰에서 이뤄져요. 수꾸는 상품을 팔지 않고, 광고비나 판매 수수료도 받지 않아요. 순서도 돈으로 정하지 않아요.</li>
  </ul>
  <h2>출처</h2>
  <p class="muted">상품마다 원래 쇼핑몰 링크가 달려 있어요. 지금 모은 브랜드는 아래와 같아요.</p>
  <div class="srcs">${[...new Map(visible().map((p) => [p.brand, p.url])).entries()].sort((a, b) => a[0].localeCompare(b[0], 'ko')).map(([b, u]) => { try { return `<a href="${esc(new URL(u).origin)}" target="_blank" rel="noopener">${esc(b)}</a>`; } catch (e) { return esc(b); } }).join(' · ')}</div>
  <h2>빼 주세요 · 고쳐 주세요</h2>
  <p>브랜드에서 노출을 원하지 않으시면 아래 메일로 알려 주세요. <b>받은 날 바로</b> 목록과 수집 대상에서 빼요. 골라줘 투표에 쓰인 상품 사진도 함께 내려요. 색이나 정보가 틀렸을 때도 같은 곳으로 알려 주세요.</p>
  <p class="muted">쇼핑몰로 가는 링크에는 어디서 왔는지 알 수 있게 utm 꼬리표(utm_source=sumochatgi)를 달아요. 방문 통계는 Google 애널리틱스로 익명 집계하고, 찜은 이 기기 브라우저에만 저장돼요.</p>
  <h2>브랜드 담당자이신가요?</h2>
  <div class="box">스마트스토어나 인스타에서 수모를 파는 작은 브랜드도 올릴 수 있어요. 브랜드명, 판매 링크, 올려도 되는 수모(사진 사용 허락 포함)를 알려 주시면 허락받은 수모만 등록해요. 빼고 싶을 때도 같은 곳으로 말씀해 주세요. 받은 날 바로 빼요.<br><br>
  ${CONTACT ? `<a class="buy" href="mailto:${CONTACT}?subject=${encodeURIComponent('[수꾸] 브랜드 등록 신청')}">메일로 신청하기</a>` : '<span class="muted">신청 메일 주소 준비 중</span>'}</div></div>`;
}

let lastView = '';
function openSheet(id) {
  const p = ALL.find((x) => x.id === id);
  if (!p) return;
  if (lastView !== p.id) { lastView = p.id; track('view_item', { product_id: p.id, brand: p.brand, color: p.main || '', price: p.price || undefined, soldout: p.soldout ? 1 : 0 }); }
  const cs = p.fixed ? [[p.main, 100]] : (p.colors || []);
  const sim = [];
  for (const x of sortList(visible().filter((x) => x.main === p.main && x.brand !== p.brand && !x.soldout), p.main)) {
    if (!sim.some((y) => y.brand === x.brand)) sim.push(x);
    if (sim.length === 8) break;
  }
  $('#sheet').innerHTML = `<div class="sh"><button class="sh-x" data-close aria-label="닫기">✕</button>
    <div class="sh-body"><div class="sh-img"><img src="${esc(p.image)}" alt=""></div>
    <div class="sh-info">
      <div class="sh-b">${esc(p.brand)}</div>
      <div class="sh-n">${esc(p.name)}</div><div class="sh-p">${won(p.price)}</div>
      <div class="spec"><span>무늬</span><b>${p.patterns.join(' · ')}</b>${p.themes.length ? `<small>테마 ${p.themes.join(' · ')}</small>` : ''}</div>
      <div class="spec"><span>색 분류</span><b>${p.cols.join(' · ')}</b>${p.fixed ? '<small>검수함</small>' : ''}</div>
      ${KIND === 'suit' ? `<div class="spec"><span>종류</span><b>${p.type}${p.cut ? ' · ' + p.cut : ''}</b></div>` : `<div class="spec"><span>소재</span><b>${p.mat || '확인 안 됨'}</b>${p.mat_src && p.mat_src !== '상품명' ? `<small>${esc(p.mat_src)}</small>` : ''}</div>`}
      <div class="bars"><div class="sec-t">${p.base ? `${p.base} 바탕 · ${p.main} 그림` : `대표색 ${p.main}`}${p.fixed ? ' <span class="muted">(확인됨)</span>' : ''}</div>
        <div class="cbar">${cs.map(([c, v]) => `<span style="width:${v}%;background:${bg(c)}"></span>`).join('')}</div>
        <div class="legend">${cs.map(([c, v]) => `<span><i style="background:${bg(c)}"></i>${c} ${p.fixed ? '' : v + '%'}</span>`).join('')}</div>
        ${!p.fixed && p.low_confidence ? '<div class="note">사진으로 판정한 색이라 실제와 다를 수 있어요</div>' : ''}
      </div>
      <div class="buyrow"><button class="likebig ${liked(p.id) ? 'on' : ''}" data-like="${esc(p.id)}" aria-label="찜">${HEART}</button>
      <a class="buy ${p.soldout ? 'sold' : ''}" href="${esc(out(p.url, 'detail'))}" data-out="${esc(p.id)}" data-brand="${esc(p.brand)}" data-place="detail" data-price="${p.price || ''}" target="_blank" rel="noopener">${p.soldout ? '재입고 확인하러 가기' : esc(p.brand) + ' 쇼핑몰에서 보기'}</a></div>
      ${p.sellers?.length ? `<div class="sellers">다른 판매처: ${p.sellers.map((s) => `<a href="${esc(out(s.url, 'seller'))}" data-out="${esc(p.id)}" data-brand="${esc(s.brand)}" data-place="seller" target="_blank" rel="noopener">${esc(s.brand)}</a>`).join(', ')}</div>` : ''}
      <div class="meta">${esc((p.collected || '').replaceAll('-', '.'))} 확인 · 가격·재고는 쇼핑몰 기준</div>
      ${LOCAL ? `<a class="wrong" href="#${B()}/review?id=${encodeURIComponent(p.id)}">색이 달라요</a>` : (CONTACT ? `<a class="wrong" href="mailto:${CONTACT}?subject=${encodeURIComponent('[수꾸] 색이 달라요 ' + p.brand + ' ' + p.name)}">색이 달라요</a>` : '')}
    </div></div>
    ${sim.length ? `<div class="similar"><div class="sec-t">같은 ${p.main} · 다른 브랜드</div><div class="hs">${sim.map(card).join('')}</div></div>` : ''}
  </div>`;
  $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }

/* ───────── 색 검수 ───────── */
const rv = { mode: 'sample', c: '', cur: 0, list: [] };
function sample50() { return [...ALL].sort((a, b) => hash('s' + a.id) - hash('s' + b.id)).slice(0, 50); }
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function stateOf(p) {
  const o = OV[p.id]; if (!o) return '';
  if (o.not_cap) return 'no'; if (o.ok) return 'ok';
  if (o.cols || o.main) { const c = o.cols || [o.main]; return same(c, p.auto) ? 'ok' : 'fix'; }
  return '';
}
function reviewList() {
  if (rv.mode === 'sample') return sample50();
  if (rv.mode === 'low') return ALL.filter((p) => p.low_confidence && !stateOf(p));
  if (rv.mode === 'todo') return ALL.filter((p) => !stateOf(p));
  if (rv.mode === 'color') return ALL.filter((p) => p.pred === rv.c);
  if (rv.mode === 'done') return ALL.filter((p) => stateOf(p));
  if (rv.mode === 'mat') return ALL.filter((p) => !p.mat && !p.not_cap);
  if (rv.mode === 'aside') return ALL.filter((p) => p.by_aside);
  return ALL;
}
function reviewStats(list) {
  const s = { n: list.length, ok: 0, fix: 0, no: 0 };
  for (const p of list) { const k = stateOf(p); if (k) s[k]++; }
  s.done = s.ok + s.fix + s.no;
  s.acc = s.done ? Math.round((s.ok / s.done) * 100) : null;
  return s;
}
function rvCard(p, i) {
  const k = stateOf(p);
  const now = p.cols;
  return `<div class="rv ${k ? 'done-' + k : ''} ${i === rv.cur ? 'cur' : ''}" data-i="${i}" tabindex="-1">
    <div class="th"><img loading="lazy" src="${esc(p.image)}" alt=""></div>
    <div class="rv-p"><i style="background:${bg(p.pred)}"></i>${p.pred_base ? `${p.pred_base} 바탕 · ${p.pred} 그림` : p.pred}<small>${(p.colors || []).map((x) => x[0] + x[1]).join(' ')}</small></div>
    <div class="rv-n">${esc(p.brand)} · ${esc(p.name)}</div>
    <div class="rv-in">들어가는 색: <b>${p.cols.join(' · ')}</b></div>
    <div class="rv-in">무늬: ${p.patterns.join(' · ')}${p.themes.length ? ' · 테마: ' + p.themes.join(' · ') : ''}${p.by_aside ? ' <span class="ai">Aside 1차</span>' : ''}</div>
    <div class="rv-act"><button class="okb" data-act="ok">맞음 ⏎</button><button data-act="notcap">수모 아님 X</button>${k ? '<button data-act="clear">되돌리기 Z</button>' : ''}</div>
    <div class="rv-sw">${COLORS.map(([c], j) => `<button data-set="${c}" title="${c} (${KEYS[j]})" class="${now.includes(c) ? 'sel' : ''} ${now[0] === c ? 'pri' : ''}" style="background:${bg(c)}"><span>${KEYS[j].toUpperCase()}</span></button>`).join('')}</div>
    ${KIND === 'suit' ? `<div class="rv-in">종류: ${p.type}${p.cut ? ' · ' + p.cut : ''}</div>` : ''}
    <div class="rv-mat" ${KIND === 'suit' ? 'hidden' : ''}><span>소재</span>${MATS.map((m) => `<button data-setmat="${m}" class="${p.mat === m ? 'sel' : ''}">${m}</button>`).join('')}</div>
    <div class="rv-state">${KIND === 'suit' ? '' : p.mat ? `소재 ${p.mat} · ${esc(p.mat_src)}<br>` : '<span style="color:#c2410c">소재 확인 안 됨</span><br>'}${k === 'ok' ? '✓ 맞음' : k === 'fix' ? `고침: ${p.auto.join('·')} → ${p.cols.join('·')}` : k === 'no' ? '수모 아님 (목록에서 숨김)' : ''}</div>
  </div>`;
}
function statsHtml() {
  const s = reviewStats(rv.mode === 'sample' && !rv.one ? rv.list : ALL);
  return `<div class="rv-top">
      <div class="rv-stat"><b>${s.done}<span style="font-size:14px;color:#999"> / ${s.n}</span></b><span>${rv.mode === 'sample' && !rv.one ? '표본 중 검수함' : '전체 중 검수함'}</span></div>
      <div class="rv-stat"><b>${s.ok}</b><span>맞음</span></div>
      <div class="rv-stat"><b>${s.fix}</b><span>색 고침</span></div>
      <div class="rv-stat"><b>${s.no}</b><span>수모 아님</span></div>
      <div class="rv-stat"><b>${s.acc === null ? '–' : s.acc + '%'}</b><span>정확도 (맞음 ÷ 검수함)</span></div>
    </div>`;
}
function reviewPage(params) {
  if (params.get('mode')) rv.mode = params.get('mode');
  if (params.get('c')) rv.c = params.get('c');
  const one = params.get('id');
  rv.list = one ? ALL.filter((p) => p.id === one) : reviewList();
  if (rv.cur >= rv.list.length) rv.cur = 0;
  rv.one = one;
  const modes = [['sample', '표본 50개'], ['low', '확신 낮은 것'], ['todo', '안 본 것 전체'], ['done', '검수한 것'], ...(KIND === 'cap' ? [['mat', '소재 미확인']] : []), ['aside', 'Aside 1차 판정']];
  return `<div class="bar"><h1>색 검수<small>${one ? '상품 1개' : modes.find((m) => m[0] === rv.mode)?.[1] || rv.c + ' 판정'}</small></h1>
    <div class="opts">${modes.map(([k, t]) => `<a class="tg ${rv.mode === k && !one ? 'on' : ''}" href="#${B()}/review?mode=${k}">${t}</a>`).join('')}
    <select class="tg" id="rvc"><option value="">색별로 보기</option>${COLORS.map(([c]) => `<option ${rv.mode === 'color' && rv.c === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div></div>
    ${statsHtml()}
    <p class="rv-help">사진을 보고 <b>들어가는 색</b>이 맞으면 <b>맞음</b>, 아니면 색 동그라미로 넣고 빼세요. 한 수모가 여러 색에 들어갈 수 있어요(두꺼운 테두리 = 대표색, 먼저 고른 색). 바로 저장되고 쇼핑 화면에도 반영돼요.
    키보드: ⏎ 맞음 · 1~9, 0, -, = 색 (빨강→회색 순) · M 멀티 · X 수모 아님 · Z 되돌리기 · ←→ 이동.
    <br>표본 50개는 매번 같은 상품이라, 다 보고 나면 "정확도"가 기획서 기준(50개 중 45개)과 바로 비교돼요.</p>
    ${rv.list.length ? `<div class="rv-grid">${rv.list.map(rvCard).join('')}</div>` : '<div class="empty">볼 게 없어요</div>'}`;
}
async function save(p, action, main) {
  const prev = OV[p.id];
  const keep = prev?.mat ? { mat: prev.mat } : {};
  if (action === 'clear') { if (prev?.mat) OV[p.id] = keep; else delete OV[p.id]; }
  else if (action === 'ok') OV[p.id] = { ...keep, ok: true };
  else if (action === 'notcap') OV[p.id] = { ...keep, not_cap: true };
  else {
    // 색 동그라미 = 그 색 넣기/빼기 (첫 번째가 대표색). 자동 판정과 같아지면 '맞음'
    let cols = [...p.cols];
    cols = cols.includes(main) ? cols.filter((c) => c !== main) : [...cols, main];
    if (!cols.length) cols = [main];
    OV[p.id] = same(cols, p.auto) ? { ...keep, ok: true } : { ...keep, cols, main: cols[0], fixed: true };
  }
  applyOv(p);
  try {
    const body = { id: p.id, action: OV[p.id]?.ok ? 'ok' : action === 'color' ? 'color' : action, cols: OV[p.id]?.cols };
    const r = await fetch('api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw 0;
  } catch {
    if (prev) OV[p.id] = prev; else delete OV[p.id];
    applyOv(p);
    toast('저장 안 됨 · tools/serve.py 로 띄워야 저장돼요');
    return false;
  }
  return true;
}
async function saveMat(i, m) {
  const p = rv.list[i]; if (!p) return;
  const prev = OV[p.id] ? { ...OV[p.id] } : null;
  const val = p.mat === m && p.mat_src === '검수' ? '' : m;
  OV[p.id] = { ...(OV[p.id] || {}) }; if (val) OV[p.id].mat = val; else delete OV[p.id].mat;
  if (!Object.keys(OV[p.id]).length) delete OV[p.id];
  applyOv(p);
  try { const r = await fetch('api/review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: p.id, action: 'mat', mat: val }) }); if (!r.ok) throw 0; }
  catch { if (prev) OV[p.id] = prev; else delete OV[p.id]; applyOv(p); toast('저장 안 됨 · tools/serve.py 로 띄워야 저장돼요'); }
  rerenderCard(i);
}
function rerenderCard(i) {
  const el = document.querySelector(`.rv[data-i="${i}"]`);
  if (el) el.outerHTML = rvCard(rv.list[i], i);
  document.querySelectorAll('.rv').forEach((e) => e.classList.toggle('cur', +e.dataset.i === rv.cur));
  const top = document.querySelector('.rv-top');
  if (top) { const t = document.createElement('div'); t.innerHTML = statsHtml(); top.replaceWith(t.firstElementChild); }
}
async function act(i, action, main) {
  const p = rv.list[i]; if (!p) return;
  if (await save(p, action, main)) {
    rerenderCard(i);
    if ((action === 'ok' || action === 'notcap') && i === rv.cur && rv.cur < rv.list.length - 1) { rv.cur++; rerenderCard(rv.cur); scrollCur(); }
  }
}
function scrollCur() { document.querySelector('.rv.cur')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); }

/* ───────── 라우팅 ───────── */
let lastRoute = '', lastSearch = '';
function route() {
  const h = decodeURIComponent(location.hash.slice(1) || '/');
  let [path, qs] = h.split('?');
  if (path.startsWith('/suit')) { location.replace('#/'); return; } // 수영복 탭 숨김(2026-12-08)
  const kind = path.startsWith('/suit') ? 'suit' : 'cap';
  if (kind === 'suit') path = path.slice(5) || '/';
  if (kind !== KIND) { KIND = kind; ALL = KIND === 'suit' ? SUITS : CAPS; st.mat = ''; st.type = ''; st.pat = ''; st.theme = ''; rv.cur = 0; }
  document.querySelectorAll('.kind a').forEach((a) => a.classList.toggle('on', a.dataset.k === KIND));
  $('#q').placeholder = KIND === 'suit' ? '색이나 브랜드로 수영복 찾기' : '색이나 브랜드로 수모 찾기';
  const params = new URLSearchParams(qs || '');
  document.body.classList.toggle('vote-mode', path.startsWith('/vote'));
  document.querySelectorAll('.hd-vote').forEach((x) => x.classList.toggle('on', path.startsWith('/vote')));
  if (path.startsWith('/vote')) { // 골라줘 (vote.js)
    jn({ list: 'vote' });
    if (KIND + path !== lastRoute) { lastRoute = KIND + path; track('page_vote', { path }); }
    $('#heroSlot').innerHTML = ''; closeSheet(); window.scrollTo(0, 0);
    if (path !== '/vote/new') $('#view').innerHTML = '<div class="empty">불러오는 중</div>';
    setChipTop(); votePage(path); return;
  }
  let html, active = '';
  const pv = KIND + path + (params.get('q') || '');
  if (pv !== lastRoute) {
    lastRoute = pv;
    const c0 = path.startsWith('/c/') ? decodeURIComponent(path.slice(3)) : '';
    if (c0) { jn({ color: c0, list: 'color:' + c0 }); track('select_color', { color: c0 }); }
    else if (path === '/') jn({ list: 'home' });
    else if (path === '/like' || path === '/likes') jn({ list: 'like' });
    else if (path !== '/search') jn({ list: path.slice(1, 40) });
  }
  if (path.startsWith('/c/')) { active = path.slice(3); html = listPage(active + ' ' + NOUN(), visible().filter((p) => inColor(p, active)), active); }
  else if (path === '/search') {
    const q = params.get('q') || ''; $('#q').value = q;
    if (q && lastSearch !== KIND + q) { lastSearch = KIND + q; jn({ search: q, list: 'search:' + q.slice(0, 40) }); track('search', { search_term: q }); }
    const { colors, mat, words } = parseQuery(q);
    const th = THEMES.filter(([, r]) => r.test(q)).map(([k]) => k), pt = PATTERNS.filter(([, r]) => r.test(q)).map(([k]) => k);
    let l = visible().filter((p) => colors.every((c) => inColor(p, c)) && (!mat || p.mat === mat));
    if (th.length || pt.length) { const byTag = l.filter((p) => th.every((t) => p.themes.includes(t)) && pt.every((t) => p.patterns.includes(t))); if (byTag.length) { l = byTag; words.length = 0; } }
    if (words.length) l = l.filter((p) => words.every((w) => (p.name + ' ' + p.brand).toLowerCase().includes(w)));
    html = listPage(`'${q}' 검색 결과`, l, colors[0], colors.length ? `색: ${colors.join(', ')}${words.length ? ' · 단어: ' + words.join(' ') : ''}` : '');
  }
  else if (path === '/about') html = about();
  else if (path === '/privacy') html = privacy();
  else if (path === '/likes') html = likesPage();
  else if (path === '/review' && LOCAL) html = reviewPage(params);
  else html = listPage('전체 ' + NOUN(), visible(), '', KIND === 'suit' ? '수영복은 모델 착용 사진이 많아서 색 판정이 수모보다 덜 정확해요.' : '');
  chips(active);
  const home = !['/about', '/privacy', '/likes', '/review'].includes(path); // 검색·색 결과에도 배너 (2026-12-08)
  $('#heroSlot').innerHTML = home ? hero() : '';
  $('#view').innerHTML = html;
  setChipTop();
  if (params.get('item')) openSheet(params.get('item')); else closeSheet();
}

document.addEventListener('click', (e) => {
  const rvEl = e.target.closest('.rv');
  if (rvEl) {
    const i = +rvEl.dataset.i; rv.cur = i;
    const a = e.target.closest('[data-act]'), s = e.target.closest('[data-set]');
    const sm = e.target.closest('[data-setmat]');
    if (a) act(i, a.dataset.act); else if (s) act(i, 'color', s.dataset.set); else if (sm) saveMat(i, sm.dataset.setmat); else rerenderCard(i);
    return;
  }
  const lk = e.target.closest('[data-like]');
  if (lk) {
    e.preventDefault(); e.stopPropagation();
    const id = lk.dataset.like;
    const p = CAPS.find((x) => x.id === id) || SUITS.find((x) => x.id === id);
    if (p) { const k0 = KIND; KIND = CAPS.includes(p) ? 'cap' : 'suit'; toggleLike(p); KIND = k0; }
    else { delete LIKES[id]; localStorage.setItem(LIKE_KEY, JSON.stringify(LIKES)); updateLikeCount(); route(); }
    return;
  }
  const c = e.target.closest('.card');
  if (c && c.classList.contains('gone')) return;
  if (c && c.dataset.k && c.dataset.k !== KIND) { location.hash = (c.dataset.k === 'suit' ? '/suit' : '') + '/?item=' + c.dataset.id; return; }
  if (c) {
    const grid = c.parentElement, pos = grid ? [...grid.querySelectorAll(':scope > .card')].indexOf(c) + 1 : 0;
    const from = c.classList.contains('hero-p') ? 'hero' : c.closest('.similar') ? 'similar' : (JN.list === 'like' ? 'like' : 'list');
    jn({ from, pos });
    track('select_item', { product_id: c.dataset.id, item_from: from, item_pos: pos });
  }
  if (c) { const [path, qs] = (location.hash.slice(1) || '/').split('?'); const ps = new URLSearchParams(qs || ''); ps.set('item', c.dataset.id); location.hash = path + '?' + ps; return; }
  if (e.target.closest('[data-close]') || e.target.id === 'sheet') { const [path, qs] = (location.hash.slice(1) || '/').split('?'); const ps = new URLSearchParams(qs || ''); ps.delete('item'); location.hash = path + (ps.toString() ? '?' + ps : ''); return; }
  if (e.target.closest('[data-small]')) { st.small = !st.small; if (st.small) track('use_filter', { filter_type: '작은 브랜드만', filter_value: 'on' }); st.limit = 40; route(); return; }
  const mb = e.target.closest('[data-mat]'); if (mb) { st.mat = mb.dataset.mat; if (st.mat) track('use_filter', { filter_type: '소재', filter_value: st.mat }); st.limit = 40; route(); return; }
  const tb = e.target.closest('[data-type]'); if (tb) { st.type = tb.dataset.type; if (st.type) track('use_filter', { filter_type: '종류', filter_value: st.type }); st.limit = 40; route(); return; }
  const pb = e.target.closest('[data-pat]'); if (pb) { st.pat = pb.dataset.pat; if (st.pat) track('use_filter', { filter_type: '무늬', filter_value: st.pat }); st.limit = 40; route(); return; }
  const thb = e.target.closest('[data-theme]'); if (thb) { st.theme = thb.dataset.theme; if (st.theme) track('use_filter', { filter_type: '테마', filter_value: st.theme }); st.limit = 40; route(); return; }
  if (e.target.closest('[data-more]')) { st.limit += 40; route(); }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'sort') { st.sort = e.target.value; track('use_filter', { filter_type: '정렬', filter_value: st.sort }); st.limit = 40; route(); }
  if (e.target.id === 'rvc') { location.hash = B() + (e.target.value ? '/review?mode=color&c=' + encodeURIComponent(e.target.value) : '/review?mode=sample'); }
});
document.addEventListener('submit', (e) => { if (e.target.id === 'sf') { e.preventDefault(); const q = e.target.q.value.trim(); if (q) location.hash = B() + '/search?q=' + encodeURIComponent(q); } });
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#/review') || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase();
  if (k === 'enter') { e.preventDefault(); act(rv.cur, 'ok'); }
  else if (k === 'x') act(rv.cur, 'notcap');
  else if (k === 'z') act(rv.cur, 'clear');
  else if (k === 'arrowright') { rv.cur = Math.min(rv.cur + 1, rv.list.length - 1); rerenderCard(rv.cur); scrollCur(); }
  else if (k === 'arrowleft') { rv.cur = Math.max(rv.cur - 1, 0); rerenderCard(rv.cur); scrollCur(); }
  else if (KEYS.includes(k)) act(rv.cur, 'color', COLORS[KEYS.indexOf(k)][0]);
});
window.addEventListener('hashchange', () => { st.limit = location.hash.includes('item=') ? st.limit : 40; route(); });

Promise.all([
  fetch('data/products.json', { cache: 'no-store' }).then((r) => r.json()),
  fetch('data/suits.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).catch(() => []),
  fetch('data/brands.json', { cache: 'no-store' }).then((r) => r.json()).catch(() => []),
  fetch('data/overrides.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  fetch('data/materials.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  fetch('data/aside_labels.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
  fetch('data/suit_photo.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
]).then(([p, su, b, o, m, al, sp]) => {
  OV = o; MAT = m; AL = al; BR = Object.fromEntries(b.map((x) => [x.brand, x]));
  const prep = (arr) => arr.map((x) => ({ ...x, pred: x.pred || x.main, pred_base: x.pred_base !== undefined ? x.pred_base : x.base }));
  CAPS = prep(p); SUITS = prep(su).map((x) => ({ ...x, photo_ok: !!(sp[x.id] && sp[x.id].model === false) }));
  CAPS.forEach(applyOv); SUITS.forEach(applyOv);
  CAPS.forEach(tagItem); SUITS.forEach(tagItem);
  ALL = CAPS;
  const last = ALL.map((x) => x.collected).sort().at(-1);
  $('#updated').textContent = last ? `마지막 확인 ${last.replaceAll('-', '.')} · 가격·재고는 각 쇼핑몰 기준` : '';
  updateLikeCount();
  route();
}).catch(() => { $('#view').innerHTML = '<div class="empty">목록을 못 불러왔어요</div>'; });

function setChipTop() { document.documentElement.style.setProperty('--hdh', document.querySelector('.hd').offsetHeight + 'px'); }
window.addEventListener('resize', setChipTop);
