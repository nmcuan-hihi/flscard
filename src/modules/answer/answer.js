(() => {
  function create(context) {
    const { state, $, shuffle, toast } = context;
    const A = { order: [], index: 0, correct: 0, busy: false, pool: [], sugg: [], prev: '', lockText: '', lockUntil: 0 };
    let suggestOn = true;
    try { suggestOn = localStorage.getItem('fls.suggest') !== 'off'; } catch {}

    // Bỏ dấu, bỏ khoảng trắng, đ→d, thường hóa: "Thời tiết" == "thoi tiet"
    const strip = text => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z]/g, '');
    const current = () => state.words[A.order[A.index]];

    function answersOf(word) {
      const set = new Set([strip(word.pinyin), strip(word.meaning)]);
      String(word.meaning || '').split(/[;,/、，；]/).forEach(part => set.add(strip(part)));
      set.delete('');
      return set;
    }

    function buildPool() {
      const seen = new Set();
      A.pool = [];
      const add = (text, kind) => {
        const clean = String(text || '').trim();
        const n = strip(clean);
        if (!n || seen.has(`${kind}|${clean}`)) return;
        seen.add(`${kind}|${clean}`);
        A.pool.push({ text: clean, n, kind });
      };
      state.words.forEach(word => {
        add(word.pinyin, 'pinyin');
        add(word.meaning, 'nghĩa');
        String(word.meaning || '').split(/[;,/、，；]/).forEach(part => add(part, 'nghĩa'));
      });
    }

    // ---- khung chat ----
    function scroll() {
      const chat = $('ansChat');
      while (chat.children.length > 60) chat.firstChild.remove();
      chat.scrollTop = chat.scrollHeight;
    }

    function bubble(side, avatar) {
      const row = document.createElement('div');
      row.className = `msg ${side}`;
      if (avatar) {
        const av = document.createElement('div');
        av.className = 'avatar sm';
        av.textContent = avatar;
        row.appendChild(av);
      }
      const box = document.createElement('div');
      box.className = side === 'out' ? 'bubble own' : 'bubble';
      box.dataset.stamp = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
      row.appendChild(box);
      $('ansChat').appendChild(row);
      return box;
    }

    function note(text, kind, word) {
      const box = bubble('in', kind === 'good' ? '✓' : '!');
      const line = document.createElement('div');
      line.className = `ans-note ${kind}`;
      line.append(text);
      if (word) {
        const detail = document.createElement('span');
        detail.append(`  ${word.han} · ${word.pinyin || ''} · `);
        const meaning = document.createElement('span');
        window.FlashcardTrans.fill(meaning, word, 'meaning');
        detail.appendChild(meaning);
        line.appendChild(detail);
      }
      box.appendChild(line);
      scroll();
    }

    function ask() {
      const word = current();
      if (!word) return;
      const box = bubble('in', '文');
      const hint = document.createElement('small');
      hint.textContent = `Câu ${A.index + 1}/${A.order.length} · gõ pinyin hoặc nghĩa tiếng Việt`;
      const han = document.createElement('div');
      han.className = 'ans-han';
      han.textContent = word.han;
      box.append(hint, han);
      scroll();
      $('ansInput').focus();
    }

    function advance(delay) {
      A.busy = true;
      window.setTimeout(() => {
        A.busy = false;
        A.index++;
        if (A.index >= A.order.length) {
          note(`🎉 Hoàn thành vòng này: ${A.correct}/${A.order.length} từ trả lời đúng. Bắt đầu vòng mới!`, 'good');
          window.setTimeout(start, 1500);
        } else ask();
      }, delay);
    }

    function submit() {
      const raw = $('ansInput').value.trim();
      const word = current();
      if (!raw || !word || A.busy) return;
      bubble('out').textContent = raw;
      $('ansInput').value = '';
      A.prev = '';
      A.lockUntil = 0;
      hideSuggest();
      const typed = strip(raw);
      if (typed && answersOf(word).has(typed)) {
        A.correct++;
        $('ansScore').textContent = A.correct;
        note('✓ Chính xác!', 'good', word);
        advance(900);
      } else {
        note('✗ Chưa đúng, hãy thử lại hoặc bấm nút xem đáp án.', 'bad');
      }
    }

    function skip() {
      const word = current();
      if (!word || A.busy) return;
      note('Đáp án:', 'bad', word);
      advance(1400);
    }

    // ---- gợi ý kiểu bàn phím gõ chữ (chỉ hiện khi đã gõ đúng >= 50% ký tự) ----
    function hideSuggest() {
      A.sugg = [];
      $('ansSuggest').classList.add('hidden');
    }

    function pick(index) {
      const item = A.sugg[index];
      if (!item) return;
      const input = $('ansInput');
      const text = item.text;
      hideSuggest();
      A.prev = text;
      // Khóa ngắn: bộ gõ tiếng Việt (Telex/VNI/Unikey) có thể còn giữ chuỗi đang gõ
      // và chèn thêm chữ/số sau khi ta đặt giá trị → luôn khôi phục lại đúng chữ đã chọn.
      A.lockText = text;
      A.lockUntil = Date.now() + 300;
      // blur() buộc bộ gõ chốt/hủy chuỗi đang gõ trước khi ta ghi đè giá trị
      input.blur();
      input.value = text;
      input.focus();
      try { input.setSelectionRange(text.length, text.length); } catch {}
      [0, 50, 120, 250].forEach(ms => window.setTimeout(() => {
        if (Date.now() < A.lockUntil && input.value !== A.lockText) {
          input.value = A.lockText;
          try { input.setSelectionRange(A.lockText.length, A.lockText.length); } catch {}
        }
      }, ms));
    }

    // Khoảng cách chỉnh sửa nhỏ nhất giữa chuỗi gõ và MỘT ĐOẠN BẤT KỲ của từ (thiếu/thừa/sai ký tự)
    function approx(typed, text) {
      const m = typed.length;
      let prev = Array.from({ length: m + 1 }, (_, i) => i);
      let best = m;
      for (let j = 1; j <= text.length; j++) {
        const cur = [0];
        for (let i = 1; i <= m; i++) {
          cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + (typed[i - 1] === text[j - 1] ? 0 : 1));
        }
        best = Math.min(best, cur[m]);
        prev = cur;
      }
      return best;
    }

    function updateSuggest() {
      // - Gõ ≥ 2 ký tự và khớp đúng một đoạn của từ (đầu/giữa/cuối) → hiện.
      // - Gõ ≥ 3 ký tự, sai/thiếu/thừa không quá 50% số ký tự đã gõ → vẫn hiện (vd "thioi" → "thời tiết").
      // Không phân biệt dấu. Xếp: ít lỗi nhất → khớp đầu từ → từ ngắn.
      const typed = suggestOn ? strip($('ansInput').value) : '';
      const maxErr = typed.length >= 3 ? Math.floor(typed.length / 2) : 0;
      A.sugg = typed.length >= 2
        ? A.pool.map(c => ({ ...c, d: c.n.includes(typed) ? 0 : (maxErr ? approx(typed, c.n) : 99) }))
          .filter(c => c.d <= maxErr)
          .sort((x, y) => x.d - y.d || (y.n.startsWith(typed) - x.n.startsWith(typed))
            || x.n.length - y.n.length || x.text.localeCompare(y.text)).slice(0, 9)
        : [];
      const box = $('ansSuggest');
      box.replaceChildren();
      box.classList.toggle('hidden', !A.sugg.length);
      A.sugg.forEach((item, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sg';
        const num = document.createElement('i');
        num.textContent = i + 1;
        const label = document.createElement('span');
        label.textContent = item.text;
        const kind = document.createElement('small');
        kind.textContent = item.kind;
        button.append(num, label, kind);
        button.addEventListener('mousedown', event => event.preventDefault());
        button.addEventListener('click', () => pick(i));
        box.appendChild(button);
      });
    }

    function syncToggle() {
      const button = $('ansSuggestToggle');
      button.classList.toggle('on', suggestOn);
      button.dataset.tip = suggestOn ? 'Gợi ý gõ chữ: đang BẬT (tắt để gõ số bình thường)' : 'Gợi ý gõ chữ: đang TẮT (bấm để bật)';
    }

    function start() {
      A.order = shuffle(state.words.map((_, i) => i));
      A.index = 0;
      A.correct = 0;
      A.busy = false;
      A.lockUntil = 0;
      $('ansScore').textContent = 0;
      $('ansChat').replaceChildren();
      const chip = document.createElement('div');
      chip.className = 'date-chip';
      chip.innerHTML = '<span>Trả lời</span>';
      $('ansChat').appendChild(chip);
      buildPool();
      hideSuggest();
      ask();
    }

    function render() {
      if (!A.order.length || A.order.length !== state.words.length) start();
      else $('ansInput').focus();
    }

    function bind() {
      const input = $('ansInput');

      // Nếu vừa chọn gợi ý mà bộ gõ làm đổi giá trị (vd "nǎna1") → khôi phục
      const enforceLock = () => {
        if (Date.now() < A.lockUntil && input.value !== A.lockText) {
          input.value = A.lockText;
          try { input.setSelectionRange(A.lockText.length, A.lockText.length); } catch {}
          return true;
        }
        return false;
      };

      input.addEventListener('input', () => {
        if (enforceLock()) return;
        const value = input.value;
        const last = value.slice(-1);
        // Dự phòng cho bộ gõ tiếng Việt/IME: phím số không tới keydown mà chỉ chèn thêm 1 ký tự số
        if (suggestOn && A.sugg.length && value.length === A.prev.length + 1 && value.startsWith(A.prev)
            && /^[1-9]$/.test(last) && Number(last) <= A.sugg.length) {
          input.value = A.prev;
          pick(Number(last) - 1);
          return;
        }
        A.prev = value;
        updateSuggest();
      });
      input.addEventListener('compositionend', () => {
        window.setTimeout(enforceLock, 0);
      });
      input.addEventListener('keydown', event => {
        const composing = event.isComposing || event.key === 'Process';
        if (event.key === 'Enter') { if (!composing) { event.preventDefault(); submit(); } return; }
        if (event.key === 'Escape') { hideSuggest(); return; }
        if (!suggestOn || !A.sugg.length) return;
        const digit = /^[1-9]$/.test(event.key) ? event.key : (composing ? /^Digit([1-9])$/.exec(event.code)?.[1] : null);
        if (digit && Number(digit) <= A.sugg.length) { event.preventDefault(); pick(Number(digit) - 1); }
      });
      input.addEventListener('blur', () => window.setTimeout(hideSuggest, 150));
      $('ansSuggestToggle').addEventListener('click', () => {
        suggestOn = !suggestOn;
        try { localStorage.setItem('fls.suggest', suggestOn ? 'on' : 'off'); } catch {}
        syncToggle();
        updateSuggest();
        input.focus();
      });
      syncToggle();
      $('ansSend').addEventListener('click', submit);
      $('ansSkip').addEventListener('click', skip);
      $('ansRestart').addEventListener('click', start);
    }

    return { bind, start, render };
  }
  window.FlashcardAnswerModule = { create };
})();