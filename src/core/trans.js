(() => {
  // Hiện nhãn nhỏ "trans:" trước nội dung do Google dịch tự động điền
  function fill(el, word, field, text) {
    const value = text ?? word?.[field] ?? '';
    el.replaceChildren();
    if (value && word?.auto?.[field]) {
      const tag = document.createElement('small');
      tag.className = 'trans';
      tag.textContent = 'trans:';
      el.append(tag, ' ');
    }
    el.append(document.createTextNode(value));
  }
  window.FlashcardTrans = { fill };
})();
