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
    stampBubbles();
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
    stampBubbles();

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
  let panelSort = 'default';
  // ---- chế độ đoạn chat mẫu: avatar lấy từ thư mục ảnh, chữ Hán chỉ hiện khi rê chuột ----
  state.avatars = [];
  async function loadAvatars() {
    try { state.avatars = ((await window.flashcardAPI.listAvatars()) || []).map(item => item.url); } catch { state.avatars = []; }
  }
  function photo(seed, name) {
    const box = document.createElement('span');
    box.className = 'ph-img';
    if (state.avatars.length) {
      const img = document.createElement('img');
      img.src = state.avatars[seed % state.avatars.length];
      img.alt = '';
      img.draggable = false;
      box.appendChild(img);
    } else {
      box.textContent = ([...name].find(ch => /\p{L}/u.test(ch)) || '?').toUpperCase();
      box.style.background = `hsl(${(seed * 47) % 360} 45% 48%)`;
    }
    return box;
  }
  function fakeAvatar(fake, index) {
    const wrap = document.createElement('div');
    wrap.className = 'av-chat' + (fake.members ? ' group' : '');
    if (!fake.members) { wrap.appendChild(photo(index * 3 + 1, fake.name)); return wrap; }
    [0, 1, 2].forEach(k => wrap.appendChild(photo(index * 3 + k * 2 + 1, fake.name)));
    const count = document.createElement('span');
    count.className = 'cnt';
    count.textContent = fake.members;
    wrap.appendChild(count);
    return wrap;
  }
  function applyFake(on, render = true) {
    state.settings.fakeChat = !!on;
    utils.$('app').classList.toggle('stealth', !!on);
    const btn = utils.$('fakeBtn');
    btn.classList.toggle('on', !!on);
    btn.dataset.tip = on ? 'Chế độ đoạn chat mẫu: đang BẬT (bấm để tắt)' : 'Chế độ đoạn chat mẫu: đang TẮT (bấm để bật)';
    if (render) renderPanel();
  }

  function renderPanel() {
    const list = utils.$('panelList');
    const q = utils.$('panelSearch').value.trim().toLowerCase();
    list.replaceChildren();
    const review = state.words.filter(w => !w.mastered).length;
    utils.$('headSub').textContent = `${state.words.length} từ vựng · ${state.words.length - review} đã thuộc`;
    utils.$('badge').textContent = review > 99 ? '99+' : review;
    utils.$('badge').classList.toggle('hidden', !review);
    renderInfo();
    const entries = state.words.map((word, index) => ({ word, index }));
    if (panelSort === 'pinyin') entries.sort((x, y) => String(x.word.pinyin).localeCompare(String(y.word.pinyin)));
    if (panelSort === 'recent') entries.reverse();
    entries.forEach(({ word, index }) => {
      if (panelFilter === 'review' && word.mastered) return;
      const hay = `${word.han} ${word.pinyin} ${word.meaning} ${word.english}`.toLowerCase();
      if (q && !hay.includes(q)) return;
      const fake = window.FlashcardFake.chat(index);
      const item = document.createElement('div');
      item.className = 'item' + (word.mastered ? ' done' : '') + (index === state.flashcard.index ? ' active' : '');
      const av = document.createElement('div'); av.className = 'avatar letter'; av.textContent = [...word.han][0] || '?';
      const text = document.createElement('div'); text.className = 'item-text';
      const top = document.createElement('div'); top.className = 'item-top';
      const fakeName = document.createElement('b'); fakeName.className = 'fake'; fakeName.textContent = fake.name;
      const realName = document.createElement('b'); realName.className = 'real';
      const han = document.createElement('span'); han.className = 'han'; han.textContent = word.han;
      realName.append(han, ` ${word.pinyin}`);
      const fakeWhen = document.createElement('span'); fakeWhen.className = 'when fake'; fakeWhen.textContent = fake.time;
      const realWhen = document.createElement('span'); realWhen.className = 'when real'; realWhen.textContent = word.mastered ? 'Đã thuộc' : 'Cần ôn';
      top.append(fakeName, realName, fakeWhen, realWhen);
      const prev = document.createElement('div'); prev.className = 'item-prev';
      const fakePrev = document.createElement('span'); fakePrev.className = 'fake'; fakePrev.textContent = fake.preview;
      const realPrev = document.createElement('span'); realPrev.className = 'real';
      if (word.meaning) window.FlashcardTrans.fill(realPrev, word, 'meaning');
      else if (word.english) window.FlashcardTrans.fill(realPrev, word, 'english');
      else realPrev.textContent = '—';
      prev.append(fakePrev, realPrev);
      if (!word.mastered) { const unread = document.createElement('i'); unread.className = 'unread fake'; unread.textContent = fake.unread; prev.appendChild(unread); }
      text.append(top, prev);
      item.append(av, fakeAvatar(fake, index), text);
      item.addEventListener('click', () => {
        state.flashcard.index = index;
        state.flashcard.flipped = false;
        setView(state.view === 'write' ? 'write' : 'flash');
      });
      list.appendChild(item);
    });
  }
  function stampBubbles() {
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
    document.querySelectorAll('.bubble:not(.flash-card):not(.write-board)').forEach(bubble => {
      if (!bubble.dataset.stamp) bubble.dataset.stamp = time;
    });
  }

  function renderInfo() {
    const grid = utils.$('infoRecent');
    grid.replaceChildren();
    const recent = state.words.slice(-8).reverse();
    recent.forEach(word => {
      const tile = document.createElement('button');
      tile.className = 'thumb';
      tile.textContent = [...word.han].slice(0, 2).join('');
      tile.title = `${word.han} ${word.pinyin || ''}`;
      tile.addEventListener('click', () => {
        state.flashcard.index = state.words.indexOf(word);
        state.flashcard.flipped = false;
        setView('flash');
      });
      grid.appendChild(tile);
    });
    utils.$('infoRecentBox').classList.toggle('hidden', !recent.length);
    const done = utils.$('infoDone');
    done.replaceChildren();
    const mastered = state.words.filter(word => word.mastered);
    if (!mastered.length) {
      const empty = document.createElement('div');
      empty.className = 'info-empty';
      empty.textContent = 'Chưa có từ nào đã thuộc.';
      done.appendChild(empty);
    }
    mastered.slice(0, 3).forEach(word => {
      const row = document.createElement('div');
      row.className = 'frow';
      const icon = document.createElement('div');
      icon.className = 'ficon';
      icon.textContent = [...word.han][0] || '?';
      const text = document.createElement('div');
      text.className = 'ftext';
      const title = document.createElement('b');
      title.textContent = `${word.han}  ${word.pinyin || ''}`;
      const sub = document.createElement('span');
      window.FlashcardTrans.fill(sub, word, 'meaning');
      text.append(title, sub);
      row.append(icon, text);
      done.appendChild(row);
    });
    utils.$('infoSentences').textContent = `${state.sentences.length} câu của bạn`;
    utils.$('infoTheme').textContent = state.settings.theme === 'light' ? 'Sáng' : 'Tối';
  }

  window.FlashcardPanel = { refresh: renderPanel };

  const THEME_ICON = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6L7 7m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'
  };
  function applyTheme(theme) {
    state.settings.theme = theme === 'dark' ? 'dark' : 'light';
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
    const closeMenus = () => ['sortMenu', 'moreMenu'].forEach(id => utils.$(id).classList.add('hidden'));
    document.addEventListener('click', closeMenus);
    utils.$('sortBtn').addEventListener('click', event => { event.stopPropagation(); const open = utils.$('sortMenu').classList.contains('hidden'); closeMenus(); utils.$('sortMenu').classList.toggle('hidden', !open); });
    utils.$('moreBtn').addEventListener('click', event => { event.stopPropagation(); const open = utils.$('moreMenu').classList.contains('hidden'); closeMenus(); utils.$('moreMenu').classList.toggle('hidden', !open); });
    utils.$('sortMenu').querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
      panelSort = button.dataset.sort;
      utils.$('sortBtn').firstChild.textContent = button.textContent === 'Mặc định' ? 'Phân loại ' : `${button.textContent} `;
      renderPanel();
    }));
    utils.$('moreShuffle').addEventListener('click', () => utils.$('shuffleBtn').click());
    utils.$('moreImport').addEventListener('click', () => utils.$('importBtn').click());
    utils.$('fakeBtn').addEventListener('click', async () => {
      applyFake(!state.settings.fakeChat);
      await window.FlashcardStorage.saveSettings(state.settings);
      if (state.settings.fakeChat && !state.avatars.length) utils.toast('Chưa có ảnh trong thư mục avatar: bấm "…" → "Mở thư mục ảnh avatar".');
    });
    utils.$('moreAvatarOpen').addEventListener('click', () => window.flashcardAPI.openAvatarFolder());
    utils.$('moreAvatarReload').addEventListener('click', async () => {
      await loadAvatars();
      renderPanel();
      utils.toast(state.avatars.length ? `Đã tải ${state.avatars.length} ảnh avatar` : 'Thư mục avatar đang trống');
    });
    utils.$('headSearch').addEventListener('click', () => utils.$('panelSearch').focus());
    document.querySelectorAll('.isec-h').forEach(head => head.addEventListener('click', () => head.parentElement.classList.toggle('collapsed')));
    utils.$('actAddWord').addEventListener('click', () => utils.$('railAdd').click());
    utils.$('actReview').addEventListener('click', () => utils.$('railReview').click());
    utils.$('actAddSentence').addEventListener('click', () => { setView('sentence'); utils.$('sentenceAdd').click(); });
    utils.$('actSentCount').addEventListener('click', () => setView('sentence'));
    utils.$('actAllWords').addEventListener('click', () => setView('vocab'));
    utils.$('actTheme').addEventListener('click', () => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark'));
    utils.$('actStudySettings').addEventListener('click', () => utils.$('settingsBtn').click());
    utils.$('actReset').addEventListener('click', async () => {
      if (!window.confirm('Đặt lại tiến độ: tất cả từ sẽ về trạng thái "cần ôn". Tiếp tục?')) return;
      state.words.forEach(word => { word.mastered = false; });
      await utils.saveWords(state);
      utils.updateStats(state); renderPanel(); vocabulary.render(); flashcard.render();
      utils.toast('Đã đặt lại tiến độ học');
    });
    utils.$('actClearSent').addEventListener('click', async () => {
      if (!state.sentences.length) return utils.toast('Chưa có câu nào do bạn thêm.');
      if (!window.confirm(`Xóa ${state.sentences.length} câu bạn đã thêm? (Câu mẫu có sẵn không bị xóa)`)) return;
      state.sentences = [];
      await utils.saveWords(state);
      sentence.start(); renderPanel();
      utils.toast('Đã xóa các câu đã thêm');
    });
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
      theme: savedSettings?.theme === 'dark' ? 'dark' : 'light',
      writeGhost: savedSettings?.writeGhost !== false,
      writeHover: savedSettings?.writeHover === true,
      fakeChat: savedSettings?.fakeChat === true
    };
    applyTheme(state.settings.theme);
    await loadAvatars();
    applyFake(state.settings.fakeChat, false);
    if (window.innerWidth < 1500) { utils.$('app').classList.remove('info-open'); utils.$('infoBtn').classList.remove('on'); }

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
