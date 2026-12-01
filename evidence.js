/* 📜 역사적 근거 한 줄 — 글 속 연도·핵심 사건 + 교과서 쪽 (만약에·토론 공용) */
window.PAGES = {"h1-01":"8~17","h1-02":"18~21","h1-03":"22~25","h1-04":"26~28","h1-05":"28~33","h1-06":"34~37","h1-07":"38~49","h1-08":"50~53, 109","h1-09":"110~120","h1-10":"122~131","h1-11":"132~135","h1-12":"136~139","h1-13":"140~147","h1-14":"60~105",
  "h2-01":"8~9, 20~23, 44~49","h2-02":"10~15","h2-03":"16~19, 52~55","h2-04":"24~27, 50~51","h2-05":"28~43","h2-06":"50~59","h2-07":"62~83","h2-08":"84~117","h2-09":"120~149"};
window.evidenceLine = function (text, keywords, id, skip) {
  text = String(text || "");
  const norm = window.kwNorm || (t => String(t).replace(/\s/g, ""));
  const GENERIC = ["백성","나라","농민","왕","임금","조선","고려","사람","정부","군사","일본","청","외국","독립","민주주의"];
  const years = [...new Set(text.match(/(?:기원전\s*)?\d{3,4}년/g) || [])].slice(0, 2);
  const hit = k => norm(text).includes(norm(k)) || (/\s/.test(k) && k.split(/\s+/)[0].length >= 2 && text.includes(k.split(/\s+/)[0]));
  const kws = [...new Set((keywords || []).filter(k => k && k !== skip && !GENERIC.includes(k) && hit(k)))].slice(0, 3);
  const bits = [...years, ...kws];
  const page = window.PAGES[id] ? `교과서 ${window.PAGES[id]}쪽` : "";
  if (!bits.length && !page) return "";
  return "📜 근거: " + [bits.join(" · "), page].filter(Boolean).join("  |  ");
};
window.evidenceHTML = function (line) {
  if (!line) return "";
  const e = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  return `<span style="display:block;margin-top:8px;padding:6px 9px;background:#f4f7fc;border-left:3px solid var(--c);border-radius:6px;font-size:.8rem;color:#555;line-height:1.5;white-space:normal">${e(line)}</span>`;
};
