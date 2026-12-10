/* =====================================================================
 * SentiLab 공용 다국어(i18n) 스크립트 — 한국어(ko) / English(en) / 日本語(ja)
 *
 * 사용법
 *  1) HTML의 기본 텍스트는 한국어로 작성하고, 번역할 요소에 data-i18n="키" 를 붙입니다.
 *     (요소의 innerHTML 이 통째로 교체되므로 <b>, <br> 등 태그도 번역문에 포함하세요)
 *  2) 속성 번역: data-i18n-attr="aria-label:키; title:키"
 *  3) 정책 링크: data-policy 속성이 있는 <a> 는 현재 언어 섹션(#ko/#en/#jp)으로 연결됩니다.
 *  4) 이 스크립트보다 먼저 window.I18N = { ko:{…}, en:{…}, ja:{…} } 를 정의합니다.
 *     "meta.title", "meta.desc" 키는 <title> 과 meta description 에 적용됩니다.
 *     ko 에는 HTML 에 없는 값(배열 등)만 넣으면 되고, 나머지는 HTML 에서 자동으로 읽어옵니다.
 *  5) 언어 전환 버튼: <div class="lang-switch"></div> 를 두면 자동으로 채워집니다.
 *
 * 언어 결정 순서: URL ?lang= → 저장된 선택(localStorage) → 한국어
 *  - 브라우저 언어로 자동 전환하지 않습니다. 검색엔진(Googlebot)은 영어 환경으로 렌더링하므로
 *    자동 전환하면 한국어 페이지가 영어로 색인될 수 있습니다.
 *  - canonical 은 주소의 ?lang= 에 맞춰 자동으로 바뀝니다 (예: /?lang=en → canonical /?lang=en).
 * ===================================================================== */
(function () {
  const LANGS = ["ko", "en", "ja"];
  const LABELS = { ko: "KO", en: "EN", ja: "JA" };
  const NAMES = { ko: "한국어", en: "English", ja: "日本語" };
  const POLICY_HASH = { ko: "ko", en: "en", ja: "jp" }; // 정책 페이지의 섹션 id
  const D = window.I18N || {};
  LANGS.forEach(l => (D[l] = D[l] || {}));

  /* 한국어 기본값은 HTML 에서 수집 */
  const ko = {};
  document.querySelectorAll("[data-i18n]").forEach(el => (ko[el.dataset.i18n] = el.innerHTML));
  document.querySelectorAll("[data-i18n-attr]").forEach(el =>
    parseAttr(el).forEach(([attr, key]) => (ko[key] = el.getAttribute(attr) || ""))
  );
  ko["meta.title"] = document.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) ko["meta.desc"] = metaDesc.content;
  D.ko = Object.assign(ko, D.ko);

  function parseAttr(el) {
    return el.dataset.i18nAttr.split(";").map(s => s.split(":").map(x => x.trim())).filter(p => p[0] && p[1]);
  }

  function detect() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    try { const s = localStorage.getItem("lang"); if (LANGS.includes(s)) return s; } catch {}
    return "ko";
  }

  /* canonical: 주소에 ?lang=en|ja 가 있으면 그 주소를, 아니면 기본(한국어) 주소를 가리킵니다 */
  const canon = document.querySelector('link[rel="canonical"]');
  const canonBase = canon ? canon.getAttribute("href").split("?")[0] : "";
  function syncCanonical() {
    if (!canon) return;
    const q = new URLSearchParams(location.search).get("lang");
    canon.setAttribute("href", canonBase + (q && q !== "ko" && LANGS.includes(q) ? "?lang=" + q : ""));
  }

  const listeners = [];
  const api = {
    lang: "ko",
    t(key) { const v = D[api.lang][key]; return v !== undefined ? v : D.ko[key]; },
    policyHash() { return "#" + POLICY_HASH[api.lang]; },
    onChange(fn) { listeners.push(fn); },
    set(lang, save) {
      if (!LANGS.includes(lang)) lang = "ko";
      api.lang = lang;
      document.documentElement.lang = lang;
      document.querySelectorAll("[data-i18n]").forEach(el => {
        const v = api.t(el.dataset.i18n);
        if (v !== undefined && el.innerHTML !== v) el.innerHTML = v;
      });
      document.querySelectorAll("[data-i18n-attr]").forEach(el =>
        parseAttr(el).forEach(([attr, key]) => { const v = api.t(key); if (v !== undefined) el.setAttribute(attr, v); })
      );
      document.title = api.t("meta.title");
      if (metaDesc) metaDesc.content = api.t("meta.desc");
      document.querySelectorAll("a[data-policy]").forEach(a => (a.href = a.getAttribute("href").split("#")[0] + api.policyHash()));
      document.querySelectorAll(".lang-switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
      if (save) {
        try { localStorage.setItem("lang", lang); } catch {}
        const u = new URL(location.href);
        if (u.searchParams.has("lang")) { u.searchParams.set("lang", lang); history.replaceState(null, "", u); }
      }
      syncCanonical();
      listeners.forEach(fn => fn(lang));
    }
  };
  window.i18n = api;

  /* 언어 전환 버튼 */
  const style = document.createElement("style");
  style.textContent = `
    .lang-switch { display: inline-flex; padding: 3px; gap: 2px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); }
    .lang-switch button { border: 0; background: transparent; color: var(--muted); font: inherit; font-size: 12px; font-weight: 700; letter-spacing: .04em; padding: 6px 10px; border-radius: 999px; cursor: pointer; transition: .2s; }
    .lang-switch button:hover { color: var(--text); }
    .lang-switch button[aria-pressed="true"] { background: var(--grad); color: #fff; }`;
  document.head.appendChild(style);
  document.querySelectorAll(".lang-switch").forEach(box => {
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Language");
    box.innerHTML = LANGS.map(l => `<button type="button" data-lang="${l}" lang="${l}" title="${NAMES[l]}">${LABELS[l]}</button>`).join("");
    box.addEventListener("click", e => { const b = e.target.closest("button[data-lang]"); if (b) api.set(b.dataset.lang, true); });
  });

  const initial = detect();
  api.set(initial, false);
  /* ?lang= 링크로 들어온 경우, 다른 페이지로 이동해도 같은 언어가 유지되도록 저장 */
  if (new URLSearchParams(location.search).get("lang") === initial) { try { localStorage.setItem("lang", initial); } catch {} }
})();
