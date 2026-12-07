(() => {
  function create(context) {
    const { state, $, shuffle, toast, save } = context;
    const S = state.sentence;
    const SAMPLES = window.FlashcardSamples;
    const norm = t => String(t || '').replace(/[\s，。！？、,.!?；;：:"'“”‘’（）()]/g, '');
    const useSamples = () => state.settings.useSamples !== false;
    const all = () => [...state.sentences, ...(useSamples() ? SAMPLES.sentences : [])];

    function lexicon() {
      const map = new Map(SAMPLES.lexicon);
      state.words.forEach(w => { if (w.han) map.set(w.han, w.pinyin || ''); });
      return map;
    }

    function tokenize(item) {
      if (item.seg) return item.seg.map((han, i) => ({ han, pinyin: item.py?.[i] || '' }));
      const lex = lexicon();
      const keys = [...lex.keys()].sort((a, b) => b.length - a.length);
      const src = norm(item.zh);
      const out = [];
      for (let p = 0; p < src.length;) {
        const han = keys.find(k => src.startsWith(k, p)) || src[p];
        out.push({ han, pinyin: lex.get(han) || '' });
        p += han.length;
      }
      return out;
    }

    function start() {
      const list = all();
      S.score = 0;
      if (!list.length) {
        S.order = [];
        $('sentenceVietnamese').textContent = 'Chưa có câu nào';
        $('wordBank').innerHTML = '';
        $('selectedWords').innerHTML = '';
        $('sentenceFeedback').textContent = 'Bật câu mẫu trong Cài đặt hoặc bấm "Thêm câu".';
        $('sentenceCount').textContent = '0 / 0';
        return;
      }
      S.order = shuffle(list.map((_, i) => i));
      S.index = 0;
      load();
    }

    function load() {
      const list = all();
      if (!S.order.length) return;
      S.cur = list[S.order[S.index]] || list[0];
      S.tokens = tokenize(S.cur);
      S.selected = [];
      S.checked = false;
      S.showNums = false;
      const used = new Set(S.tokens.map(t => t.han));
      const extra = shuffle([...lexicon().entries()].filter(([han]) => !used.has(han)))
        .slice(0, 3).map(([han, pinyin], i) => ({ han, pinyin, bankId: `x${i}` }));
      S.bank = shuffle([...S.tokens.map((t, i) => ({ ...t, bankId: `b${i}` })), ...extra]);
      window.FlashcardTrans.fill($('sentenceVietnamese'), { auto: { vi: !!S.cur.viAuto } }, 'vi', S.cur.vi);
      $('sentenceCount').textContent = `Câu ${S.index + 1}/${S.order.length} · Đúng ${S.score}`;
      $('sentenceFeedback').textContent = '';
      $('sentenceFeedback').className = 'sentence-feedback';
      $('sentencePop').classList.add('hidden');
      $('hintMsg').classList.add('hidden');
      render();
    }

    let drag = null;
    const tilesOf = () => [...$('selectedWords').querySelectorAll('.selected-tile')];
    const clearMarker = () => document.querySelectorAll('#selectedWords .drop-before, #selectedWords .drop-after')
      .forEach(el => el.classList.remove('drop-before', 'drop-after'));

    function tile(token, onClick, cls, opts = {}) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `word-tile ${cls}`;
      const han = document.createElement('span');
      han.className = 'tile-han';
      han.textContent = token.han;
      const py = document.createElement('span');
      py.className = 'tile-pinyin';
      py.textContent = state.settings.showPinyin === false ? '' : (token.pinyin || '');
      b.append(han, py);
      if (opts.num) {
        const n = document.createElement('i');
        n.className = 'num';
        n.textContent = opts.num;
        b.append(n);
      }
      if (opts.drag) {
        b.draggable = true;
        b.addEventListener('dragstart', event => {
          drag = opts.drag;
          event.dataTransfer.setData('text/plain', token.han);
          event.dataTransfer.effectAllowed = 'move';
          b.classList.add('dragging');
        });
        b.addEventListener('dragend', () => { drag = null; b.classList.remove('dragging'); clearMarker(); });
      }
      b.addEventListener('click', onClick);
      return b;
    }

    function render() {
      const sel = $('selectedWords');
      sel.innerHTML = '';
      if (!S.selected.length) {
        const ph = document.createElement('span');
        ph.className = 'placeholder';
        ph.textContent = 'Bấm hoặc kéo các từ bên dưới lên đây...';
        sel.appendChild(ph);
      }
      S.selected.forEach((t, i) => sel.appendChild(tile(t, () => {
        if (S.checked) return;
        S.selected.splice(i, 1);
        render();
      }, 'selected-tile', { num: S.showNums ? i + 1 : 0, drag: S.checked ? null : { type: 'sel', index: i } })));

      const bank = $('wordBank');
      bank.innerHTML = '';
      S.bank.forEach(t => {
        const at = S.selected.findIndex(s => s.bankId === t.bankId);
        const used = at >= 0;
        bank.appendChild(tile(t, () => {
          if (S.checked || used) return;
          S.selected.push(t);
          render();
        }, used ? 'bank-tile used' : 'bank-tile', {
          num: used && S.showNums ? at + 1 : 0,
          drag: used || S.checked ? null : { type: 'bank', id: t.bankId }
        }));
      });
    }

    function dropIndex(event) {
      const tiles = tilesOf();
      for (let i = 0; i < tiles.length; i++) {
        const r = tiles[i].getBoundingClientRect();
        if (event.clientY < r.top) return i;
        if (event.clientY <= r.bottom && event.clientX < r.left + r.width / 2) return i;
      }
      return tiles.length;
    }

    function bindDrop() {
      const area = $('selectedWords').closest('.bubble');
      area.addEventListener('dragover', event => {
        if (S.checked || !drag) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        clearMarker();
        const tiles = tilesOf();
        const idx = dropIndex(event);
        if (idx < tiles.length) tiles[idx].classList.add('drop-before');
        else if (tiles.length) tiles[tiles.length - 1].classList.add('drop-after');
      });
      area.addEventListener('dragleave', event => { if (!area.contains(event.relatedTarget)) clearMarker(); });
      area.addEventListener('drop', event => {
        event.preventDefault();
        if (S.checked || !drag) return;
        let idx = dropIndex(event);
        clearMarker();
        if (drag.type === 'bank') {
          const item = S.bank.find(t => t.bankId === drag.id);
          if (item && !S.selected.some(t => t.bankId === item.bankId)) S.selected.splice(idx, 0, item);
        } else {
          const [moved] = S.selected.splice(drag.index, 1);
          if (idx > drag.index) idx--;
          S.selected.splice(idx, 0, moved);
        }
        drag = null;
        render();
      });
    }

    function feedback(text, kind) {
      $('sentenceFeedback').textContent = text;
      $('sentenceFeedback').className = `sentence-feedback ${kind || ''}`;
    }

    function check() {
      if (!S.cur || S.checked) return;
      if (!S.selected.length) return feedback('Bạn chưa chọn từ nào.', 'bad');
      const pinyin = S.tokens.map(t => t.pinyin).join(' ').trim();
      if (S.selected.map(t => t.han).join('') === norm(S.cur.zh)) {
        S.checked = true;
        S.score++;
        $('sentenceCount').textContent = `Câu ${S.index + 1}/${S.order.length} · Đúng ${S.score}`;
        feedback(`✓ Chính xác! ${S.cur.zh}${pinyin ? '  ·  ' + pinyin : ''}`, 'good');
        $('sentencePop').classList.remove('hidden');
        $('sentencePopNext').focus({ preventScroll: true });
        render();
      } else {
        feedback('✗ Chưa đúng, hãy sắp xếp lại hoặc bấm "Gợi ý".', 'bad');
      }
    }

    function showHint() {
      const box = $('hintTiles');
      box.innerHTML = '';
      S.tokens.forEach((t, i) => box.appendChild(tile(t, () => {}, 'static', { num: i + 1 })));
      const pinyin = S.tokens.map(t => t.pinyin).join(' ').trim();
      $('hintText').textContent = `${S.cur.zh}${pinyin ? '  ·  ' + pinyin : ''}`;
      $('hintMsg').classList.remove('hidden');
    }

    function hint() {
      if (!S.cur || S.checked) return;
      let i = 0;
      while (i < S.selected.length && S.selected[i].han === S.tokens[i]?.han) i++;
      S.selected = S.selected.slice(0, i);
      const want = S.tokens[i];
      if (want) {
        const item = S.bank.find(t => t.han === want.han && !S.selected.some(s => s.bankId === t.bankId));
        if (item) S.selected.push(item);
      }
      S.showNums = true;
      render();
      showHint();
    }

    function speak() {
      if (!S.cur || !window.speechSynthesis) return toast('Máy không hỗ trợ đọc.');
      const u = new SpeechSynthesisUtterance(S.cur.zh);
      u.lang = 'zh-CN';
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    }

    function next() {
      if (!S.order.length) return;
      S.index++;
      if (S.index >= S.order.length) {
        toast(`Hoàn thành vòng luyện: ${S.score}/${S.order.length} câu đúng!`);
        return start();
      }
      load();
    }

    function openAdd(show) {
      $('addModal').classList.toggle('hidden', !show);
      if (show) { $('addVi').value = ''; $('addZh').value = ''; S.addAuto = false; $('addZh').focus(); }
    }

    async function saveNew() {
      const vi = $('addVi').value.trim();
      const zh = $('addZh').value.trim();
      if (!vi || !zh) return toast('Nhập đủ câu tiếng Việt và tiếng Trung.');
      state.sentences.push({ id: `user-${Date.now()}`, vi, zh, viAuto: !!S.addAuto });
      await save();
      openAdd(false);
      toast('Đã thêm câu mới');
      start();
    }

    async function autoTranslate() {
      const zh = $('addZh').value.trim();
      if (!zh) return toast('Nhập câu tiếng Trung trước.');
      const r = await window.flashcardAPI.translateText(zh, 'vi');
      if (r?.text) { $('addVi').value = r.text; S.addAuto = true; }
      else toast(`Không dịch được: ${r?.error || 'không rõ lỗi'}`);
    }

    function syncSettings() {
      $('useSamples').checked = useSamples();
      $('showPinyin').checked = state.settings.showPinyin !== false;
    }

    function bindSetting(id, key, restart) {
      $(id).addEventListener('change', async e => {
        state.settings[key] = e.target.checked;
        await window.FlashcardStorage.saveSettings(state.settings);
        toast('Đã lưu cài đặt');
        if (restart) start(); else if (S.cur) render();
      });
    }

    function bind() {
      $('sentenceRestart').addEventListener('click', start);
      $('sentenceNext').addEventListener('click', next);
      $('sentenceCheck').addEventListener('click', check);
      $('sentenceHint').addEventListener('click', hint);
      $('sentenceSpeak').addEventListener('click', speak);
      $('sentenceUndo').addEventListener('click', () => { if (!S.checked) { S.selected.pop(); render(); } });
      $('sentenceClear').addEventListener('click', () => { if (!S.checked) { S.selected = []; render(); } });
      $('sentenceAdd').addEventListener('click', () => openAdd(true));
      $('addClose').addEventListener('click', () => openAdd(false));
      $('addSave').addEventListener('click', saveNew);
      $('addVi').addEventListener('input', () => { S.addAuto = false; });
      $('addTranslate').addEventListener('click', autoTranslate);
      $('settingsBtn').addEventListener('click', syncSettings);
      bindDrop();
      $('sentencePopNext').addEventListener('click', next);
      $('sentencePopRetry').addEventListener('click', () => { S.score = Math.max(0, S.score - 1); load(); });
      // Enter = gửi câu; nếu đã đúng thì Enter = câu tiếp theo
      document.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || state.view !== 'sentence') return;
        if (!$('settingsModal').classList.contains('hidden') || !$('addModal').classList.contains('hidden')) return;
        if (event.target.matches?.('input, textarea, select')) return;
        event.preventDefault();
        if (S.checked) next(); else check();
      });
      bindSetting('useSamples', 'useSamples', true);
      bindSetting('showPinyin', 'showPinyin', false);
    }

    return { bind, start, render };
  }
  window.FlashcardSentenceModule = { create };
})();
