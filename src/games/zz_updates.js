    /* =========================================================================
       UPDATE LOG (Nov 2026, Inna: "a small section at the bottom of the page; click it to see the update log with dates")
       "What's new" in the footer (and the side menu) opens a pop-up listing every update, newest first.
       Each entry: { date, en: [title, ...items], vi: [title, ...items] }. Add new updates at the TOP.
       Written for players: what changed for them, no technical words.
       ========================================================================= */
    window.UPDATES = [
      { date: '2026-12-07', id: '2026-12-07d',
        en: ['Games picked for you',
          'The games on the home page are now in your own order: the games you play most, and ones like them, come first.',
          "Brand-new games you haven't tried yet show near the top, and the order freshens up every week."],
        vi: ['Trò chơi dành riêng cho bạn',
          'Các trò trên trang chủ giờ được xếp theo riêng bạn: trò bạn chơi nhiều nhất và những trò tương tự sẽ hiện trước.',
          'Trò mới mà bạn chưa thử sẽ ở gần đầu, và thứ tự được làm mới mỗi tuần.'] },
      { date: '2026-12-07', id: '2026-12-07c',
        en: ['New game: Era Siege',
          'Send soldiers across the battlefield and knock down the enemy fort. Fighters beat ranged soldiers, ranged beat heavies, heavies beat fighters.',
          'Defeat enemies for gold and experience, then advance from the Cave era to the Kingdom era for stronger soldiers. Build turrets and call down Boulder Fall or Arrow Storm.',
          'Play the computer (Easy, Normal or Hard), or a friend online in a private room.'],
        vi: ['Trò chơi mới: Công Thành',
          'Gửi lính băng qua chiến trường và phá sập pháo đài địch. Cận chiến thắng tầm xa, tầm xa thắng hạng nặng, hạng nặng thắng cận chiến.',
          'Hạ địch để có vàng và kinh nghiệm, rồi lên từ thời Đồ Đá đến thời Vương Quốc để có lính mạnh hơn. Xây tháp canh và gọi Mưa Đá Tảng hoặc Mưa Tên.',
          'Đấu với máy (Dễ, Vừa hoặc Khó), hoặc với bạn bè online trong phòng riêng.'] },
      { date: '2026-12-07', id: '2026-12-07b',
        en: ['Rewards for every game',
          'After each game you now see what you earned: points, XP, your level bar filling up, and a big LEVEL UP moment with something new to unlock.',
          "Daily missions (3 new ones every day), a streak for playing days in a row (shields save a missed day), and a weekly rank: Bronze, Silver, Gold or Diamond.",
          'Free chests with frames, name colours and titles to wear. Other players see them on your player card. Everything is earned by playing, never bought.',
          'Combos in Trivia Rush, Word Connect, Pool, Bowling, Chess and Checkers: keep the good moves coming to go ON FIRE. Open Rewards in the side menu.'],
        vi: ['Phần thưởng cho mọi trò chơi',
          'Sau mỗi ván bạn sẽ thấy mình nhận được gì: điểm, XP, thanh cấp độ đầy dần và khoảnh khắc LÊN CẤP với món mới được mở khóa.',
          'Nhiệm vụ hằng ngày (3 nhiệm vụ mới mỗi ngày), chuỗi ngày chơi liên tiếp (khiên giữ chuỗi khi lỡ 1 ngày) và hạng tuần: Đồng, Bạc, Vàng hoặc Kim cương.',
          'Rương miễn phí với khung ảnh, màu tên và danh hiệu. Người khác sẽ thấy trên thẻ người chơi của bạn. Tất cả đều nhận được khi chơi, không bao giờ phải mua.',
          'Combo trong Đố Vui Nhanh, Nối Chữ, Bi-a, Bowling, Cờ Vua và Cờ Đam: liên tục đi nước hay để ON FIRE. Mở Phần thưởng ở menu bên.'] },
      { date: '2026-12-07',
        en: ['New game: Dig Deep',
          'Type the answer nobody else thinks of! Each prompt, like "Name a fruit that is red", gets one answer: the fewer players who say it, the deeper your drill digs.',
          "Today's dig: the same 7 prompts for everyone, a new dig every day. Keep your streak and copy your result to show friends. Prompts in English or Vietnamese.",
          'Play with friends too: if two of you give the same answer, you both dig only half.'],
        vi: ['Trò mới: Đào Sâu',
          'Gõ câu trả lời mà không ai nghĩ ra! Mỗi câu hỏi, như "Kể tên một món ăn có nước dùng", bạn trả lời một lần: càng ít người trả lời giống bạn, mũi khoan càng đào sâu.',
          'Lượt hôm nay: 7 câu giống nhau cho mọi người, mỗi ngày một lượt mới. Giữ chuỗi ngày và sao chép kết quả để khoe bạn bè. Câu hỏi tiếng Anh hoặc tiếng Việt.',
          'Chơi cùng bạn bè: nếu hai người trùng câu trả lời, cả hai chỉ đào được một nửa.'] },
      { date: '2026-12-04',
        en: ['Rematch for everyone, and best of 3 / 5',
          'After an online game every player now gets a Rematch button straight away, not just the first player. One tap and the whole table starts again.',
          'Four-in-a-Row: choose MATCH: One game, Best of 3 or Best of 5. Players take turns going first and the score is kept between games.'],
        vi: ['Ai cũng có nút Đấu lại, thêm trận thắng 2/3, 3/5',
          'Sau một ván online, mọi người chơi đều thấy nút Đấu lại ngay, không chỉ người đầu tiên. Bấm một cái là cả bàn chơi lại.',
          'Bốn Quân Liền: chọn TRẬN ĐẤU: Một ván, Thắng 2/3 hoặc Thắng 3/5. Hai người lần lượt đi trước và tỉ số được giữ giữa các ván.'] },
      { date: '2026-12-03',
        en: ['Type your bet, and hosts can remove players',
          'Poker and Blackjack: type how much you want to bet (the slider is gone). The − / + buttons and Min, ½ pot, Pot and All in still work, and Enter places the bet.',
          'The host of an online game can remove a player during the game: tap their name tag, or open CHAT → Friends → At this table, and press Remove. A computer player takes their seat.',
          'Badges like BLUFF KING no longer blink every time someone makes a move.'],
        vi: ['Gõ số tiền cược, chủ phòng có thể mời người chơi ra',
          'Poker và Blackjack: gõ số tiền bạn muốn cược (thanh kéo đã bỏ). Nút − / + cùng Min, ½ pot, Pot và All in vẫn dùng được, Enter để đặt cược.',
          'Chủ phòng của ván online có thể mời một người chơi ra giữa ván: chạm vào bảng tên của họ, hoặc mở CHAT → Bạn bè → Tại bàn này, rồi bấm Mời ra. Máy sẽ ngồi thay.',
          'Các huy hiệu như BLUFF KING không còn nhấp nháy mỗi khi có người đi.'] },
      { date: '2026-12-02', id: '2026-12-02c',
        en: ['Case Files: feels like the real job',
          'New look for every room: wallpaper, wood panelling, lamp light and shadows. Things lift a little when you point at them.',
          'Security cameras play smoothly: people walk from place to place, the clock shows seconds, and you can zoom in and change the speed.',
          'A case now arrives as a folder stamped CONFIDENTIAL, the lab phones you with its results, suspects flinch when you catch them out, and solving a case gives you a police report with your detective rank.',
          'The evidence board grows to fit every card you pin.',
          'The Night Gallery and the New Year\'s Eve case are harder now: 4 pieces of evidence to accuse, only 2 hints, a wrong accusation costs 2 stars and doesn\'t say what was wrong, and in the Gallery the thief keeps a hood up on camera. Look at the shoes. The Harbor Pearl stays the easy first case.'],
        vi: ['Hồ Sơ Vụ Án: như làm thám tử thật',
          'Mọi căn phòng có diện mạo mới: giấy dán tường, ốp gỗ, ánh đèn và bóng đổ. Đồ vật nhấc nhẹ lên khi bạn chỉ vào.',
          'Camera an ninh phát mượt: người đi lại từ chỗ này sang chỗ khác, đồng hồ có giây, bạn có thể phóng to và đổi tốc độ.',
          'Vụ án mở ra như một tập hồ sơ đóng dấu MẬT, phòng xét nghiệm gọi điện báo kết quả, nghi phạm giật mình khi bị bắt bài, và phá án xong bạn nhận biên bản kèm cấp bậc thám tử.',
          'Bảng chứng cứ tự nới rộng để hiện mọi thẻ bạn ghim.',
          'Phòng Tranh Lúc Nửa Đêm và Vàng Đêm Giao Thừa khó hơn: cần 4 bằng chứng để buộc tội, chỉ 2 gợi ý, buộc tội sai trừ 2 sao và không nói sai ở đâu, còn ở Phòng Tranh kẻ trộm trùm mũ trước camera. Hãy nhìn đôi giày. Viên Ngọc Bến Cảng vẫn là vụ dễ để làm quen.'] },
      { date: '2026-12-02', id: '2026-12-02b',
        en: ['Case Files in Vietnamese',
          'Every case can now be played in Vietnamese: "The Harbor Pearl" and "The Night Gallery" are fully translated, from the briefing and the rooms to the documents, interviews and the final reveal.',
          'Switch the language any time with EN / VI, even in the middle of a case: nothing you found is lost.'],
        vi: ['Hồ Sơ Vụ Án bằng tiếng Việt',
          'Giờ mọi vụ án đều chơi được bằng tiếng Việt: "Viên Ngọc Bến Cảng" và "Phòng Tranh Lúc Nửa Đêm" đã được dịch đầy đủ, từ phần tóm tắt, các căn phòng đến giấy tờ, lời khai và màn công bố cuối cùng.',
          'Đổi ngôn ngữ bất cứ lúc nào bằng nút EN / VI, kể cả giữa vụ án: những gì bạn đã tìm được vẫn còn nguyên.'] },
      { date: '2026-12-02',
        en: ['Case Files: a big Tết case',
          'New big case "Gold on New Year\'s Eve": ten taels of gold vanish from under the ancestor altar during a power cut on New Year\'s Eve, at an old villa in Đà Lạt.',
          'Three chapters, a different culprit each time, locks that need a code from your partner, a lab that takes a chapter to answer, and your progress is saved so you can finish another day.'],
        vi: ['Hồ Sơ Vụ Án: vụ án lớn ngày Tết',
          'Vụ án lớn mới "Vàng Đêm Giao Thừa": mười cây vàng biến mất khỏi ngăn kéo bàn thờ trong lúc cúp điện đêm Giao thừa, ở một biệt thự cổ tại Đà Lạt.',
          'Ba chương, mỗi lần chơi một thủ phạm khác, ổ khóa cần mã số từ cộng sự, phòng lab trả kết quả ở chương sau, và tiến độ được lưu để chơi tiếp hôm khác.'] },
      { date: '2026-12-01', id: '2026-12-01-geo',
        en: ['Where Am I?: sharper streets',
          'Blurry, grainy night-time pictures are gone. Every place is now a clear daytime 360° view from a good camera.'],
        vi: ['Tôi Ở Đâu?: đường phố rõ nét hơn',
          'Đã bỏ những ảnh chụp ban đêm bị mờ và nhiễu hạt. Mọi địa điểm giờ là ảnh 360° ban ngày rõ nét, chụp bằng máy tốt.'] },
      { date: '2026-12-01',
        en: ['Smoother everywhere',
          'Buttons and game tiles now press and lift softly, pages and pop-ups glide in, and lists appear one after another.',
          'Numbers on your profile count up, the turn timer runs smoothly round the name tag, and notices, the phone menu and chat messages slide into place.'],
        vi: ['Mượt mà hơn ở mọi nơi',
          'Nút bấm và ô trò chơi giờ nhấn và nổi lên nhẹ nhàng, các trang và cửa sổ hiện ra mượt mà, danh sách lần lượt xuất hiện.',
          'Số trên hồ sơ của bạn đếm dần lên, đồng hồ lượt chạy mượt quanh thẻ tên, thông báo, menu điện thoại và tin nhắn trò chuyện trượt vào nhẹ nhàng.'] },
      { date: '2026-11-30', id: '2026-11-30-geo',
        en: ['Where Am I?: full-screen streets, all in 360°',
          'The street now fills your screen on computers. The map waits in the corner and smoothly grows when you point at it.',
          'Every place is now a full 360° view you can turn all the way round and walk along.',
          '250 places now: over 110 new streets in cities around the world, with several spots in big cities.'],
        vi: ['Tôi Ở Đâu?: đường phố toàn màn hình, tất cả đều 360°',
          'Trên máy tính, con đường giờ chiếm cả màn hình. Bản đồ nằm ở góc và mượt mà to lên khi bạn rê chuột vào.',
          'Mọi địa điểm giờ đều là ảnh 360° mà bạn có thể xoay một vòng và đi dọc con đường.',
          '250 địa điểm: hơn 110 con đường mới ở các thành phố khắp thế giới, thành phố lớn có nhiều điểm khác nhau.'] },
      { date: '2026-11-29',
        en: ['New music: Nonstop Remix',
          'A party remix is now in Sound & Music. Pick "Nonstop Remix" under Which music to play it on the menus and during games.'],
        vi: ['Nhạc mới: Nonstop Remix',
          'Đã có bản nonstop quẩy trong Âm thanh & Nhạc. Chọn "Nonstop Remix" ở mục Chọn nhạc để nghe ở menu và trong lúc chơi.'] },
      { date: '2026-11-28', id: '2026-11-28i',
        en: ['Where Am I?: fits every screen, walk everywhere',
          'The game now fits every screen: on computers the street is on the left and the map on the right; phones show the street on top and the map below, with nothing to scroll.',
          'Every place is now on a street you can walk along with the arrows, and most are full 360° views. Photos keep their real shape.'],
        vi: ['Tôi Ở Đâu?: vừa mọi màn hình, đi được mọi nơi',
          'Trò chơi giờ vừa mọi màn hình: trên máy tính, đường phố bên trái, bản đồ bên phải; trên điện thoại, đường phố ở trên, bản đồ ở dưới, không cần cuộn.',
          'Mọi địa điểm giờ đều nằm trên một con đường bạn có thể đi dọc bằng các mũi tên, và hầu hết là ảnh 360°. Ảnh giữ đúng hình dạng thật.'] },
      { date: '2026-11-28', id: '2026-11-28h',
        en: ['Where Am I?: street views',
          'Every round now puts you on a real street somewhere in the world. Drag to look all the way around and walk along the street with the arrows.',
          'Over 200 places: big cities, small towns, national parks and Vietnamese cities from Ha Giang to Phu Quoc. Every round is now a real street you can explore.'],
        vi: ['Tôi Ở Đâu?: cảnh đường phố',
          'Mỗi lượt giờ đưa bạn đến một con đường thật ở đâu đó trên thế giới. Kéo để nhìn khắp xung quanh và đi dọc con đường bằng các mũi tên.',
          'Hơn 200 địa điểm: thành phố lớn, thị trấn nhỏ, công viên quốc gia và các thành phố Việt Nam từ Hà Giang tới Phú Quốc. Mỗi lượt giờ là một con đường thật để bạn khám phá.'] },
      { date: '2026-11-28', id: '2026-11-28g',
        en: ['Trivia Rush and Where Am I? improvements',
          'Trivia Rush: Hard now gives only truly hard questions, and there is a new Medium level. 33 new hard questions.',
          'Trivia Rush: about 200 Vietnamese questions rewritten to sound natural; questions about English words no longer appear in Vietnamese games.',
          'Where Am I?: a new map with a colour for each country, and names of countries, seas, US states and cities that appear as you zoom in.'],
        vi: ['Cải tiến Đố Vui Nhanh và Tôi Ở Đâu?',
          'Đố Vui Nhanh: chế độ Khó giờ chỉ có câu hỏi thật sự khó, và có thêm mức Vừa. Thêm 33 câu hỏi khó mới.',
          'Đố Vui Nhanh: khoảng 200 câu hỏi tiếng Việt được viết lại cho tự nhiên; câu hỏi về từ tiếng Anh không còn xuất hiện khi chơi bằng tiếng Việt.',
          'Tôi Ở Đâu?: bản đồ mới có màu riêng cho từng nước, tên các nước, biển, bang của Mỹ và thành phố hiện ra khi phóng to.'] },
      { date: '2026-11-28', id: '2026-11-28f',
        en: ['Case Files: Case #002, The Night Gallery',
          'A famous painting was swapped for a fake during a museum gala. Find out when, who, how and why.',
          'New tools at the scene: a flashlight for dark rooms, a UV light, a magnifier and evidence bags for the lab.',
          'New for the second detective: a security control room with cameras you scroll through, 48 party photos, lab tests and a shared timeline wall.',
          'Every game is different: the culprit, the times and the clues change each time you play (or pick Classic), and you won\'t get a version you already played until you\'ve seen them all.',
          'Cases are now sorted by type: Quick, Standard and (soon) Big. Pick a type, then a case by its name.'],
        vi: ['Hồ Sơ Vụ Án: Vụ #002, Phòng Tranh Lúc Nửa Đêm',
          'Một bức tranh nổi tiếng bị tráo bằng tranh giả trong buổi tiệc ở bảo tàng. Hãy tìm ra lúc nào, ai, bằng cách nào và vì sao.',
          'Dụng cụ mới ở hiện trường: đèn pin cho phòng tối, đèn UV, kính lúp và túi chứng cứ gửi phòng lab.',
          'Mới cho thám tử thứ hai: phòng điều khiển an ninh với camera kéo theo thời gian, 48 tấm ảnh buổi tiệc, xét nghiệm và bảng dòng thời gian chung.',
          'Mỗi ván một khác: thủ phạm, thời gian và manh mối thay đổi mỗi lần chơi (hoặc chọn Cổ điển), và bạn sẽ không gặp lại phiên bản đã chơi cho đến khi chơi hết.',
          'Các vụ án giờ được chia theo loại: Nhanh, Vừa và (sắp có) Lớn. Chọn loại, rồi chọn vụ theo tên.'] },
      { date: '2026-11-28', id: '2026-11-28e',
        en: ['New game: Case Files',
          'A detective case for two: one of you searches the crime scene and questions the suspects, the other digs through the records. You each see only your half!',
          'Pin clues to a shared evidence board, tie them with red string, catch the liars, then agree on who did it, how and why.',
          'Case #001: The Harbor Pearl. Play with a friend in a private room (voice chat helps!) or alone.',
          'Search drawn rooms object by object and pin anything you like (not everything is a clue!), pull real-looking papers out of a filing cabinet, highlight lines, add your own notes, and show suspects the evidence yourself.'],
        vi: ['Trò mới: Hồ Sơ Vụ Án',
          'Vụ án cho hai người: một người lục soát hiện trường và thẩm vấn nghi phạm, người kia lật hồ sơ. Mỗi người chỉ thấy nửa của mình!',
          'Ghim manh mối lên bảng chứng cứ chung, nối bằng dây đỏ, vạch trần kẻ nói dối, rồi cùng thống nhất ai đã làm, bằng cách nào và vì sao.',
          'Vụ #001: Viên Ngọc Bến Cảng. Chơi với bạn trong phòng riêng (trò chuyện thoại rất hữu ích!) hoặc một mình.',
          'Lục soát từng món đồ trong các căn phòng và ghim bất cứ thứ gì (không phải thứ gì cũng là manh mối!), rút giấy tờ trông như thật từ tủ hồ sơ, tô sáng dòng, thêm ghi chú riêng và tự đưa bằng chứng cho nghi phạm xem.'] },
      { date: '2026-11-28', id: '2026-11-28d',
        en: ['New game: Where Am I?',
          'A real photo from somewhere on Earth: drop a pin on the world map where you think it was taken. The closer you are, the more points!',
          'Over 120 places: the whole world, or just the USA, Vietnam, Asia or Europe.',
          'Play alone, against computer players, or with friends in a private room: everyone guesses the same photo at the same time.'],
        vi: ['Trò mới: Tôi Ở Đâu?',
          'Một bức ảnh thật ở đâu đó trên Trái Đất: cắm ghim trên bản đồ thế giới vào chỗ bạn nghĩ nó được chụp. Càng gần càng nhiều điểm!',
          'Hơn 120 địa điểm: cả thế giới, hoặc chỉ Mỹ, Việt Nam, châu Á hay châu Âu.',
          'Chơi một mình, với người chơi máy, hoặc cùng bạn bè trong phòng riêng: mọi người đoán cùng một bức ảnh cùng lúc.'] },
      { date: '2026-11-28', id: '2026-11-28c',
        en: ['Voice chat in private rooms',
          'Press the 🎤 button next to CHAT in a private room or at its table to talk with your friends. Hold to talk, or switch to open mic.',
          'Voices go straight between players and are never recorded. You can mute anyone just for yourself. Players with an account only.',
          'Bump Off: the arrow now follows your mouse (click to lock it), and the pond has a brand-new, sharper look.',
          'A reminder bubble invites you to join voice and tells you when friends are already talking; once you join, a tip shows how to hold the button to talk. Voice turns back on by itself in your next private room.'],
        vi: ['Trò chuyện thoại trong phòng riêng',
          'Bấm nút 🎤 cạnh CHAT trong phòng riêng hoặc tại bàn chơi để nói chuyện với bạn bè. Giữ để nói, hoặc chuyển sang mở mic.',
          'Giọng nói đi thẳng giữa người chơi và không bao giờ bị ghi âm. Bạn có thể tắt tiếng bất kỳ ai, chỉ riêng với bạn. Chỉ dành cho người có tài khoản.',
          'Đụng Thuyền: mũi tên giờ chạy theo chuột (bấm để chốt), và hồ nước có giao diện mới, sắc nét hơn.',
          'Một bong bóng nhắc bạn vào thoại và báo khi bạn bè đang nói chuyện; vào rồi sẽ có mẹo giữ nút để nói. Thoại tự bật lại ở phòng riêng tiếp theo.'] },
      { date: '2026-11-28', id: '2026-11-28b',
        en: ['New game: Bump Off',
          'Bumper boats for 2-6 players: everyone secretly picks a direction and power, then all boats move at once. Knock the others off the pond!',
          'Choose where boats start: random spots, evenly around the edge, or all close together for pure chaos.',
          'Play with friends online or against computer boats.'],
        vi: ['Trò mới: Đụng Thuyền',
          'Thuyền đụng cho 2-6 người: mọi người bí mật chọn hướng và lực, rồi tất cả thuyền chạy cùng lúc. Húc những thuyền khác rơi khỏi hồ!',
          'Chọn vị trí xuất phát: ngẫu nhiên, chia đều quanh mép hồ, hoặc tất cả sát nhau cho thật hỗn loạn.',
          'Chơi online cùng bạn bè hoặc với thuyền máy.'] },
      { date: '2026-11-28',
        en: ['A fresh new look',
          'A cleaner look everywhere: a new background and a simpler bar at the top of every game.',
          'Funny Answers is now called Say What!?, with brand-new fill-in-the-blank prompts, and Vietnamese ones full of local jokes.',
          'See what your friends are playing right now, in your friends list.',
          'Trivia Rush: answer faster for more points (20 to 100 per question), and three times as many questions (over 1,000).',
          'Special moments like "Bluff King" now show up big next to the player\'s name.',
          'Werewolf has 6 new roles to switch on in the room: Cupid, Elder, Village Fool, Jester, Wolf Cub and Lycan. The guide and video explain every role. The how-to videos are inside each game\'s ? Guide.',
          'Tidier home page.',
          'Fixed: after a game, players who had already left were still counted in the next game.', 'Online games no longer freeze when the host\'s phone goes to sleep: another player takes over after a few seconds, and anyone who was away gets their seat back when they return.'],
        vi: ['Giao diện mới toanh',
          'Giao diện gọn gàng hơn ở mọi nơi: nền mới và thanh nút đơn giản hơn ở đầu mỗi trò chơi.',
          'Trả Lời Bá Đạo giờ tên là Say What!?, với đề điền vào chỗ trống hoàn toàn mới, đề tiếng Việt đầy chất hài Việt Nam.',
          'Xem bạn bè đang chơi trò gì ngay trong danh sách bạn bè.',
          'Đố Vui Nhanh: trả lời càng nhanh càng nhiều điểm (20 đến 100 điểm mỗi câu), và gấp ba số câu hỏi (hơn 1.000 câu).',
          'Những khoảnh khắc đặc biệt như "Vua Bịp" giờ hiện thật to bên cạnh tên người chơi.',
          'Ma Sói có thêm 6 vai mới để bật trong phòng: Thần Tình Yêu, Già Làng, Thằng Ngốc, Kẻ Chán Đời, Sói Con và Người Lai Sói. Hướng dẫn và video giải thích mọi vai. Video hướng dẫn nằm trong nút ? Hướng dẫn của mỗi trò.',
          'Trang chủ gọn gàng hơn.',
          'Sửa lỗi: hết ván, người chơi đã rời bàn vẫn bị tính vào ván tiếp theo.', 'Ván online không còn bị đứng khi điện thoại của chủ phòng tắt màn hình: người khác sẽ thay chủ phòng sau vài giây, và ai vắng mặt quay lại sẽ được trả lại chỗ ngồi.'] },
      { date: '2026-11-27', id: '2026-11-27b',
        en: ['5 new games!',
          'Werewolf: secret roles, wolves hiding in the village, night and day. 5-12 friends, with a narrator voice.',
          'Thirteen (Tiến Lên): Vietnam\'s favourite card game, with bombs on 2s. Play friends or computer players.',
          'Caro: five in a row on a big board, with 3 computer levels and the optional Vietnamese "blocked ends" rule.',
          'Trivia Rush: a quick-fire quiz in 12 categories, in English or Vietnamese. Faster right answers score more.',
          'Say What!?: write the funniest answer to silly prompts, then everyone votes. Win every vote for a Clean Sweep!'],
        vi: ['5 trò chơi mới!',
          'Ma Sói: vai bí mật, sói trà trộn trong làng, ngày và đêm. 5-12 người, có giọng dẫn chuyện.',
          'Tiến Lên: trò bài được yêu thích nhất Việt Nam, có chặt heo. Chơi với bạn bè hoặc với máy.',
          'Cờ Caro: năm quân liền nhau trên bàn cờ lớn, 3 cấp độ máy và luật chặn hai đầu (tùy chọn).',
          'Đố Vui Nhanh: thi đố siêu tốc với 12 chủ đề, bằng tiếng Anh hoặc tiếng Việt. Trả lời đúng càng nhanh càng nhiều điểm.',
          'Say What!?: viết câu trả lời hài nhất cho những đề bá đạo, rồi cả phòng bình chọn. Giành hết phiếu là Thắng Tuyệt Đối!'] },
      { date: '2026-11-27',
        en: ['Gameplay in the how-to videos, and smoother rooms',
          'How-to videos now show real gameplay for each step, not just a picture.',
          'New ⚙ Settings button in every game: check how the game is set up while you play.',
          'Messages with a friend inside the game chat look tidy: bubbles, times and room invites with a Join button.',
          'Random Game: after each game you see the results, then the next game starts in 3 seconds.',
          'After a game, the "next game" choice appears straight away, and no more false "players have left" messages.',
          'The Bowling room is no longer squeezed.'],
        vi: ['Video hướng dẫn có cảnh chơi thật, phòng chơi mượt hơn',
          'Video hướng dẫn giờ có cảnh chơi thật cho từng bước, không chỉ một tấm hình.',
          'Nút ⚙ Cài đặt mới trong mọi trò: xem lại ván đang chơi với cài đặt gì.',
          'Tin nhắn với bạn bè trong khung chat của trò chơi gọn gàng hơn: bong bóng, giờ gửi và lời mời vào phòng có nút Vào.',
          'Trò ngẫu nhiên: hết mỗi ván bạn xem kết quả, rồi 3 giây sau ván tiếp theo bắt đầu.',
          'Hết ván, phần chọn trò tiếp theo hiện ra ngay, và không còn báo nhầm "người chơi đã rời bàn".',
          'Phòng chơi Bowling không còn bị chật chội.'] },
      { date: '2026-11-26',
        en: ['Real sounds and better how-to videos',
          'Pool now uses real recordings: ball clacks, cue strikes, cushion bounces and balls dropping into pockets. Soft shots sound soft, breaks sound loud.',
          'New card sounds: crisp deals, cards landing on the felt, and a real riffle shuffle.',
          'Chips, dice, chess pieces and bowling pins use real recorded sounds.',
          'How-to videos rewritten: shorter, friendlier, with real game pictures and a highlight on the part being explained.',
          'Videos have a natural recorded voice in English and Vietnamese.',
          'A ▶ Video button in every game, so you can watch how to play without leaving your game.',
          "What's new: the update log at the bottom of the page, and a short note like this one whenever we launch an update."],
        vi: ['Âm thanh thật và video hướng dẫn tốt hơn',
          'Bi-a giờ dùng âm thanh thu thật: bi chạm bi, cơ đánh bi, bi dội băng và bi rơi xuống lỗ. Đánh nhẹ nghe nhẹ, phá bi nghe mạnh.',
          'Âm thanh bài mới: chia bài giòn, lá bài đáp xuống bàn nỉ, và tiếng xào bài thật.',
          'Chip, xúc xắc, quân cờ và ki bowling dùng âm thanh thu thật.',
          'Video hướng dẫn viết lại: ngắn hơn, thân thiện hơn, có hình chơi thật và khung sáng chỉ đúng chỗ đang nói.',
          'Video có giọng đọc tự nhiên bằng tiếng Anh và tiếng Việt.',
          'Nút ▶ Video trong mọi trò chơi, xem cách chơi mà không phải rời ván.',
          'Có gì mới: nhật ký cập nhật ở cuối trang, và một thông báo ngắn như thế này mỗi khi có bản cập nhật mới.'] },
      { date: '2026-11-25',
        en: ['Random Game, points and rejoining',
          'New: Random Game. Play one game or a whole session of 3 or 5; points add up and a champion is crowned.',
          'Points instead of rankings: every game gives points (1st place 10), with a weekly and all-time leaderboard.',
          'After a game, stay in the same room and pick the next game together.',
          'Lost your connection or refreshed the page? Rejoin your table where you left off.',
          'Every game and page has its own web address, and Back / Forward work.',
          'Turn timers for more games, a settings check before each game, and fun moments (like a turkey in Bowling) with bonus points.',
          'Pool: drag and drop the ball in hand, watch your opponent aim live, a bigger table and an upright table on phones.',
          'Uno and Bullshit play on for 2nd and 3rd place. Find the Impostor plays rounds until the impostor is caught.',
          'Six table designs for card games, chosen by each player. Landlord buy-outs are now a negotiation.',
          'Room lock for private rooms, a movable game log, and much more in Vietnamese.'],
        vi: ['Trò ngẫu nhiên, điểm và vào lại bàn',
          'Mới: Trò ngẫu nhiên. Chơi một ván hoặc cả loạt 3 hay 5 ván; điểm cộng dồn và có nhà vô địch.',
          'Tính điểm thay cho xếp hạng: ván nào cũng có điểm (hạng nhất 10 điểm), có bảng xếp hạng tuần và mọi thời gian.',
          'Hết ván, ở lại cùng phòng và cùng chọn trò tiếp theo.',
          'Mất mạng hay tải lại trang? Vào lại đúng bàn đang chơi.',
          'Mỗi trò chơi và mỗi trang có địa chỉ riêng, nút Quay lại / Tiếp hoạt động.',
          'Thêm đồng hồ lượt cho nhiều trò, xem lại cài đặt trước mỗi ván, và khoảnh khắc vui (như ba strike liền trong Bowling) có điểm thưởng.',
          'Bi-a: kéo thả bi cái, xem đối thủ ngắm trực tiếp, bàn to hơn và bàn dựng đứng trên điện thoại.',
          'Uno và Bullshit chơi tiếp để tranh hạng 2, hạng 3. Tìm Kẻ Giả Mạo chơi nhiều vòng đến khi bắt được.',
          'Sáu kiểu bàn cho trò bài, mỗi người tự chọn. Mua lại đất trong Cờ Tỷ Phú giờ là thương lượng.',
          'Khóa phòng riêng, nhật ký ván kéo đi đâu cũng được, và thêm nhiều phần tiếng Việt.'] },
      { date: '2026-11-24',
        en: ['Four new games, music and full-screen play',
          'New games: Wall Maze, Bullshit, Mine Saboteurs and Castles & Kings, all with computer players and online tables.',
          'Doodle Guess is now live Draw & Guess: one person draws, everyone races to guess, in English or Vietnamese.',
          'Games now fill the whole screen, with players shown as name tags around the table.',
          'Music: four tunes made for GameHub, plus one Sound & Music button.',
          'Emotes: ten silent pixel emotes, drawn for every profile picture.',
          'Tiếng Việt: switch the whole site to Vietnamese, any time, even mid-game.',
          'Real card faces, bigger cards that fit every screen, and slower computer players that are easier to follow.',
          'Player cards and full profiles, unlockable avatars and badges, and a welcome note for new players.',
          'Online games now survive a weak connection: lost moves are sent again automatically.',
          'Games got new names: Uno, Landlord, Sea Battle, Whodunit, Island Settlers, Kaboom Cats and more.'],
        vi: ['Bốn trò mới, nhạc và chơi toàn màn hình',
          'Trò mới: Mê Cung Tường, Bullshit, Phá Hoại Hầm Mỏ và Lâu Đài & Vua, đều có máy chơi cùng và bàn online.',
          'Vẽ & Đoán giờ chơi trực tiếp: một người vẽ, mọi người thi nhau đoán, bằng tiếng Anh hoặc tiếng Việt.',
          'Trò chơi giờ phủ kín màn hình, người chơi hiện bằng thẻ tên quanh bàn.',
          'Nhạc: bốn bản nhạc làm riêng cho GameHub, và một nút Âm thanh & Nhạc.',
          'Biểu cảm: mười biểu cảm pixel không tiếng, vẽ cho từng ảnh đại diện.',
          'Tiếng Việt: chuyển cả trang sang tiếng Việt bất cứ lúc nào, kể cả khi đang chơi.',
          'Mặt bài thật, lá bài to hơn và vừa mọi màn hình, máy chơi chậm hơn cho dễ theo dõi.',
          'Thẻ người chơi và trang hồ sơ đầy đủ, ảnh đại diện mở khóa, huy hiệu, và lời chào cho người mới.',
          'Chơi online chịu được mạng yếu: nước đi bị mất sẽ tự gửi lại.',
          'Trò chơi có tên mới: Uno, Cờ Tỷ Phú, Hải Chiến, Ai Là Thủ Phạm?, Khai Hoang Đảo, Mèo Nổ và nhiều trò khác.'] },
      { date: '2026-11-23',
        en: ['Friends and private rooms',
          'Friends: find players, send requests, see who is online and chat one to one.',
          'Choose how to play: Online match or Private room. Rooms have a code, an invite link, room chat and game settings.',
          'Add computer players to any room and pick how good they are.',
          'Short invite links that show a picture of the game when you share them.',
          'Kaboom Cats got pair, three of a kind and five-cat combos. Landlord got property cards with every rent.',
          'GameHub moved to its new home at gamehub.us.com.'],
        vi: ['Bạn bè và phòng riêng',
          'Bạn bè: tìm người chơi, gửi lời mời, xem ai đang online và nhắn tin riêng.',
          'Chọn cách chơi: Ghép trận online hoặc Phòng riêng. Phòng có mã, link mời, chat trong phòng và cài đặt ván.',
          'Thêm máy chơi vào bất kỳ phòng nào và chọn độ giỏi.',
          'Link mời ngắn, khi chia sẻ có hình trò chơi.',
          'Mèo Nổ có thêm combo đôi, bộ ba và năm mèo. Cờ Tỷ Phú có thẻ đất ghi đủ tiền thuê.',
          'GameHub chuyển về nhà mới tại gamehub.us.com.'] },
      { date: 'early Nov 2026',
        en: ['GameHub launches',
          'PlayStack becomes GameHub: a free game hub you can play in your browser, no download needed.',
          'Play every game online with real people, or against the computer.',
          'Free accounts (email or Google) keep your progress on every device. Guests can play right away.',
          'Chat in every game, a leaderboard, Daily Word, and How to Play guides for every game.',
          'Real pool and bowling physics, Island Settlers trading, Whodunit detective work and a Landlord board with houses and hotels.'],
        vi: ['GameHub ra mắt',
          'PlayStack đổi tên thành GameHub: kho trò chơi miễn phí chơi ngay trên trình duyệt, không cần tải.',
          'Chơi mọi trò online với người thật, hoặc với máy.',
          'Tài khoản miễn phí (email hoặc Google) giữ tiến trình trên mọi thiết bị. Khách vẫn chơi được ngay.',
          'Chat trong mọi trò, bảng xếp hạng, Chữ Mỗi Ngày, và hướng dẫn cách chơi cho từng trò.',
          'Vật lý bi-a và bowling như thật, trao đổi trong Khai Hoang Đảo, phá án trong Ai Là Thủ Phạm? và bàn Cờ Tỷ Phú có nhà và khách sạn.'] },
    ];

    // what a player has 'seen': the newest entry's id (give a second update on the same day an id like '2026-11-26b')
    function updKey() { return UPDATES[0].id || UPDATES[0].date; }
    function updDate(d, vi) {
      if (!/^\d{4}-\d\d-\d\d$/.test(d)) return vi ? 'đầu tháng 11/2026' : 'Early November 2026';
      const [y, m, day] = d.split('-').map(Number);
      if (vi) return `${day}/${m}/${y}`;
      return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    }
    function updatesHTML(latest) {
      const vi = window.LANG && LANG.code === 'vi';
      return UPDATES.slice(0, latest ? 1 : UPDATES.length).map((u, i) => {
        const [title, ...items] = (vi && u.vi) || u.en;
        return `<section class="upd${i === 0 ? ' upd-new' : ''}"><div class="upd-head"><span class="upd-date pix">${esc(updDate(u.date, vi))}</span>${i === 0 ? `<span class="upd-tag pix">${vi ? 'MỚI NHẤT' : 'LATEST'}</span>` : ''}</div>
          <h3 class="upd-title">${esc(title)}</h3><ul class="upd-list">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`;
      }).join('');
    }
    let updLatest = false;
    function openUpdates(opt) {
      updLatest = !!(opt && opt.latest);
      let el = document.getElementById('upd-modal');
      if (!el) {
        el = document.createElement('div'); el.id = 'upd-modal'; el.className = 'hidden fixed inset-0 z-[66] bg-black/80 overflow-y-auto p-4';
        el.setAttribute('data-no-tr', ''); document.body.appendChild(el);
        el.onclick = (e) => { if (e.target === el) el.classList.add('hidden'); };
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape') el.classList.add('hidden'); });
      }
      const vi = window.LANG && LANG.code === 'vi';
      const head = updLatest ? (vi ? 'CÓ GÌ MỚI TRÊN GAMEHUB' : "WHAT'S NEW ON GAMEHUB") : (vi ? 'CÓ GÌ MỚI · NHẬT KÝ CẬP NHẬT' : "WHAT'S NEW · UPDATE LOG");
      const btns = updLatest
        ? `<div class="grid grid-cols-2 gap-3"><button class="btn-game btn-graphite py-2.5" id="upd-all">${vi ? 'Xem mọi cập nhật' : 'See all updates'}</button><button class="btn-game btn-amber py-2.5" id="upd-ok">${vi ? 'Chơi thôi!' : "Let's play!"}</button></div>`
        : `<button class="btn-game btn-graphite w-full py-2.5" id="upd-ok">${vi ? 'Đóng' : 'Close'}</button>`;
      el.innerHTML = `<div class="win ${updLatest ? 'max-w-xl' : 'max-w-2xl'} mx-auto my-4 sm:my-10 overflow-hidden"><div class="winbar amber"><span>${head}</span><button class="pix text-sm" id="upd-x" aria-label="Close">✕</button></div>
        <div class="p-5 space-y-4">${updatesHTML(updLatest)}${btns}</div></div>`;
      el.classList.remove('hidden');
      el.querySelector('#upd-x').onclick = el.querySelector('#upd-ok').onclick = () => el.classList.add('hidden');
      const all = el.querySelector('#upd-all'); if (all) all.onclick = () => openUpdates();
      try { localStorage.setItem('ps_upd_seen', updKey()); } catch (e) {}
      document.querySelectorAll('.upd-dot').forEach((d) => d.remove());
    }
    window.openUpdates = openUpdates;
    // re-draw in the other language if it is switched while the log is open
    document.addEventListener('ps-lang', () => { const el = document.getElementById('upd-modal'); if (el && !el.classList.contains('hidden')) openUpdates({ latest: updLatest }); });
    // a small dot on the link until this player has seen the newest update
    (function markNew() {
      let seen = ''; try { seen = localStorage.getItem('ps_upd_seen') || ''; } catch (e) {}
      if (seen === updKey()) return;
      // a brand-new player gets the welcome pop-up instead; the updates so far are nothing new to them
      if (!window.PS_RETURNING) { try { localStorage.setItem('ps_upd_seen', updKey()); } catch (e) {} return; }
      autoShow();
      const add = () => document.querySelectorAll('.upd-link').forEach((a) => { if (!a.querySelector('.upd-dot')) a.insertAdjacentHTML('beforeend', '<i class="upd-dot"></i>'); });
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
    })();

    /* When we launch an update, a returning player sees it once when they open the site: only the newest update, on the
       home screen, never during a game, never when they arrive by an invite link (they came to play; they see it on their
       next visit), and never on top of another pop-up (the new-player welcome waits for this one, see zz_rewards.js). */
    function autoShow() {
      if (navigator.webdriver && !window.__showUpdPop) return;
      if (/\/r\/|join=/i.test(location.pathname + location.hash)) return;
      let tries = 0;
      const busy = () => document.getElementById('wl-pop') || document.querySelector('#auth-modal:not(.hidden), #guide-modal:not(.hidden), #room-modal:not(.hidden), #np-rj, .hv');
      const t = setInterval(() => {
        if (++tries > 400) return clearInterval(t);   // ~10 minutes, then wait for the next visit
        if (typeof activeView !== 'undefined' && activeView !== 'play') return;
        if (busy() || document.body.classList.contains('in-game')) return;
        clearInterval(t);
        let seen = ''; try { seen = localStorage.getItem('ps_upd_seen') || ''; } catch (e) {}
        if (seen !== updKey()) openUpdates({ latest: true });
      }, 1500);
    }
    window.autoShowForTest = autoShow;
