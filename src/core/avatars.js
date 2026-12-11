(() => {
  // Ảnh đại diện dạng hình người (SVG vẽ sẵn, ổn định theo "seed"), thay cho chữ cái / chữ Hán.
  // CSP của app cho phép img-src data: nên dùng data URI.
  const BG = ['#f2a65a', '#6fb1fc', '#9b8cf2', '#6dd3b0', '#f28c9b', '#f5d06f', '#7fc8e8', '#b5a28a'];
  const SKIN = ['#f6d5b8', '#eec29c', '#d9a37a', '#b97d55', '#8a5a3b'];
  const HAIR = ['#2b211d', '#4a3426', '#7a5230', '#c9a35a', '#1c1c24', '#8c3b2e'];
  const SHIRT = ['#3b6fd4', '#2a9d64', '#d9534f', '#7a5af8', '#444f63', '#e0a030'];

  function hash(text) {
    let x = 2166136261;
    for (const ch of String(text)) { x ^= ch.codePointAt(0); x = Math.imul(x, 16777619); }
    return x >>> 0;
  }

  function svg(seed) {
    const r = hash(seed);
    const pick = (list, shift) => list[(r >>> shift) % list.length];
    const bg = pick(BG, 0), skin = pick(SKIN, 3), hair = pick(HAIR, 6), shirt = pick(SHIRT, 9);
    const style = (r >>> 12) % 4;
    const back = style === 1 ? `<path d="M25 50c0-22 10-33 23-33s23 11 23 33v27H25z" fill="${hair}"/>` : '';
    const front = [
      `<path d="M32 42c-1-14 8-22 16-22s17 8 16 22c-4-7-9-10-16-10s-12 3-16 10z" fill="${hair}"/>`,
      `<path d="M32 40c0-12 8-20 16-20s16 8 16 20c-5-4-10-7-16-7s-11 3-16 7z" fill="${hair}"/>`,
      `<circle cx="48" cy="15" r="7" fill="${hair}"/><path d="M32 42c-1-14 8-22 16-22s17 8 16 22c-4-7-9-10-16-10s-12 3-16 10z" fill="${hair}"/>`,
      `<path d="M33 40c0-12 7-18 15-18s15 6 15 18c-5-5-10-6-15-6s-10 1-15 6z" fill="${hair}"/>`
    ][style];
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${bg}"/>`
      + back
      + `<path d="M8 100c2-22 18-31 40-31s38 9 40 31z" fill="${shirt}"/>`
      + `<rect x="42" y="56" width="12" height="16" rx="5" fill="${skin}"/>`
      + `<ellipse cx="48" cy="45" rx="15" ry="17" fill="${skin}"/>`
      + front
      + `<circle cx="42" cy="47" r="1.7" fill="#2b211d"/><circle cx="54" cy="47" r="1.7" fill="#2b211d"/>`
      + `<path d="M43 53q5 4 10 0" stroke="#8a3b2e" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`;
  }

  function uri(seed) { return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg(seed))}")`; }

  function apply(el) {
    if (el.dataset.av) return;
    const seed = el.dataset.seed || el.textContent.trim() || String(Math.random());
    el.dataset.av = '1';
    el.textContent = '';
    el.style.backgroundImage = uri(seed);
  }

  function scan(root) {
    if (root.nodeType !== 1) return;
    if (root.matches('.avatar')) apply(root);
    root.querySelectorAll('.avatar:not([data-av])').forEach(apply);
  }

  scan(document.body);
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(scan)))
    .observe(document.body, { childList: true, subtree: true });

  window.FlashcardAvatar = { uri, apply };
})();
