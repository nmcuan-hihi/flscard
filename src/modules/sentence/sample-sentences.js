(() => {
  // [tiếng Việt, các từ tiếng Trung tách bằng "/", pinyin cả câu]
  // Pinyin có thể viết theo từ hoặc theo âm tiết đều được, app tự căn vào từng ô chữ.
  const raw = [
    ['Đây là bạn học mới của tôi, cô ấy tên là Tiểu Mỹ.', '这是/我/的/新/同学/她/叫/小美', 'zhè shì wǒ de xīn tóngxué tā jiào xiǎoměi'],
    ['Mẹ tôi nói rằng em gái tôi rất đáng yêu.', '我/妈妈/说/我/妹妹/很/可爱', 'wǒ māma shuō wǒ mèimei hěn kěài'],
    ['Cuối tuần này chúng tôi định cùng nhau đi leo núi.', '这个/周末/我们/打算/一起/去/爬山', 'zhège zhōumò wǒmen dǎsuàn yìqǐ qù páshān'],
    ['Tôi muốn mua một chiếc đồng hồ để tặng cho bố.', '我/想/买/一/块/手表/送给/爸爸', 'wǒ xiǎng mǎi yí kuài shǒubiǎo sònggěi bàba'],
    ['Trong phòng có một chiếc tủ lạnh, bên trong có rất nhiều đồ uống.', '房间/里/有/一/个/冰箱/里面/有/很多/饮料', 'fángjiān lǐ yǒu yí ge bīngxiāng lǐmiàn yǒu hěn duō yǐnliào'],
    ['Tôi thích mùa xuân vì thời tiết rất dễ chịu.', '我/喜欢/春天/因为/天气/很/舒服', 'wǒ xǐhuan chūntiān yīnwèi tiānqì hěn shūfu'],
    ['Hôm nay bên ngoài rất lạnh, bạn nhớ mặc thêm áo nhé.', '今天/外面/很/冷/你/记得/多/穿/一/件/衣服', 'jīntiān wàimiàn hěn lěng nǐ jìde duō chuān yí jiàn yīfu'],
    ['Tôi đã chuẩn bị một món quà sinh nhật cho bạn từ lâu rồi.', '我/已经/准备/了/一/个/生日/礼物/送给/你', 'wǒ yǐjīng zhǔnbèi le yí ge shēngrì lǐwù sònggěi nǐ'],
    ['Bạn có biết người đàn ông đang đứng bên cạnh cô ấy là ai không?', '你/知道/站/在/她/旁边/的/男人/是/谁/吗', 'nǐ zhīdào zhàn zài tā pángbiān de nánrén shì shéi ma'],
    ['Tôi thường đạp xe đến công ty vì nhà tôi không xa lắm.', '我/常常/骑/自行车/去/公司/因为/我家/不/太/远', 'wǒ chángcháng qí zìxíngchē qù gōngsī yīnwèi wǒjiā bú tài yuǎn'],
    ['Trong tủ lạnh chỉ còn một ít sữa và nước uống.', '冰箱/里/只有/一点儿/牛奶/和/饮料/了', 'bīngxiāng lǐ zhǐyǒu yìdiǎnr niúnǎi hé yǐnliào le'],
    ['Tôi không biết bạn thích màu đỏ hay màu xanh.', '我/不知道/你/喜欢/红色/还是/绿色', 'wǒ bù zhīdào nǐ xǐhuan hóngsè háishi lǜsè'],
    ['Chiếc áo sơ mi này hơi đắt, có chiếc nào rẻ hơn không?', '这/件/衬衫/有点儿/贵/还有/便宜/一点儿/的/吗', 'zhè jiàn chènshān yǒudiǎnr guì hái yǒu piányi yìdiǎnr de ma'],
    ['Tôi vẫn chưa quyết định cuối tuần này sẽ đi đâu.', '我/还没/决定/这个/周末/去/哪儿', 'wǒ hái méi juédìng zhège zhōumò qù nǎr'],
    ['Nếu ngày mai thời tiết đẹp, chúng ta cùng nhau đi chạy bộ nhé.', '如果/明天/天气/好/我们/就/一起/去/跑步/吧', 'rúguǒ míngtiān tiānqì hǎo wǒmen jiù yìqǐ qù pǎobù ba'],
    ['Tôi đã đến Trung Quốc một lần và rất thích nơi đó.', '我/去过/中国/一次/我/很/喜欢/那个/地方', 'wǒ qùguò zhōngguó yí cì wǒ hěn xǐhuan nàge dìfang'],
    ['Ngày mai tôi phải đi thi khẩu ngữ, vì vậy tối nay cần chuẩn bị.', '明天/我/要/参加/口语考试/所以/今天/晚上/要/准备', 'míngtiān wǒ yào cānjiā kǒuyǔ kǎoshì suǒyǐ jīntiān wǎnshang yào zhǔnbèi'],
    ['Tôi rất có hứng thú với tiếng Trung và muốn học tốt hơn.', '我/对/汉语/很/感兴趣/想/学/得/更/好', 'wǒ duì hànyǔ hěn gǎn xìngqù xiǎng xué de gèng hǎo'],
    ['Sau này tôi hy vọng có thể trở thành một giáo viên tiếng Trung.', '以后/我/希望/能/成为/一/名/汉语/老师', 'yǐhòu wǒ xīwàng néng chéngwéi yì míng hànyǔ lǎoshī'],
    ['Anh ấy mỗi ngày đều dành thời gian giúp đỡ đồng nghiệp.', '他/每天/都/花/时间/帮助/同事', 'tā měitiān dōu huā shíjiān bāngzhù tóngshì'],
    ['Tôi thích chiếc xe đạp màu đỏ này hơn chiếc màu đen kia.', '我/更/喜欢/这/辆/红色/自行车/不/喜欢/那/辆/黑色/的', 'wǒ gèng xǐhuan zhè liàng hóngsè zìxíngchē bù xǐhuan nà liàng hēisè de'],
    ['Bạn có thể đợi tôi một chút được không? Tôi vẫn chưa chuẩn bị xong.', '你/可以/等/我/一下/吗/我/还没/准备/好', 'nǐ kěyǐ děng wǒ yíxià ma wǒ hái méi zhǔnbèi hǎo'],
    ['Tôi muốn mua một ít thịt bò và cá để nấu bữa tối.', '我/想/买/一些/牛肉/和/鱼/做/晚饭', 'wǒ xiǎng mǎi yìxiē niúròu hé yú zuò wǎnfàn'],
    ['Em trai tôi năm nay mười tuổi, rất thích chơi bóng đá.', '我/弟弟/今年/十/岁/很/喜欢/踢/足球', 'wǒ dìdi jīnnián shí suì hěn xǐhuan tī zúqiú'],
    ['Cô ấy vừa xinh đẹp vừa tốt bụng, mọi người đều thích cô ấy.', '她/又/漂亮/又/好/大家/都/喜欢/她', 'tā yòu piàoliang yòu hǎo dàjiā dōu xǐhuan tā'],
    ['Tôi muốn biết từ nhà bạn đến công ty mất bao lâu.', '我/想/知道/从/你家/到/公司/要/多长/时间', 'wǒ xiǎng zhīdào cóng nǐjiā dào gōngsī yào duō cháng shíjiān'],
    ['Hôm qua tôi đi mua báo và tình cờ gặp một người bạn cũ.', '昨天/我/去/买/报纸/的时候/遇到/了/一个/老/朋友', 'zuótiān wǒ qù mǎi bàozhǐ de shíhou yùdào le yí ge lǎo péngyou'],
    ['Bố tôi nói chiếc đồng hồ này rất tốt, tôi có thể mua nó.', '爸爸/说/这/块/手表/不错/我/可以/买', 'bàba shuō zhè kuài shǒubiǎo búcuò wǒ kěyǐ mǎi'],
    ['Tôi đã học tiếng Trung được một thời gian dài, nhưng vẫn cảm thấy có nhiều từ rất khó.', '我/学习/汉语/已经/很长时间/了/但是/还是/觉得/有/很多/词/很/难', 'wǒ xuéxí hànyǔ yǐjīng hěn cháng shíjiān le dànshì háishi juéde yǒu hěn duō cí hěn nán'],
    ['Ngày nghỉ tôi thường ở nhà đọc sách, nghe nhạc hoặc đi chơi với bạn bè.', '休息/的时候/我/常常/在家/看书/听音乐/或者/和/朋友/一起/出去/玩', 'xiūxi de shíhou wǒ chángcháng zàijiā kànshū tīng yīnyuè huòzhě hé péngyou yìqǐ chūqù wán']
  ];

  // ---- Căn pinyin vào từng ô chữ ------------------------------------------------------------
  // Pinyin có thể viết theo từ ("zhè shì") trong khi ô chữ gộp ("这是"), hoặc ngược lại. Hàm này
  // tách pinyin thành từng âm tiết rồi chia lại theo số chữ Hán của mỗi ô, nên luôn khớp đúng ô.
  const ONSETS = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w'];
  const FINALS = ['iong', 'uang', 'iang', 'ueng', 'ong', 'eng', 'ang', 'ian', 'iao', 'uai', 'uan', 'ing', 'ia', 'ie', 'iu', 'ua', 'uo', 'ui', 'un', 'ue', 'in', 'an', 'en', 'ai', 'ei', 'ao', 'ou', 'er', 'a', 'o', 'e', 'i', 'u'];
  const VOWELS = 'aeiou';
  const baseOf = ch => ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function splitWord(word) {
    const chars = [...word];
    const base = chars.map(baseOf).join('');
    if (base.length !== chars.length || /[^a-z]/.test(base)) return [word];
    const memo = new Map();
    function parse(p) {
      if (p === base.length) return [];
      if (memo.has(p)) return memo.get(p);
      let result = null;
      const starts = ONSETS.filter(on => base.startsWith(on, p)).map(on => on.length);
      starts.push(0);
      outer:
      for (const onLen of starts) {
        const q = p + onLen;
        for (const fin of FINALS) {
          if (!base.startsWith(fin, q)) continue;
          let end = q + fin.length;
          // âm cuối "r" (儿化 như nǎr, yìdiǎnr): dính vào âm tiết trước
          if (base[end] === 'r' && (end + 1 === base.length || !VOWELS.includes(base[end + 1]))) end += 1;
          const rest = parse(end);
          if (rest) { result = [[p, end], ...rest]; break outer; }
        }
      }
      memo.set(p, result);
      return result;
    }
    const spans = parse(0);
    return spans ? spans.map(([a, b]) => chars.slice(a, b).join('')) : [word];
  }

  function alignPinyin(tokens, pinyin) {
    const words = String(pinyin || '').trim().split(/\s+/).filter(Boolean);
    if (words.length === tokens.length) return words;           // đã đúng từng ô
    const syllables = [];                                         // { text, gap } — gap: đầu một từ pinyin mới
    words.forEach((word, w) => splitWord(word).forEach((text, k) => syllables.push({ text, gap: w > 0 && k === 0 })));
    const counts = tokens.map(t => [...t].length);
    let diff = counts.reduce((a, b) => a + b, 0) - syllables.length;
    for (let i = 0; i < tokens.length && diff > 0; i++) {         // 儿 hóa: 哪儿 = 1 âm tiết
      if (counts[i] > 1 && tokens[i].endsWith('儿')) { counts[i] -= 1; diff -= 1; }
    }
    if (diff !== 0) return tokens.map(() => '');                  // không căn được → để trống, tốt hơn hiện sai
    let at = 0;
    return counts.map(n => {
      const part = syllables.slice(at, at + n).map((syl, k) => (k && syl.gap ? ' ' : '') + syl.text).join('');
      at += n;
      return part;
    });
  }

  // Từ điển dùng cho ô gây nhiễu / câu tự thêm: lấy cách đọc xuất hiện nhiều nhất của mỗi từ
  const votes = new Map();
  const sentences = raw.map(([vi, seg, py], i) => {
    const s = seg.split('/');
    const p = alignPinyin(s, py);
    s.forEach((han, k) => {
      if (!p[k]) return;
      const entry = votes.get(han) || new Map();
      entry.set(p[k], (entry.get(p[k]) || 0) + 1);
      votes.set(han, entry);
    });
    return { id: `sample-${i}`, vi, zh: s.join(''), seg: s, py: p, builtin: true };
  });
  const lexicon = new Map();
  votes.forEach((entry, han) => {
    lexicon.set(han, [...entry.entries()].sort((a, b) => b[1] - a[1])[0][0]);
  });

  window.FlashcardSamples = { sentences, lexicon, alignPinyin };
})();
