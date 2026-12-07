(() => {
  // [tiếng Việt, các từ tiếng Trung tách bằng "/", pinyin từng từ cách nhau bằng khoảng trắng]
  const raw = [
    ['Tôi là học sinh.', '我/是/学生', 'wǒ shì xuésheng'],
    ['Bạn khỏe không?', '你/好/吗', 'nǐ hǎo ma'],
    ['Tôi rất khỏe.', '我/很/好', 'wǒ hěn hǎo'],
    ['Cảm ơn bạn.', '谢谢/你', 'xièxie nǐ'],
    ['Tôi yêu Việt Nam.', '我/爱/越南', 'wǒ ài yuènán'],
    ['Hôm nay là thứ hai.', '今天/星期一', 'jīntiān xīngqīyī'],
    ['Tôi muốn uống trà.', '我/想/喝/茶', 'wǒ xiǎng hē chá'],
    ['Bạn tên là gì?', '你/叫/什么/名字', 'nǐ jiào shénme míngzi'],
    ['Tôi tên là A Minh.', '我/叫/阿明', 'wǒ jiào āmíng'],
    ['Cô ấy là giáo viên của tôi.', '她/是/我/的/老师', 'tā shì wǒ de lǎoshī'],
    ['Tôi đang học tiếng Trung.', '我/在/学/中文', 'wǒ zài xué zhōngwén'],
    ['Bạn đi đâu?', '你/去/哪儿', 'nǐ qù nǎr'],
    ['Tôi đi đến trường.', '我/去/学校', 'wǒ qù xuéxiào'],
    ['Anh ấy ăn cơm.', '他/吃/饭', 'tā chī fàn'],
    ['Tôi không biết.', '我/不/知道', 'wǒ bù zhīdào'],
    ['Nhà tôi có bốn người.', '我/家/有/四/口/人', 'wǒ jiā yǒu sì kǒu rén'],
    ['Cái này bao nhiêu tiền?', '这个/多少/钱', 'zhège duōshao qián'],
    ['Tôi muốn mua một quyển sách.', '我/想/买/一/本/书', 'wǒ xiǎng mǎi yì běn shū'],
    ['Hôm nay thời tiết rất đẹp.', '今天/天气/很/好', 'jīntiān tiānqì hěn hǎo'],
    ['Ngày mai tôi đi làm.', '明天/我/去/上班', 'míngtiān wǒ qù shàngbān'],
    ['Cô ấy rất xinh đẹp.', '她/很/漂亮', 'tā hěn piàoliang'],
    ['Tôi thích uống cà phê.', '我/喜欢/喝/咖啡', 'wǒ xǐhuan hē kāfēi'],
    ['Tôi không thích ăn cay.', '我/不/喜欢/吃/辣', 'wǒ bù xǐhuan chī là'],
    ['Xin lỗi, tôi đến muộn rồi.', '对不起/我/来/晚/了', 'duìbuqǐ wǒ lái wǎn le'],
    ['Không sao đâu.', '没/关系', 'méi guānxi'],
    ['Ngày mai gặp lại.', '明天/见', 'míngtiān jiàn'],
    ['Bạn sống ở đâu?', '你/住/在/哪儿', 'nǐ zhù zài nǎr'],
    ['Tôi sống ở Thành phố Hồ Chí Minh.', '我/住/在/胡志明市', 'wǒ zhù zài húzhìmíngshì'],
    ['Tôi muốn đi du lịch Trung Quốc.', '我/想/去/中国/旅游', 'wǒ xiǎng qù zhōngguó lǚyóu'],
    ['Bạn là người Việt Nam phải không?', '你/是/越南人/吗', 'nǐ shì yuènánrén ma'],
    ['Hôm nay tôi cùng bạn đi siêu thị mua rất nhiều đồ ăn.', '今天/我/和/朋友/一起/去/超市/买/了/很多/吃的', 'jīntiān wǒ hé péngyou yìqǐ qù chāoshì mǎi le hěnduō chīde'],
    ['Vì trời mưa nên chúng tôi không đi công viên.', '因为/下雨/所以/我们/没/去/公园', 'yīnwèi xiàyǔ suǒyǐ wǒmen méi qù gōngyuán'],
    ['Nếu ngày mai không mưa, tôi sẽ đi chơi với bạn.', '如果/明天/不/下雨/我/就/和/你/一起/去/玩', 'rúguǒ míngtiān bù xiàyǔ wǒ jiù hé nǐ yìqǐ qù wán'],
    ['Tôi học tiếng Trung đã hai năm rồi.', '我/学习/汉语/已经/两年/了', 'wǒ xuéxí hànyǔ yǐjīng liǎngnián le'],
    ['Anh ấy vừa làm việc vừa học tiếng Anh.', '他/一边/工作/一边/学/英语', 'tā yìbiān gōngzuò yìbiān xué yīngyǔ'],
    ['Bạn có thể nói chậm hơn một chút được không?', '你/能/说/慢/一点儿/吗', 'nǐ néng shuō màn yìdiǎnr ma'],
    ['Tôi nghe nói quán ăn gần trường học rất ngon.', '我/听说/学校/附近/的/饭馆/很/好吃', 'wǒ tīngshuō xuéxiào fùjìn de fànguǎn hěn hǎochī'],
    ['Mẹ tôi mỗi ngày đều nấu cơm cho cả nhà.', '我/妈妈/每天/都/给/全家人/做饭', 'wǒ māma měitiān dōu gěi quánjiārén zuòfàn'],
    ['Cuối tuần chúng tôi định đi du lịch Đà Nẵng.', '周末/我们/打算/去/岘港/旅游', 'zhōumò wǒmen dǎsuàn qù xiàngǎng lǚyóu'],
    ['Tôi vừa về đến nhà thì trời bắt đầu mưa.', '我/刚/到家/天/就/开始/下雨/了', 'wǒ gāng dàojiā tiān jiù kāishǐ xiàyǔ le'],
    ['Công ty của anh ấy cách nhà tôi không xa lắm.', '他/的/公司/离/我家/不/太/远', 'tā de gōngsī lí wǒjiā bú tài yuǎn'],
    ['Xin hỏi, từ đây đến ga tàu điện ngầm đi thế nào?', '请问/从/这儿/到/地铁站/怎么/走', 'qǐngwèn cóng zhèr dào dìtiězhàn zěnme zǒu'],
    ['Tôi thấy tiếng Trung khó nhưng rất thú vị.', '我/觉得/中文/很/难/但是/很/有意思', 'wǒ juéde zhōngwén hěn nán dànshì hěn yǒuyìsi'],
    ['Bạn ăn sáng chưa? Tôi mời bạn ăn phở nhé.', '你/吃/早饭/了/吗/我/请/你/吃/河粉/吧', 'nǐ chī zǎofàn le ma wǒ qǐng nǐ chī héfěn ba'],
    ['Dù rất bận, anh ấy vẫn dành thời gian cho gia đình.', '虽然/他/很/忙/但是/还是/有/时间/陪/家人', 'suīrán tā hěn máng dànshì háishi yǒu shíjiān péi jiārén'],
    ['Tôi hy vọng một ngày nào đó có thể sang Trung Quốc du học.', '我/希望/有/一天/能/去/中国/留学', 'wǒ xīwàng yǒu yìtiān néng qù zhōngguó liúxué'],
    ['Ngày nghỉ tôi thường ở nhà đọc sách, xem phim và nghe nhạc.', '休息/的/时候/我/常常/在家/看书/看/电影/听/音乐', 'xiūxi de shíhou wǒ chángcháng zàijiā kànshū kàn diànyǐng tīng yīnyuè'],
    ['Hôm qua tôi ngủ rất muộn nên sáng nay không dậy nổi.', '昨天/我/睡/得/很/晚/所以/今天/早上/起不来', 'zuótiān wǒ shuì de hěn wǎn suǒyǐ jīntiān zǎoshang qǐbulái']
  ];
  const lexicon = new Map();
  const sentences = raw.map(([vi, seg, py], i) => {
    const s = seg.split('/');
    const p = py.split(' ');
    s.forEach((han, k) => lexicon.set(han, p[k] || ''));
    return { id: `sample-${i}`, vi, zh: s.join(''), seg: s, py: p, builtin: true };
  });
  window.FlashcardSamples = { sentences, lexicon };
})();
