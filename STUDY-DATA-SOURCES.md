# Nội dung học N5 và N4

## Nội dung N5

Các bộ từ vựng, ngữ pháp bài 1–25 và 129 từ thường gặp hiện có được giữ nguyên.
Nguồn của bộ từ thường gặp:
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

`kanji-data.js` có 79 chữ N5 và 166 chữ N4. Phân cấp, âm On, âm Kun, âm Hán Việt
và số nét được trích từ `kanji-jouyou.json` của
[NVL4826/kanji-data-hanviet](https://github.com/NVL4826/kanji-data-hanviet/blob/1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514/kanji-jouyou.json),
ở commit `1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514`, cùng phiên bản nguồn đã
được dùng trước đây trong dự án. Chỉ lấy hai cấp N5/N4 và các trường cần học.

Nguồn công bố giấy phép MIT, được giữ trong
[KANJI-DATA-LICENSE.txt](KANJI-DATA-LICENSE.txt). README của nguồn ghi nhận
KANJIDIC, tài nguyên JLPT của Jonathan Waller, WaniKani, KanjiDictVN và Từ điển
Hán Nôm; xem [phần References của nguồn](https://github.com/NVL4826/kanji-data-hanviet/tree/1ceaa5ffb6fe755d3f5a296d9cc3b4f24f0fe514#references).

Nghĩa chữ ngắn bằng tiếng Việt, nghĩa từ ghép, câu ví dụ và bản dịch trong phiên
bản này được OriJLPT biên soạn. Có tổng cộng 409 mục từ minh họa trên 245 thẻ
(một từ có thể xuất hiện trên nhiều thẻ). Từ ghép được chọn để minh họa chữ,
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
