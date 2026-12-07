(() => {
  function create(context) {
    const { state, $, toast } = context;
    let ctx = null, cell = 260, count = 1;
    let strokes = [], cur = null;
    const dpr = window.devicePixelRatio || 1;
    const word = () => state.words[state.flashcard.index];
    const chars = () => [...(word()?.han || '')].slice(0, 4);
    const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const hoverMode = () => state.settings.writeHover === true;

    function layout() {
      const canvas = $('writeCanvas');
      count = Math.max(1, chars().length);
      const room = Math.max(240, ($('writeView').clientWidth || 800) - 120);
      cell = Math.min(300, Math.floor(room / count));
      canvas.style.width = `${cell * count}px`;
      canvas.style.height = `${cell}px`;
      canvas.width = cell * count * dpr;
      canvas.height = cell * dpr;
      ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      if (!ctx) return;
      const line = css('--line'), txt = css('--txt');
      ctx.clearRect(0, 0, cell * count, cell);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1;
      for (let i = 0; i < count; i++) {
        const x = i * cell;
        ctx.setLineDash([]);
        ctx.strokeRect(x + 0.5, 0.5, cell - 1, cell - 1);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(x, cell / 2); ctx.lineTo(x + cell, cell / 2);
        ctx.moveTo(x + cell / 2, 0); ctx.lineTo(x + cell / 2, cell);
        ctx.moveTo(x, 0); ctx.lineTo(x + cell, cell);
        ctx.moveTo(x + cell, 0); ctx.lineTo(x, cell);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (state.settings.writeGhost !== false) {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = txt;
        ctx.font = `${cell * 0.78}px KaiTi, "楷体", STKaiti, "Kaiti SC", "Noto Sans SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        chars().forEach((ch, i) => ctx.fillText(ch, i * cell + cell / 2, cell / 2 + cell * 0.04));
        ctx.restore();
      }
      ctx.strokeStyle = txt;
      ctx.lineWidth = Math.max(4, cell / 20);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      [...strokes, ...(cur ? [cur] : [])].forEach(points => {
        if (!points.length) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        if (points.length === 1) ctx.lineTo(points[0].x + 0.1, points[0].y);
        for (let i = 1; i < points.length - 1; i++) {
          ctx.quadraticCurveTo(points[i].x, points[i].y, (points[i].x + points[i + 1].x) / 2, (points[i].y + points[i + 1].y) / 2);
        }
        if (points.length > 1) ctx.lineTo(points.at(-1).x, points.at(-1).y);
        ctx.stroke();
      });
    }

    function render() {
      const w = word();
      strokes = []; cur = null;
      const info = $('writeInfo');
      if (w) {
        info.textContent = '';
        const han = document.createElement('b');
        han.textContent = `${w.han}  ${w.pinyin || ''}`;
        const meaning = document.createElement('span');
        window.FlashcardTrans.fill(meaning, w, 'meaning');
        info.append(han, ' · ', meaning);
      } else {
        info.textContent = 'Chưa có từ vựng. Hãy nhập Excel hoặc thêm từ mới.';
      }
      $('writeCount').textContent = state.words.length ? `${state.flashcard.index + 1} / ${state.words.length}` : '0 / 0';
      syncToggles();
      layout();
      draw();
      window.FlashcardPanel?.refresh();
    }

    function syncToggles() {
      const ghost = state.settings.writeGhost !== false;
      $('writeGhost').classList.toggle('on', ghost);
      $('writeGhost').dataset.tip = ghost ? 'Chữ mờ: đang bật (bấm để tắt)' : 'Chữ mờ: đang tắt (bấm để bật)';
      $('writeHover').classList.toggle('on', hoverMode());
      $('writeHover').dataset.tip = hoverMode() ? 'Rê chuột để viết: đang bật' : 'Rê chuột để viết: đang tắt (đang kéo chuột)';
      $('writeHint').textContent = hoverMode()
        ? 'Rê chuột trong ô để viết. Giữ Shift để nhấc bút sang nét mới.'
        : 'Nhấn giữ chuột và kéo trong ô để viết từng nét.';
    }

    const pos = event => {
      const rect = $('writeCanvas').getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const push = point => {
      const last = cur.at(-1);
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) > 1.5) cur.push(point);
    };
    const commit = () => { if (cur?.length) strokes.push(cur); cur = null; draw(); };

    async function toggle(key, defaultOn) {
      state.settings[key] = defaultOn ? state.settings[key] === false : state.settings[key] !== true;
      await window.FlashcardStorage.saveSettings(state.settings);
      syncToggles();
      draw();
    }

    function go(step) {
      if (!state.words.length) return;
      state.flashcard.index = (state.flashcard.index + step + state.words.length) % state.words.length;
      state.flashcard.flipped = false;
      render();
    }

    function bind() {
      const canvas = $('writeCanvas');
      canvas.addEventListener('pointerdown', event => {
        if (hoverMode()) return;
        canvas.setPointerCapture(event.pointerId);
        cur = [pos(event)];
        draw();
      });
      canvas.addEventListener('pointermove', event => {
        if (hoverMode()) {
          if (event.shiftKey) { if (cur) commit(); return; }
          if (!cur) cur = [];
          push(pos(event));
          draw();
        } else if (cur && event.buttons & 1) {
          push(pos(event));
          draw();
        }
      });
      canvas.addEventListener('pointerup', commit);
      canvas.addEventListener('pointercancel', commit);
      canvas.addEventListener('pointerleave', () => { if (hoverMode()) commit(); });
      $('writeUndo').addEventListener('click', () => { strokes.pop(); draw(); });
      $('writeClear').addEventListener('click', () => { strokes = []; cur = null; draw(); });
      $('writeGhost').addEventListener('click', () => toggle('writeGhost', true));
      $('writeHover').addEventListener('click', () => toggle('writeHover', false));
      $('writePrev').addEventListener('click', () => go(-1));
      $('writeNext').addEventListener('click', () => go(1));
      $('writeSpeak').addEventListener('click', () => {
        const w = word();
        if (!w || !window.speechSynthesis) return toast('Máy không hỗ trợ đọc.');
        const utterance = new SpeechSynthesisUtterance(w.han);
        utterance.lang = 'zh-CN';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      });
    }

    window.FlashcardWrite = { draw };
    return { bind, render };
  }
  window.FlashcardWriteModule = { create };
})();
