(() => {
  // Tên + số thành viên (0 = chat 1-1). Chỉ là dữ liệu mẫu để ngụy trang, không liên quan người thật.
  const chats = [
    ['Lớp 12A3 - Ôn thi', 18], ['Mẹ yêu', 0], ['Hội bạn thân', 6], ['Anh Hai', 0], ['Team Marketing Q4', 21],
    ['Bạn Minh Anh', 0], ['Gia Đình hạnh phúc', 5], ['Chị Lan - Kế toán', 0], ['CLB Bóng đá phố', 14], ['Quang Huy', 0],
    ['Nhóm đồ án CNTT', 9], ['Khánh Linh', 0], ['Phòng trọ 302', 4], ['Thầy Hùng', 0], ['Cầu lông cuối tuần', 12],
    ['Bé Na', 0], ['Công ty - Thông báo', 87], ['Đức Anh', 0], ['Review phim cuối tuần', 7], ['Ngọc Trâm', 0],
    ['Nhóm học tiếng Anh', 11], ['Bố', 0], ['Tuấn - Đồng nghiệp', 0], ['Hội đi phượt', 16]
  ];
  const previews = [
    'ok nha', 'mai mấy giờ đi?', 'Bạn: đã gửi file rồi nha', 'chuyển tiền r nha', 'Bạn: thankiuuu', 'Bạn: [Sticker]',
    '[Hình ảnh]', 'Cuộc gọi video đến', 'haha thật á?', 'tối nay họp lúc 8h nhé', 'Bạn: 👍', 'mình gửi bài tập rồi nè',
    'ừ để mình xem lại', 'Bạn: ok bạn', 'nhớ mang theo áo mưa', 'cảm ơn nhiều nha', 'đang trên đường tới',
    'chiều nay rảnh không?', 'Bạn: để mai nói tiếp nhé', '[File] bao_cao_tuan.pdf'
  ];
  const times = ['vài giây', '2 phút', '15 phút', '31 phút', '1 giờ', '2 giờ', '3 giờ', '5 giờ', 'Hôm qua', 'T4', 'T3', '09/12'];

  // Cố định theo chỉ số từ → danh sách luôn giống nhau mỗi lần mở app
  function chat(index) {
    const n = chats.length;
    const [base, members] = chats[(index * 7 + 3) % n];
    const round = Math.floor(index / n);
    return {
      name: round ? `${base} ${round + 1}` : base,
      members,
      preview: previews[(index * 5 + 2) % previews.length],
      time: times[Math.min(times.length - 1, Math.floor(index / 2) % times.length)],
      unread: 1 + (index % 3)
    };
  }
  window.FlashcardFake = { chat };
})();
