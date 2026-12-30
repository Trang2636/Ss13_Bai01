# Bằng chứng Lượt A — Review ngay trong cùng hội thoại

- **Commit được soi:** `dd3784e` (`feat: filter rooms by attendee capacity`)
- **Thời gian bắt đầu:** `2026-12-30 09:35:44 +07:00` (`02:35:44Z`)
- **Thời gian kết thúc:** `2026-12-30 09:36:33 +07:00` (`02:36:33Z`)
- **Tổng thời gian:** **49 giây**
- **Sửa file:** Không (xác nhận qua `git status`)

---

## Kết quả nguyên văn từ Lượt A

### 1. Danh sách phát hiện

1. **Hiển thị danh sách phòng cũ (stale data) khi API lỗi sau khi đã tải phòng trước đó**
   - Vị trí: `src/RoomsView.jsx`, khối render danh sách phòng (dòng 92–128) và `useEffect` (dòng 44–46).
   - Mức độ: Trung bình
   - Mô tả: Khi `error` được gán nhưng state `rooms` không được xóa/ẩn, nhánh `!error && rooms.length === 0` trả về `false` và component vẫn render `.card-grid` cũ bên dưới thông báo lỗi.
   - Cách kiểm chứng: Đọc trực tiếp logic `useEffect` và JSX điều kiện trong `src/RoomsView.jsx` từ `git show dd3784e`.

2. **Thông báo lỗi sai ngữ nghĩa khi nhập số nguyên quá lớn (vượt `Number.MAX_SAFE_INTEGER`)**
   - Vị trí: `src/roomFilter.js`, hàm `parseMinCapacity` (dòng 16–22).
   - Mức độ: Thấp
   - Mô tả: Gộp `!Number.isSafeInteger(parsed) || parsed < 1` nên khi nhập `99999999999999999999` lại trả `"Số người dự họp phải lớn hơn hoặc bằng 1."`.
   - Cách kiểm chứng: Chạy `parseMinCapacity('99999999999999999999')` và gọi `GET /api/rooms?minCapacity=99999999999999999999` trên server tạm -> trả `400` kèm câu lỗi trên.

3. **Gọi API liên tục trên mỗi ký tự gõ (không debounce) gây nháy trạng thái loading**
   - Vị trí: `src/RoomsView.jsx`, `useEffect` (dòng 16–53) và `onChange` (dòng 77).
   - Mức độ: Thấp
   - Mô tả: Khi gõ số nhiều chữ số (VD `10`, `20`), kích hoạt nhiều request liên tiếp kèm nhấp nháy `"Đang tải danh sách phòng..."`.
   - Cách kiểm chứng: Đọc luồng state `minCapacityInput -> minCapacityValue -> useEffect`.

4. **Thiếu `aria-describedby` nối ô nhập với thông báo lỗi và chưa có test cho tầng giao diện `RoomsView`**
   - Vị trí: `src/RoomsView.jsx` (dòng 70–89) và `tests/room-capacity.test.js`.
   - Mức độ: Thấp
   - Mô tả: Chưa gắn `id` cho lỗi và `aria-describedby` trên `<input>`; chưa có UI test tự động cho `RoomsView.jsx` (dự án hiện chỉ dùng `node --test`).
   - Cách kiểm chứng: Đọc `src/RoomsView.jsx`, `tests/room-capacity.test.js` và `package.json`.

### 2. Đường sai đã thử ở Lượt A
- `""`, `"   "`, không truyền `minCapacity`, `minCapacity=` -> `200` (3 phòng)
- `"8"`, `"08"`, `date=2027-03-15&minCapacity=8` -> `200` (2 phòng kèm `bookedSlots`)
- `"0"`, `"-1"`, `"-5"`, `"-999"`, `"abc"`, `"8.5"`, `"1e2"`, `"+8"` -> `400`
- `"99999999999999999999"` -> `400` (phát hiện câu lỗi sai ngữ nghĩa)
- `"8; DROP TABLE rooms;--"` -> `400` (bị chặn ở `parseMinCapacity`, SQL cũng dùng parameterized query)

### 3. Kết luận của Lượt A
Có thể merge được (Conditional Approve), nên sửa nhanh Phát hiện 1 và Phát hiện 2 nếu muốn hoàn thiện hơn trước khi merge.
