
(() => {
  function create(context) {
    const { state, $, shuffle, toast } = context;
    const A = {
      order: [], index: 0, correct: 0, busy: false,
      pool: [], sugg: [], prev: ''
    };

    let suggestOn = true;
    try {
      suggestOn = localStorage.getItem('fls.suggest') !== 'off';
    } catch {}

    // Bỏ dấu, bỏ khoảng trắng, đ -> d
    const strip = text => String(text || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd')
      .toLowerCase()
      .replace(/[^a-z]/g, '');

    const current = () => state.words[A.order[A.index]];

    function answersOf(word) {
      const set = new Set([
        strip(word.pinyin),
        strip(word.meaning)
      ]);

      String(word.meaning || '')
        .split(/[;,/、，；]/)
        .forEach(part => set.add(strip(part)));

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

        String(word.meaning || '')
          .split(/[;,/、，；]/)
          .forEach(part => add(part, 'nghĩa'));
      });
    }

    // ---- Khung chat ----

    function scroll() {
      const chat = $('ansChat');

      while (chat.children.length > 60) {
        chat.firstChild.remove();
      }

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
      hint.textContent =
        `Câu ${A.index + 1}/${A.order.length} · gõ pinyin hoặc nghĩa tiếng Việt`;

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
          note(
            `🎉 Hoàn thành vòng này: ${A.correct}/${A.order.length} từ trả lời đúng. Bắt đầu vòng mới!`,
            'good'
          );

          window.setTimeout(start, 1500);
        } else {
          ask();
        }
      }, delay);
    }

    function submit() {
      const raw = $('ansInput').value.trim();
      const word = current();

      if (!raw || !word || A.busy) return;

      bubble('out').textContent = raw;

      $('ansInput').value = '';
      A.prev = '';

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

    // ---- Gợi ý ----

    function hideSuggest() {
      A.sugg = [];
      $('ansSuggest').classList.add('hidden');
    }

    function pick(index) {
      const item = A.sugg[index];
      if (!item) return;

      const input = $('ansInput');

      // Điền từ được chọn vào ô trả lời
      input.value = item.text;

      // Lưu nội dung đã chọn
      A.prev = item.text;

      // Đóng danh sách gợi ý
      hideSuggest();

      input.focus();
    }

    // ---- Tìm kiếm gần đúng ----

    function approx(typed, text) {
      const m = typed.length;

      let prev = Array.from(
        { length: m + 1 },
        (_, i) => i
      );

      let best = m;

      for (let j = 1; j <= text.length; j++) {
        const cur = [0];

        for (let i = 1; i <= m; i++) {
          cur[i] = Math.min(
            prev[i] + 1,
            cur[i - 1] + 1,
            prev[i - 1] +
              (typed[i - 1] === text[j - 1] ? 0 : 1)
          );
        }

        best = Math.min(best, cur[m]);
        prev = cur;
      }

      return best;
    }

    function updateSuggest() {
      const input = $('ansInput');
      const typed = suggestOn ? strip(input.value) : '';

      const maxErr =
        typed.length >= 3 ? Math.floor(typed.length / 2) : 0;

      A.sugg = typed.length >= 2
        ? A.pool
            .map(c => ({
              ...c,
              d: c.n.includes(typed)
                ? 0
                : (maxErr ? approx(typed, c.n) : 99)
            }))
            .filter(c => c.d <= maxErr)
            .sort((x, y) =>
              x.d - y.d ||
              (Number(y.n.startsWith(typed)) -
                Number(x.n.startsWith(typed))) ||
              x.n.length - y.n.length ||
              x.text.localeCompare(y.text)
            )
            .slice(0, 9)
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

        button.addEventListener('mousedown', event => {
          event.preventDefault();
        });

        button.addEventListener('click', () => pick(i));

        box.appendChild(button);
      });
    }

    // ---- Xử lý chọn bằng phím số ----

    function selectByNumber(digit) {
      if (!suggestOn || !A.sugg.length) return false;

      const index = Number(digit) - 1;

      if (index < 0 || index >= A.sugg.length) {
        return false;
      }

      pick(index);
      return true;
    }

    // ---- Toggle ----

    function syncToggle() {
      const button = $('ansSuggestToggle');

      button.classList.toggle('on', suggestOn);

      button.dataset.tip = suggestOn
        ? 'Gợi ý gõ chữ: đang BẬT (tắt để gõ số bình thường)'
        : 'Gợi ý gõ chữ: đang TẮT (bấm để bật)';
    }

    // ---- Bắt đầu vòng mới ----

    function start() {
      A.order = shuffle(state.words.map((_, i) => i));

      A.index = 0;
      A.correct = 0;
      A.busy = false;
      A.prev = '';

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
      if (!A.order.length || A.order.length !== state.words.length) {
        start();
      } else {
        $('ansInput').focus();
      }
    }

    // ---- Bind sự kiện ----

    function bind() {
      const input = $('ansInput');

      // Xử lý phím số bằng keydown
      input.addEventListener('keydown', event => {
        if (event.isComposing || event.key === 'Process') return;

        if (event.key === 'Enter') {
          event.preventDefault();
          submit();
          return;
        }

        if (event.key === 'Escape') {
          hideSuggest();
          return;
        }

        // Chỉ bắt phím số khi gợi ý đang bật
        if (!suggestOn || !A.sugg.length) return;

        let digit = null;

        if (/^[1-9]$/.test(event.key)) {
          digit = event.key;
        } else {
          const match = /^Digit([1-9])$/.exec(event.code);
          if (match) digit = match[1];
        }

        if (digit && selectByNumber(digit)) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);

      // Dự phòng cho IME/bộ gõ tiếng Việt
      input.addEventListener('input', () => {
        const value = input.value;
        const last = value.slice(-1);

        if (
          suggestOn &&
          A.sugg.length &&
          A.prev &&
          value.length === A.prev.length + 1 &&
          value.startsWith(A.prev) &&
          /^[1-9]$/.test(last) &&
          Number(last) <= A.sugg.length
        ) {
          // Khôi phục nội dung trước khi chọn
          const digit = last;

          input.value = A.prev;

          selectByNumber(digit);
          return;
        }

        A.prev = value;
        updateSuggest();
      });

      input.addEventListener('blur', () => {
        window.setTimeout(hideSuggest, 150);
      });

      // Bật/tắt gợi ý
      $('ansSuggestToggle').addEventListener('click', () => {
        suggestOn = !suggestOn;

        try {
          localStorage.setItem(
            'fls.suggest',
            suggestOn ? 'on' : 'off'
          );
        } catch {}

        // Khi tắt: xóa gợi ý và không bắt phím số
        if (!suggestOn) {
          hideSuggest();
          A.prev = input.value;
        } else {
          updateSuggest();
        }

        syncToggle();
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
