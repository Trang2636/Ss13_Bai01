# Bằng chứng Lượt B — Review trong hội thoại mới độc lập

- **Commit được soi:** `dd3784e` (`feat: filter rooms by attendee capacity`)
- **Thời gian bắt đầu:** `2026-12-30 09:36:39 +07:00` (`02:36:39Z`)
- **Thời gian kết thúc:** `2026-12-30 09:38:27 +07:00` (`02:38:27Z`)
- **Tổng thời gian:** **108 giây (1 phút 48 giây)**
- **Sửa file:** Không (xác nhận qua `git status`)
- **Tự chạy test:** Có — `npm test` đạt 34/34 pass (5 suites).

---

## Kết quả nguyên văn từ Lượt B

### 1. Danh sách phát hiện

1. **Hiển thị danh sách phòng cũ (stale data) khi request API bị lỗi**
   - Vị trí: `src/RoomsView.jsx`, dòng 94–106.
   - Mức độ: Trung bình
   - Mô tả: Khi đã tải phòng trước đó rồi request mới thất bại (`error` truthy, `validationError` rỗng), nhánh `!error && rooms.length === 0` là `false` nên rơi vào `else`, tiếp tục render `.card-grid` cũ bên dưới thông báo lỗi.
   - Cách kiểm chứng: Đọc và phân tích nhánh điều kiện render và state `rooms`/`error`.

2. **Thông báo lỗi sai ngữ nghĩa khi nhập số nguyên vượt quá `Number.MAX_SAFE_INTEGER`**
   - Vị trí: `src/roomFilter.js`, hàm `parseMinCapacity`, dòng 17–23.
   - Mức độ: Thấp
   - Mô tả: Gộp `!Number.isSafeInteger(parsed) || parsed < 1` vào chung thông báo `"Số người dự họp phải lớn hơn hoặc bằng 1."`.
   - Cách kiểm chứng: Chạy `parseMinCapacity` bằng `node --input-type=module -e` và gọi API `GET /api/rooms?date=2027-03-15&minCapacity=9007199254740992` -> `400` với `{"error":"Số người dự họp phải lớn hơn hoặc bằng 1."}`.

3. **Gọi API ngay trên từng ký tự gõ, không có debounce và không hủy request cũ bằng `AbortController`**
   - Vị trí: `src/RoomsView.jsx`, `useEffect` dòng 16–53.
   - Mức độ: Thấp
   - Mô tả: Mỗi chữ số gõ vào kích hoạt `fetch` và `setLoading(true)` gây nhấp nháy UI; cờ `cancelled` chặn setState nhưng không hủy request cũ bằng `AbortController`.
   - Cách kiểm chứng: Đọc code `src/RoomsView.jsx` dòng 16–53 và 94–96.

4. **Tham số query `minCapacity` bị lặp không bị từ chối ở API**
   - Vị trí: `server/index.js`, dòng 84 (`url.searchParams.get('minCapacity')`).
   - Mức độ: Thấp
   - Mô tả: `/api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` chỉ lấy giá trị đầu (`8`) và bỏ qua giá trị lỗi thứ hai, trả `200`. Có thể siết chặt bằng `getAll('minCapacity')`.
   - Cách kiểm chứng: Gọi trực tiếp `GET /api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` trên server test tạm -> trả `200` với `[Phòng Trúc, Phòng Mai]`.

5. **Độ phủ test chưa có test UI cho `RoomsView` và thiếu vài case biên**
   - Vị trí: `tests/room-capacity.test.js`.
   - Mức độ: Thấp
   - Mô tả: Thiếu test cho số vượt `Number.MAX_SAFE_INTEGER`, `minCapacity=%20%20`, và chưa có UI test cho `RoomsView`.
   - Cách kiểm chứng: Đọc `tests/room-capacity.test.js`, `package.json` và chạy `npm test`.

6. **Thiếu `aria-describedby` liên kết input với thông báo lỗi**
   - Vị trí: `src/RoomsView.jsx`, dòng 71–89.
   - Mức độ: Thấp
   - Mô tả: Chưa gắn `id` cho đoạn lỗi và `aria-describedby` trên `<input>`.
   - Cách kiểm chứng: Đọc JSX trong `src/RoomsView.jsx`.

### 2. Đường sai đã thử ở Lượt B
- Rỗng / khoảng trắng: `null`, `undefined`, `""`, `"   "`, `?minCapacity=%20%20` -> `200` (3 phòng)
- Số âm & số 0: `"-1"`, `"-0"`, `"0"` -> `400`
- Chữ / ký tự đặc biệt / thập phân / khoa học / full-width: `"abc"`, `"8.5"`, `"8,5"`, `"1e2"`, `"+8"`, `"８"` -> `400`
- Số có 0 đầu & khoảng trắng: `"08"`, `" 8 "` -> hợp lệ (`8`)
- Giá trị biên sức chứa thực tế (6, 10, 20): `6` (3 phòng), `7` (2 phòng), `8` (2 phòng), `21` (`[]`, `200`)
- Tràn safe integer: `9007199254740991` (`200`, `[]`), `9007199254740992` (`400`, phát hiện câu lỗi sai ngữ nghĩa), `999999999999999999999` (`400`)
- SQL injection: `?minCapacity=1%20OR%201=1` -> `400`
- Tham số trùng lặp: `?minCapacity=8&minCapacity=abc` -> `200` (phát hiện mới mục 4)

### 3. Kết luận của Lượt B
Có thể merge về mặt chức năng cốt lõi (34/34 test pass, đạt `AGENTS.md`), khuyến nghị sửa Phát hiện 1 (Trung bình) và tách câu thông báo quá lớn ở `src/roomFilter.js` trước khi merge.
