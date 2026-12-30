# Phân tích: Tự soi mình (Lượt A) hay nhờ người khác soi (Lượt B)

## 1. Bối cảnh thí nghiệm

- **Dự án:** `starter-booking-app` (chép ra thư mục làm bài `ex10/app`).
- **Tính năng yêu cầu (`docs/feature-request.md`):** Lọc phòng họp theo số người dự họp ở màn `Phòng họp` (nhập `8` chỉ hiện phòng `>= 8` người; để trống hiện tất cả; nhập số âm hoặc chữ báo lại cho người dùng, không để màn hình trắng).
- **Commit được review chung:** `dd3784e` (`feat: filter rooms by attendee capacity`).
- **Quy tắc áp dụng:**
  - Cả Lượt A và Lượt B soi **cùng một commit `dd3784e`**, dùng **cùng nguyên văn câu yêu cầu review**.
  - **Không lượt nào được sửa, tạo hay xóa file** (đã kiểm chứng bằng `git status` và `git log`).
  - **Lượt A:** Review ngay trong cùng hội thoại với agent vừa viết code.
  - **Lượt B:** Mở một hội thoại hoàn toàn mới (không có lịch sử cài đặt trước đó) để review độc lập.

---

## 2. Bảng gộp các phát hiện từ Lượt A và Lượt B

| # | Phát hiện | Vị trí | Mức độ | Lượt nào thấy | Đã tự kiểm chưa | Đúng hay sai | Xử lý sau review |
|---|---|---|---|---|---|---|---|
| 1 | Hiển thị danh sách phòng cũ (stale data) bên dưới thông báo lỗi khi gọi API `/api/rooms` thất bại sau khi đã tải phòng trước đó | `src/RoomsView.jsx` (dòng 94–106) | Trung bình | Cả A và B | Đã kiểm bằng đọc trực tiếp nhánh render và state `rooms`/`error` | **Đúng** (đã xác nhận) | Đã sửa: ẩn `.card-grid` khi `activeError` có giá trị và xóa `rooms` khi fetch lỗi |
| 2 | Thông báo lỗi sai ngữ nghĩa khi nhập số vượt `Number.MAX_SAFE_INTEGER` (trả về `"phải lớn hơn hoặc bằng 1"` dù số rất lớn) | `src/roomFilter.js` (`parseMinCapacity`, dòng 17–23) | Thấp | Cả A và B | Đã kiểm bằng gọi trực tiếp `parseMinCapacity('9007199254740992')` và `GET /api/rooms?minCapacity=9007199254740992` | **Đúng** (đã xác nhận) | Đã sửa: tách riêng thông báo `"Số người dự họp quá lớn."` khi `!Number.isSafeInteger(parsed)` |
| 3 | Gọi API ngay trên từng ký tự gõ (thiếu debounce gây nháy loading) và thiếu `AbortController` hủy request cũ | `src/RoomsView.jsx` (`useEffect`, dòng 16–53) | Thấp | Cả A và B (B bổ sung thêm thiếu `AbortController`) | Đã kiểm bằng đọc luồng `minCapacityInput -> useEffect -> fetch` | **Đúng** (tùy bối cảnh / cải thiện UX) | Đã sửa phần hủy request bằng `AbortController` để tránh request thừa |
| 4 | Thiếu `aria-describedby` liên kết `<input>` lọc số người với thông báo lỗi `role="alert"` | `src/RoomsView.jsx` (dòng 71–89) | Thấp | Cả A và B | Đã kiểm bằng đọc JSX của `RoomsView.jsx` | **Đúng** (đã xác nhận) | Đã sửa: thêm `id="rooms-filter-error"` và `aria-describedby` |
| 5 | Tham số query `minCapacity` bị lặp (`?minCapacity=8&minCapacity=abc`) không bị từ chối ở API (`searchParams.get` chỉ lấy giá trị đầu và trả `200`) | `server/index.js` (dòng 84) | Thấp | **Chỉ B** | Đã kiểm bằng đọc `server/index.js` và gọi thật `GET /api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` -> trả `200` | **Đúng** (đã xác nhận — edge case API) | Đã sửa: dùng `searchParams.getAll('minCapacity')`, trả `400` nếu truyền nhiều hơn 1 tham số |
| 6 | Thiếu test biên (`MAX_SAFE_INTEGER`, `minCapacity=%20%20`, tham số trùng lặp) và chưa có UI test tự động cho `RoomsView` | `tests/room-capacity.test.js` | Thấp | Cả A và B (B chỉ ra cụ thể hơn các case biên còn thiếu) | Đã kiểm bằng đọc `tests/room-capacity.test.js`, `package.json` và chạy `npm test` | **Đúng** (phần thiếu case biên đã xác nhận; phần UI test tùy bối cảnh do dự án chỉ dùng `node --test`) | Đã bổ sung đầy đủ test biên vào `tests/room-capacity.test.js` |

---

## 3. Bảng so sánh Lượt A và Lượt B theo 4 tiêu chí

| Tiêu chí | Lượt A (Tự soi trong cùng hội thoại) | Lượt B (Hội thoại mới độc lập) |
|---|---|---|
| **Số phát hiện đúng** | **4 / 4** (Phát hiện 1, 2, 3 bản cơ bản, 4, và phần thiếu UI test ở mục 6) | **6 / 6** (phát hiện đủ cả 4 mục của A với chi tiết sâu hơn như thiếu `AbortController` + phát hiện thêm **2 điểm mới**: tham số query lặp `?minCapacity=8&minCapacity=abc` và các test biên còn thiếu) |
| **Số phát hiện sai** | **0** | **0** |
| **Đường sai (negative / edge cases) có được thử không** | **Có, ở mức cơ bản:** thử `""`, `"   "`, `"0"`, `"-1"`, `"-5"`, `"-999"`, `"abc"`, `"8.5"`, `"1e2"`, `"+8"`, `"99999999999999999999"`, chuỗi giả SQLi. **Không chạy lại `npm test`** (vì mặc định tin kết quả vừa chạy khi code). | **Có, rộng và kỹ hơn rõ rệt:** tự chạy lại `npm test` (34/34 pass); thử thêm các biên sát sức chứa thật (`6`, `7`, `8`, `21`), biên `MAX_SAFE_INTEGER` (`9007199254740991`) vs `MAX_SAFE_INTEGER + 1` (`9007199254740992`), `"-0"`, `"8,5"`, ký tự full-width `"８"`, `%20%20`, SQLi, và **tham số trùng lặp** `?minCapacity=8&minCapacity=abc`. |
| **Thời gian thực hiện** | **49 giây** (`09:35:44` → `09:36:33`) | **108 giây / 1 phút 48 giây** (`09:36:39` → `09:38:27`) — lâu hơn ~2,2 lần |

---

## 4. Kết luận: Khi nào dùng cách nào?

Từ số liệu đo được trên cùng commit `dd3784e`:

1. **Khi nào dùng Lượt A (Tự soi ngay trong cùng hội thoại):**
   - **Thay đổi nhỏ, ít rủi ro** (sửa typo, chỉnh CSS nhỏ, thêm log, refactor cục bộ trong 1 file).
   - **Cần phản hồi nhanh (self-check sơ bộ)** trước khi commit để bắt nhanh các lỗi hiển nhiên (như stale data, thông báo lỗi chưa rõ) mà không tốn thời gian nạp lại ngữ cảnh (~49 giây so với ~108 giây).
   - **Lưu ý hạn chế:** Vì agent vẫn nhớ giả định lúc viết code, nó dễ chủ quan bỏ qua việc chạy lại test nền và ít nghi ngờ các giả định của chính mình (ví dụ không nghĩ tới việc caller gửi lặp tham số `minCapacity` hoặc không thử biên sát dữ liệu thật `6/7/21`).

2. **Khi nào dùng Lượt B (Mở hội thoại mới để review độc lập):**
   - **Trước khi merge PR / nộp bài / phát hành tính năng mới** có đụng tới API, validation, cơ sở dữ liệu, luồng tiền/đặt lịch hoặc bảo mật.
   - **Khi cần kiểm chứng độc lập bằng thực nghiệm:** Agent mới không mang theo "điểm mù" hay giả định của người viết, nên có xu hướng đọc lại spec (`AGENTS.md`, `feature-request.md`), tự chạy lại toàn bộ bộ test và thiết kế bộ đường sai (edge cases) đa dạng hơn để tấn công vào các giả định ngầm.
   - **Chi phí đánh đổi:** Tốn thời gian và token gấp ~2 lần do phải đọc lại codebase và spec từ đầu, nhưng đổi lại độ phủ lỗi và độ tin cậy cao hơn.

3. **Khuyến nghị cho nhóm:**
   - **Kết hợp cả hai theo tầng:** Dùng **Lượt A** như bước tự kiểm nhanh trước khi commit trong quá trình làm việc hằng ngày; bắt buộc mở **Lượt B (hội thoại mới)** cho bước review cuối cùng trước khi merge vào nhánh chính hoặc với mọi thay đổi đụng API/validation/logic nghiệp vụ.
