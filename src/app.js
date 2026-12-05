(() => {
  const state = window.FlashcardState;
  const utils = window.FlashcardUtils;
  const context = {
    state,
    $: utils.$,
    shuffle: utils.shuffle,
    toast: utils.toast,
    save: () => utils.saveWords(state),
    updateStats: () => { utils.updateStats(state); window.FlashcardPanel?.refresh(); }
  };

  const flashcard = window.FlashcardModule.create(context);
  const quiz = window.FlashcardQuizModule.create(context);
  const settings = window.FlashcardSettingsModule.create(context);
  const sentence = window.FlashcardSentenceModule.create(context);
  const vocabulary = window.FlashcardVocabularyModule.create(context);
  const write = window.FlashcardWriteModule.create(context);
  const typing = window.FlashcardAnswerModule.create(context);

  function setView(next) {
    state.view = next;
    document.querySelectorAll('.nav-item').forEach(button => {
      button.classList.toggle('active', button.dataset.view === next);
    });
    const titles = { flash: 'Flashcard', quiz: 'Trắc nghiệm', sentence: 'Ghép câu', vocab: 'Từ vựng', write: 'Viết chữ', answer: 'Trả lời' };
    const subs = { flash: 'Nhấn vào thẻ để xem đáp án', quiz: 'Chọn đáp án đúng', sentence: 'Sắp xếp các từ thành câu tiếng Trung', vocab: 'Danh sách từ đã nhập', write: 'Kéo chuột viết theo chữ mờ, chọn từ ở danh sách bên trái', answer: 'Nhìn chữ Hán, gõ pinyin hoặc nghĩa tiếng Việt (không cần gõ dấu)' };
    utils.$('pageSub').textContent = subs[next] || '';
    utils.$('pageTitle').textContent = titles[next] || 'Flashcard';
    utils.updateStats(state);

    if (next === 'flash') flashcard.render();
    if (next === 'quiz') {
      if (!state.quiz.order.length) quiz.start();
      else quiz.render();
    }
    if (next === 'sentence') {
      if (!state.sentence.order.length) sentence.start();
      else sentence.render();
    }
    if (next === 'vocab') vocabulary.render();
    if (next === 'write') write.render();
    if (next === 'answer') typing.render();
  }

  async function importExcel() {
    const result = await window.flashcardAPI.importExcel();
    if (result.canceled) return;
    if (result.error) {
      utils.toast(result.error);
      return;
    }

    state.words = result.words || [];
    state.sentences = result.sentences || [];
    state.flashcard.index = 0;
    state.flashcard.flipped = false;
    state.quiz.order = [];
    state.sentence.order = [];

    utils.updateStats(state);
    flashcard.render();
    vocabulary.render();
    renderPanel();

    const missingCount = state.words.reduce((count, word) => count + (!String(word.meaning || '').trim() ? 1 : 0) + (!String(word.english || '').trim() ? 1 : 0), 0);
    if (missingCount) {
      utils.toast(`Đã nhập ${result.wordCount} từ. Đang tự dịch các nghĩa Việt/Anh còn trống...`);
      const translation = await window.FlashcardTranslation.fillMissingTranslations(state);
      await utils.saveWords(state);
      vocabulary.render();
      utils.updateStats(state);
      if (translation.failed) {
        utils.toast(`Đã dịch ${translation.translatedVi} nghĩa Việt, ${translation.translatedEn} nghĩa Anh; còn ${translation.failed} mục chưa dịch được. Kiểm tra Internet rồi import lại để thử.`);
      } else {
        utils.toast(`Đã nhập ${result.wordCount} từ; dịch Việt ${translation.translatedVi}, Anh ${translation.translatedEn}; ${result.sentenceCount} câu.`);
      }
    } else {
      await utils.saveWords(state);
      utils.toast(`Đã nhập ${result.wordCount} từ và ${result.sentenceCount} câu.`);
    }

    if (state.view === 'quiz') quiz.start();
    if (state.view === 'sentence') sentence.start();
  }

  let panelFilter = 'all';
  function renderPanel() {
    const list = utils.$('panelList');
    const q = utils.$('panelSearch').value.trim().toLowerCase();
    list.replaceChildren();
    const review = state.words.filter(w => !w.mastered).length;
    utils.$('headSub').textContent = `${state.words.length} từ vựng · ${state.words.length - review} đã thuộc`;
    utils.$('badge').textContent = review > 99 ? '99+' : review;
    utils.$('badge').classList.toggle('hidden', !review);
    state.words.forEach((word, index) => {
      if (panelFilter === 'review' && word.mastered) return;
      const hay = `${word.han} ${word.pinyin} ${word.meaning} ${word.english}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      const item = document.createElement('div');
      item.className = 'item' + (word.mastered ? ' done' : '') + (index === state.flashcard.index ? ' active' : '');
      const av = document.createElement('div'); av.className = 'avatar'; av.textContent = [...word.han][0] || '?';
      const text = document.createElement('div'); text.className = 'item-text';
      const top = document.createElement('div'); top.className = 'item-top';
      const b = document.createElement('b');
      const han = document.createElement('span'); han.className = 'han'; han.textContent = word.han;
      b.append(han, ` ${word.pinyin}`);
      const when = document.createElement('span'); when.className = 'when'; when.textContent = word.mastered ? 'Đã thuộc' : 'Cần ôn';
      top.append(b, when);
      const s = document.createElement('span');
      if (word.meaning) window.FlashcardTrans.fill(s, word, 'meaning');
      else if (word.english) window.FlashcardTrans.fill(s, word, 'english');
      else s.textContent = '—';
      text.append(top, s);
      item.append(av, text);
      item.addEventListener('click', () => {
        state.flashcard.index = index;
        state.flashcard.flipped = false;
        setView(state.view === 'write' ? 'write' : 'flash');
      });
      list.appendChild(item);
    });
  }
  window.FlashcardPanel = { refresh: renderPanel };

  const THEME_ICON = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6L7 7m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'
  };
  function applyTheme(theme) {
    state.settings.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = state.settings.theme;
    const btn = utils.$('themeBtn');
    btn.innerHTML = `<svg class="ico" viewBox="0 0 24 24">${THEME_ICON[state.settings.theme === 'dark' ? 'sun' : 'moon']}</svg>`;
    window.FlashcardWrite?.draw();
    btn.dataset.tip = state.settings.theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối';
  }
  async function setTheme(theme) {
    applyTheme(theme);
    await window.FlashcardStorage.saveSettings(state.settings);
  }

  function bindNavigation() {
    if (/Mac/i.test(navigator.platform)) document.body.classList.add('mac');
    const menu = utils.$('menu');
    utils.$('gearBtn').addEventListener('click', event => { event.stopPropagation(); menu.classList.toggle('hidden'); });
    document.addEventListener('click', () => menu.classList.add('hidden'));
    utils.$('themeLight').addEventListener('click', () => setTheme('light'));
    utils.$('themeDark').addEventListener('click', () => setTheme('dark'));
    utils.$('themeBtn').addEventListener('click', () => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark'));
    utils.$('infoBtn').addEventListener('click', event => {
      event.currentTarget.classList.toggle('on', utils.$('app').classList.toggle('info-open'));
    });
    const openAdd = () => { setView('sentence'); utils.$('sentenceAdd').click(); };
    const aw = id => utils.$(id);
    const openWord = show => {
      aw('addWordModal').classList.toggle('hidden', !show);
      if (show) { ['awHan', 'awPinyin', 'awMeaning', 'awEnglish'].forEach(i => { aw(i).value = ''; }); awAuto.meaning = awAuto.english = false; aw('awHan').focus(); }
    };
    utils.$('railAdd').addEventListener('click', () => openWord(true));
    utils.$('panelAdd').addEventListener('click', () => openWord(true));
    const awAuto = {};
    aw('awMeaning').addEventListener('input', () => { awAuto.meaning = false; });
    aw('awEnglish').addEventListener('input', () => { awAuto.english = false; });
    aw('awClose').addEventListener('click', () => openWord(false));
    aw('awTranslate').addEventListener('click', async () => {
      const han = aw('awHan').value.trim();
      if (!han) return utils.toast('Nhập chữ Hán trước.');
      const [vi, en] = await Promise.all([
        aw('awMeaning').value.trim() ? null : window.flashcardAPI.translateText(han, 'vi'),
        aw('awEnglish').value.trim() ? null : window.flashcardAPI.translateText(han, 'en')
      ]);
      if (vi?.text) { aw('awMeaning').value = vi.text; awAuto.meaning = true; }
      if (en?.text) { aw('awEnglish').value = en.text; awAuto.english = true; }
      const err = (vi && !vi.text && vi.error) || (en && !en.text && en.error);
      if (err) utils.toast(`Không dịch được: ${err}`);
    });
    aw('awSave').addEventListener('click', async () => {
      const han = aw('awHan').value.trim();
      const pinyin = aw('awPinyin').value.trim();
      if (!han || !pinyin) return utils.toast('Cần nhập chữ Hán và Pinyin.');
      if (state.words.some(word => word.han === han)) return utils.toast('Từ này đã có trong danh sách.');
      state.words.push({
        id: `word-user-${Date.now()}`, han, pinyin,
        meaning: aw('awMeaning').value.trim(), english: aw('awEnglish').value.trim(), mastered: false,
        auto: { meaning: !!awAuto.meaning, english: !!awAuto.english }
      });
      await utils.saveWords(state);
      openWord(false);
      utils.updateStats(state);
      renderPanel();
      vocabulary.render();
      flashcard.render();
      utils.toast(`Đã thêm từ ${han}`);
    });
    utils.$('railReview').addEventListener('click', () => {
      utils.$('quizSource').value = 'unmastered';
      setView('quiz');
      quiz.start();
    });
    utils.$('actAdd').addEventListener('click', openAdd);
    utils.$('actImport').addEventListener('click', () => utils.$('importBtn').click());
    utils.$('actShuffle').addEventListener('click', () => utils.$('shuffleBtn').click());
    utils.$('actSettings').addEventListener('click', () => utils.$('settingsBtn').click());
    utils.$('panelSearch').addEventListener('input', renderPanel);
    [['tabAll', 'all'], ['tabReview', 'review']].forEach(([id, value]) => {
      utils.$(id).addEventListener('click', () => {
        panelFilter = value;
        utils.$('tabAll').classList.toggle('on', value === 'all');
        utils.$('tabReview').classList.toggle('on', value === 'review');
        renderPanel();
      });
    });
    document.querySelectorAll('.nav-item[data-view]').forEach(button => {
      button.addEventListener('click', () => setView(button.dataset.view));
    });
    utils.$('importBtn').addEventListener('click', importExcel);
    utils.$('emptyImportBtn').addEventListener('click', importExcel);
  }

  async function init() {
    bindNavigation();
    flashcard.bind();
    quiz.bind();
    settings.bind();
    sentence.bind();
    vocabulary.bind();
    write.bind();
    typing.bind();

    const [saved, savedSettings] = await Promise.all([
      window.FlashcardStorage.loadData(),
      window.FlashcardStorage.loadSettings()
    ]);

    state.words = saved?.words || [];
    state.sentences = saved?.sentences || [];
    state.settings = {
      autoNextCorrect: savedSettings?.autoNextCorrect !== false,
      useSamples: savedSettings?.useSamples !== false,
      showPinyin: savedSettings?.showPinyin !== false,
      theme: savedSettings?.theme === 'light' ? 'light' : 'dark',
      writeGhost: savedSettings?.writeGhost !== false,
      writeHover: savedSettings?.writeHover === true
    };
    applyTheme(state.settings.theme);
    if (window.innerWidth < 1300) { utils.$('app').classList.remove('info-open'); utils.$('infoBtn').classList.remove('on'); }

    utils.updateStats(state);
    flashcard.render();
    vocabulary.render();
    settings.render();
    renderPanel();
  }

  init().catch(error => {
    console.error(error);
    utils.toast(`Không thể khởi động ứng dụng: ${error.message}`);
  });
})();
