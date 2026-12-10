    /* =========================================================================
       LEGAL in Vietnamese (Dec 10 2026, Inna: "Vietnamese for Terms/Privacy"). The same Terms + Privacy as zz_legal.js,
       written in Vietnamese; legalText() uses it when the site is in Vietnamese. The English text stays the official
       one (a note at the top says so). **Changing a rule in zz_legal.js means changing it here too.**
       ========================================================================= */
    window.legalTextVi = function (kind, L, h, p, li) {
      const upd = 'Tháng 11 năm 2026';
      const note = p('<i>Bản tiếng Việt giúp bạn đọc dễ hơn. Nếu có chỗ nào khác nhau, bản tiếng Anh là bản chính thức.</i>');
      if (kind === 'privacy') return `${note}
        ${p(`<b>Cập nhật lần cuối:</b> ${upd}. Chính sách Quyền riêng tư này cho biết ${L.site} ("chúng tôi") thu thập gì khi bạn dùng trang, để làm gì, và bạn có những lựa chọn nào.`)}
        ${h('Ai có thể dùng GameHub')}${p(`${L.site} dành cho người <b>từ 13 tuổi trở lên</b>. Chúng tôi không cố ý thu thập thông tin cá nhân của trẻ dưới 13 tuổi. Nếu bạn nghĩ một trẻ dưới 13 tuổi đã gửi thông tin cho chúng tôi, hãy email tới ${L.contact} và chúng tôi sẽ xóa thông tin đó.`)}
        ${h('Chúng tôi thu thập gì')}${li([
          '<b>Tên người chơi và ảnh đại diện</b> của bạn, người chơi khác có thể thấy.',
          '<b>Tiến độ chơi</b>: XP, cấp độ, thống kê, chuỗi ngày chơi, lịch sử trận và bảng xếp hạng.',
          '<b>Địa chỉ email</b>, chỉ khi bạn tạo tài khoản (bằng email và mật khẩu, hoặc bằng Google). Nếu dùng Google, chúng tôi nhận email và hồ sơ cơ bản từ Google; chúng tôi không bao giờ thấy mật khẩu Google của bạn.',
          '<b>Tin nhắn trò chuyện</b> bạn gửi trong khung chat chung, chat trò chơi và chat bàn chơi, cùng những báo cáo bạn gửi về tin nhắn.',
          '<b>Dữ liệu kỹ thuật cơ bản</b> cần để chạy trò chơi online, ví dụ lần cuối bạn kết nối vào một ván.',
        ])}
        ${p('Chúng tôi <b>không</b> thu thập thông tin thanh toán, vị trí hay danh bạ của bạn, và trang không có công cụ theo dõi quảng cáo.')}
        ${h('Chúng tôi dùng thông tin để làm gì')}${li(['Để chạy trò chơi, phòng chơi, trò chuyện, bảng xếp hạng.', 'Để lưu tiến độ, giúp bạn chơi tiếp trên bất kỳ thiết bị nào.', 'Để giữ trang an toàn: lọc từ ngữ thô tục, hạn chế tin rác và xem xét tin nhắn bị báo cáo.', 'Để trả lời khi bạn liên hệ với chúng tôi.'])}
        ${p('Chúng tôi <b>không</b> bán thông tin cá nhân của bạn và không chia sẻ nó cho mục đích quảng cáo.')}
        ${h('Thông tin được lưu ở đâu')}${p('Dữ liệu online được lưu tại nhà cung cấp máy chủ và cơ sở dữ liệu của chúng tôi (Supabase), bên này xử lý dữ liệu thay mặt chúng tôi. Một số dữ liệu, như cài đặt và tiến độ của khách, cũng được lưu ngay trong trình duyệt của bạn. Khách được cấp một tài khoản ẩn danh không gắn với địa chỉ email nào.')}
        ${h('Chúng tôi giữ thông tin bao lâu')}${p('Chúng tôi giữ dữ liệu tài khoản khi tài khoản còn tồn tại. Tin nhắn trò chuyện có thể bị xóa dần theo thời gian. Dữ liệu khách không gắn với tài khoản có thể bị xóa sau một thời gian dài không hoạt động.')}
        ${h('Lựa chọn và quyền của bạn')}${li(['Bạn có thể đổi tên người chơi và ảnh đại diện bất cứ lúc nào.', `Bạn có thể yêu cầu xem, sửa hoặc xóa dữ liệu tài khoản bằng cách email tới ${L.contact}. Chúng tôi sẽ trả lời trong vòng 30 ngày.`, 'Bạn có thể xóa dữ liệu lưu trong trình duyệt qua phần cài đặt của trình duyệt.', 'Tùy nơi bạn sống (ví dụ bang California), bạn có thể có thêm quyền theo luật địa phương. Chúng tôi sẽ tôn trọng các quyền đó.'])}
        ${h('Bảo mật')}${p('Chúng tôi dùng các biện pháp bảo vệ thông thường (kết nối mã hóa và quy tắc truy cập riêng cho từng tài khoản), nhưng không dịch vụ online nào an toàn tuyệt đối. Hãy dùng một mật khẩu bạn không dùng ở nơi khác.')}
        ${h('Thay đổi')}${p('Nếu chúng tôi thay đổi chính sách này, ngày ở đầu trang sẽ được cập nhật. Những thay đổi lớn cũng sẽ được thông báo trên trang.')}
        ${h('Liên hệ')}${p(`${L.owner} · ${L.contact}`)}`;
      return `${note}
        ${p(`<b>Cập nhật lần cuối:</b> ${upd}. Điều khoản này là thỏa thuận giữa bạn và ${L.owner} ("chúng tôi") về việc dùng ${L.site}. Khi dùng trang, bạn đồng ý với các điều khoản này.`)}
        ${h('1. Ai có thể chơi')}${p(`Bạn phải <b>từ 13 tuổi trở lên</b> để dùng ${L.site}. Nếu bạn dưới 18 tuổi, hãy chắc rằng bố mẹ hoặc người giám hộ đồng ý cho bạn dùng trang.`)}
        ${h('2. Tài khoản của bạn')}${li(['Bạn có thể chơi với tư cách khách hoặc tạo tài khoản. Hãy giữ kín mật khẩu; bạn chịu trách nhiệm về những gì xảy ra trên tài khoản của mình.', 'Hãy chọn tên người chơi không xúc phạm ai và không giả làm người khác. Chúng tôi có thể đổi hoặc xóa những tên vi phạm.', 'Mỗi người một tài khoản. Không mua, bán hay dùng chung tài khoản.'])}
        ${h('3. Chơi công bằng và tử tế')}${p('Khi chơi hoặc trò chuyện, bạn đồng ý không:')}${li(['quấy rối, bắt nạt, đe dọa hay dùng lời lẽ thù ghét với bất kỳ ai;', 'chia sẻ thông tin cá nhân của bất kỳ ai (kể cả số điện thoại hay địa chỉ của chính bạn) trong khung chat;', 'gian lận, dùng bot hay công cụ tự động, lợi dụng lỗi, hoặc làm sai lệch bảng xếp hạng (ví dụ cố tình thua cho bạn bè);', 'spam, quảng cáo, hoặc đăng đường dẫn tới nội dung độc hại hay người lớn;', 'tìm cách phá, làm quá tải hay tấn công trang.'])}
        ${p('Chúng tôi có thể xóa tin nhắn, đặt lại thống kê, hoặc tạm khóa hay đóng tài khoản vi phạm những quy định này.')}
        ${h('4. Chip, XP và bảng xếp hạng không có giá trị tiền')}${p(`Chip, XP, cấp độ, huy hiệu và bảng xếp hạng trong ${L.site} chỉ để vui. Chúng <b>không thể</b> mua, bán hay đổi ra tiền hoặc giải thưởng. Poker và Blackjack chỉ dùng chip chơi; ${L.site} không có cờ bạc bằng tiền thật.`)}
        ${h('5. Nội dung và bản quyền của chúng tôi')}${p(`© ${new Date().getFullYear()} ${L.owner}. Bảo lưu mọi quyền. Tên và logo ${L.site}, tên các trò chơi, phần chữ luật chơi, hình vẽ, nhân vật, pixel art, âm thanh, nhạc và mã nguồn thuộc về ${L.owner} và được luật bản quyền bảo vệ. Bạn được chơi và chia sẻ đường dẫn tới trang, nhưng không được sao chép, tải về để đăng lại, bán, hay làm phiên bản riêng của trang hoặc bất kỳ phần nào của nó khi chưa có sự cho phép bằng văn bản của chúng tôi.`)}${p('Các trò chơi của chúng tôi là sáng tác riêng: một số lấy cảm hứng từ những thể loại quen thuộc (ví dụ trò mua bán đất hay trò vai trò bí mật), nhưng dùng tên, cách viết luật, nhân vật và hình vẽ của riêng mình. Chúng không liên kết với, cũng không được bảo trợ bởi, nhà sản xuất của bất kỳ trò chơi nào khác.')}${p(`Nếu bạn cho rằng trên ${L.site} có thứ dùng tác phẩm của bạn khi chưa được phép, hãy liên hệ ${L.contact} và chúng tôi sẽ xem xét ngay.`)}${h('6. Nội dung của bạn')}${p('Bạn vẫn sở hữu những gì bạn viết và vẽ (như tin nhắn và hình vẽ trong Vẽ & Đoán), nhưng bạn cho phép chúng tôi hiển thị chúng cho người chơi khác trong trò chơi.')}
        ${h('7. Thay đổi và khả năng truy cập')}${p(`Chúng tôi có thể cập nhật, thêm hoặc bỏ trò chơi và tính năng bất cứ lúc nào. Chúng tôi cố gắng để ${L.site} chạy ổn định, nhưng đôi khi trang có thể không truy cập được, và tiến độ online đôi khi có thể bị mất.`)}
        ${h('8. Miễn trừ và giới hạn trách nhiệm')}${p(`${L.site} được cung cấp "như hiện có", không kèm bất kỳ bảo đảm nào. Trong phạm vi pháp luật cho phép, chúng tôi không chịu trách nhiệm về thiệt hại gián tiếp, và tổng trách nhiệm của chúng tôi với bạn không quá 50 đô la Mỹ.`)}
        ${h('9. Ngừng sử dụng')}${p(`Bạn có thể ngừng dùng ${L.site} bất cứ lúc nào và yêu cầu xóa tài khoản qua ${L.contact}. Chúng tôi có thể tạm khóa hoặc chấm dứt quyền truy cập của bất kỳ ai vi phạm Điều khoản này.`)}
        ${h('10. Luật áp dụng')}${p('Điều khoản này tuân theo luật của bang Indiana, Hoa Kỳ, không xét đến các quy tắc xung đột pháp luật.')}
        ${h('11. Thay đổi Điều khoản')}${p('Nếu chúng tôi thay đổi Điều khoản, ngày ở đầu trang sẽ được cập nhật. Nếu bạn tiếp tục dùng trang sau khi thay đổi, nghĩa là bạn chấp nhận Điều khoản mới.')}
        ${h('Liên hệ')}${p(`${L.owner} · ${L.contact}`)}`;
    };
