# Nội dung học N5 và N4

## Nội dung N5

Từ vựng và Kanji là **hai bộ độc lập**, có kiểu thẻ, số lượng và tiến độ riêng.
Từ ghép trên thẻ Kanji minh họa cách dùng chữ; không được cộng vào số thẻ từ vựng.

Bộ từ vựng N5 có **1.037 thẻ từ/cụm từ**:

- 811 thẻ cũ theo bài 1–25 vẫn được giữ nguyên trong `DATA` của `index.html`.
  Khi hiển thị, 22 thẻ trùng cách viết và cách đọc được gộp, còn 789 thẻ.
  Các định danh tiến độ cũ đều được liên kết tới thẻ sau khi gộp.
- Bổ sung 248 thẻ còn thiếu, có nghĩa tiếng Việt, ví dụ và bản dịch tự biên soạn.
  Các thẻ này chia thành 13 nhóm (tối đa 20 thẻ/nhóm), sau bài 25 trong bộ lọc.
- Đã đối chiếu **tất cả 674 mục từ N5** trong
  [OpenJLPT](https://github.com/evanclan/OpenJLPT/tree/0d1d3410bec90bd4098a7c72de820543cb4f707c),
  không chỉ lấy mẫu. 426 mục đã có trong bộ cũ được liên kết thay vì tạo thêm
  thẻ dạng từ điển trùng với dạng lịch sự (ví dụ 会う ↔ 会います).
- Các dạng viết/cách đọc khác trong nguồn cũng được xét khi đối chiếu. Bảng
  `N5_VOCAB_COVERAGE` ghi nguồn và thẻ đích cho từng mục; tìm kiếm hỗ trợ dạng
  từ điển và romaji từ nguồn dù thẻ đang hiển thị dạng lịch sự.

`data/n5-vocab-reference.json` lưu toàn bộ danh mục đối chiếu, không bao gồm
câu ví dụ Tatoeba. Bản nguồn được cố định ở commit
`0d1d3410bec90bd4098a7c72de820543cb4f707c`, file `data/json/vocab/n5.json`.
`data/n5-vocab-additions.psv` lưu bản dịch/ví dụ mới, phân tách bằng dấu `|`.
Chạy `node scripts/build-n5-data.cjs` để tạo lại `n5-data.js` mà không cần mạng;
thêm `--audit` để xem các từ bổ sung.

Dữ liệu N5 được chuyển đổi từ OpenJLPT và các phần biên soạn bổ sung được
phân phối theo **CC BY-SA 4.0**. Ghi công OpenJLPT, JMdict/KANJIDIC2 của EDRDG,
danh mục JLPT của Jonathan Waller và Tatoeba theo thông báo nguồn trong
[OPENJLPT-NOTICE.md](OPENJLPT-NOTICE.md); toàn văn giấy phép ở
[OPENJLPT-LICENSE.txt](OPENJLPT-LICENSE.txt). Các thay đổi gồm lựa chọn trường,
đối chiếu dạng từ điển/lịch sự, thêm tiếng Việt và gộp thẻ trùng.

Danh mục JLPT hiện nay không phải danh sách công bố chính thức của đơn vị tổ
chức thi. “Đầy đủ” ở đây có nghĩa **bao phủ toàn bộ danh mục tham chiếu đã
ghi rõ**, cùng bộ theo bài hiện có, không cam kết bao trùm mọi từ có thể xuất
hiện trong đề thi.

Ngữ pháp N5 và 129 từ thường gặp được giữ nguyên. Nguồn của bộ từ thường gặp:
[bảng LTN5](https://docs.google.com/spreadsheets/d/1nYFItvcfD91oEd5LY-fmWCM-72H7k6_l7EfpSmR1pn0/edit#gid=1643700422).

## Nội dung N4

`n4-data.js` chứa bộ thực hành chọn lọc do OriJLPT biên soạn:

- 250 từ vựng, chia thành 25 bài 26–50, mỗi bài 10 từ.
- 75 mẫu ngữ pháp, mỗi bài 3 mẫu, có cách dùng, ví dụ và bản dịch tiếng Việt.
- 60 từ thường gặp được chọn từ bộ từ vựng N4, chia thành ba chủ đề.

Số bài dùng để tổ chức lộ trình học tiếp sau N5. Đây là bộ thực hành riêng của
ứng dụng, không phải bản sao hoặc danh mục đầy đủ của sách Minna no Nihongo hay
danh sách thi chính thức. Các từ kính ngữ/khiêm nhường được bổ sung để thực hành
những bài cuối lộ trình. Câu ví dụ và bản dịch được biên soạn cho ứng dụng.

## Kanji

`kanji-data.js` có **103 chữ N5** và 166 chữ N4. Âm On, âm Kun, âm Hán Việt
và số nét được trích từ `kanji-jouyou.json` của
[NVL4826/kanji-data-hanviet](https://github.com/NVL4826/kanji-data-hanviet/blob/1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514/kanji-jouyou.json),
ở commit `1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514`, cùng phiên bản nguồn đã
được dùng trước đây trong dự án. Chỉ lấy hai bộ N5/N4 và các trường cần học.

N5 dùng **toàn bộ 103 chữ `jlpt_old = 4`**, là bộ sơ cấp của hệ bốn cấp trước
2010 thường dùng để tham chiếu cho N5. Bộ 79 chữ N5 trước đây (`jlpt_new = 5`)
là tập con của danh mục này, nên cả 79 chữ và định danh tiến độ của chúng đều
được giữ lại. Thêm 24 chữ, gồm cả 分 và 耳. N4 giữ bộ `jlpt_new = 4` đã có;
do hai cách phân cấp khác nhau, có 22 chữ xuất hiện ở cả hai bộ. Tiến độ của
hai cấp được lưu riêng; đây không phải là hai bộ chữ hoàn toàn không trùng.

Nguồn công bố giấy phép MIT, được giữ trong
[KANJI-DATA-LICENSE.txt](KANJI-DATA-LICENSE.txt). README của nguồn ghi nhận
KANJIDIC, tài nguyên JLPT của Jonathan Waller, WaniKani, KanjiDictVN và Từ điển
Hán Nôm; xem [phần References của nguồn](https://github.com/NVL4826/kanji-data-hanviet/tree/1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514#references).

Nghĩa chữ ngắn bằng tiếng Việt, nghĩa từ ghép, câu ví dụ và bản dịch trong phiên
bản này được OriJLPT biên soạn. Mọi thẻ đều có ít nhất một từ ghép với cách đọc,
nghĩa, câu ví dụ và bản dịch (một từ có thể xuất hiện trên nhiều thẻ).
Từ ghép được chọn để minh họa chữ,
không gắn cam kết về cấp thi của chính từ ghép đó.

Âm On được lưu theo dữ liệu gốc và hiển thị bằng katakana. Âm Kun giữ dấu chấm
để chỉ phần okurigana (ví dụ `た.べる` → 食べる). Một số chữ không có âm Kun
trong nguồn, chẳng hạn 駅; ứng dụng thông báo rõ thay vì tự thêm âm. Cách đọc
của từ được lưu riêng, bao gồm biến âm và cách đọc đặc biệt như 今日（きょう）.
Nút phát âm đọc cách đọc của cả từ hoặc toàn câu, không đọc chuỗi âm On/Kun.

## Lưu tiến độ và kiểm tra

`app.js` lưu dữ liệu theo từng cấp độ và mục học. Tiến độ N5 cũ được chuyển
sang `levels.N5` trong cùng khóa localStorage mà không đổi định danh thẻ cũ.
Reset chỉ xóa tiến độ của cấp độ và mục học đang chọn.

Chạy kiểm tra bằng `node --test tests/study.test.cjs`. Ứng dụng là trang tĩnh;
mở `index.html` trực tiếp hoặc phục vụ thư mục bằng HTTP, không cần build.
