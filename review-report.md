# Biên bản review

Phạm vi review: Commit `dd3784e` (`feat: filter rooms by attendee capacity`) — đối chiếu `docs/feature-request.md` và `AGENTS.md` (gộp kết quả Lượt A cùng hội thoại và Lượt B hội thoại mới).
Ngày review: 30/12/2026

| # | Phát hiện | Mức agent xếp | Đã kiểm bằng cách nào | Phân loại | Quyết định và lý do |
|---|---|---|---|---|---|
| 1 | `src/RoomsView.jsx`: Khi API `/api/rooms` lỗi sau khi đã tải phòng trước đó, danh sách phòng cũ (stale data) vẫn hiển thị dưới thông báo lỗi | Trung bình (A, B) | Đọc trực tiếp điều kiện render dòng 94–106 và nhánh `.catch` trong `src/RoomsView.jsx` | đã xác nhận | **Sửa** — Ẩn `.card-grid` khi `activeError` có giá trị và xóa `rooms` khi fetch thất bại để tránh hiển thị dữ liệu cũ sai ngữ cảnh |
| 2 | `src/roomFilter.js`: Nhập số nguyên vượt `Number.MAX_SAFE_INTEGER` (VD: `9007199254740992`) trả thông báo `"Số người dự họp phải lớn hơn hoặc bằng 1."` sai ngữ nghĩa | Thấp (A, B) | Chạy `parseMinCapacity('9007199254740992')` và gọi API `GET /api/rooms?minCapacity=9007199254740992` -> `400` với câu lỗi sai ngữ nghĩa | đã xác nhận | **Sửa** — Tách riêng thông báo `"Số người dự họp quá lớn."` khi `!Number.isSafeInteger(parsed)` |
| 3 | `src/RoomsView.jsx`: Gọi API trên từng phím gõ (không debounce) và chưa dùng `AbortController` để hủy request cũ | Thấp (A, B) | Đọc `useEffect` dòng 16–53 trong `src/RoomsView.jsx` | tùy bối cảnh | **Sửa một phần** — Thêm `AbortController` hủy request cũ để sạch tài nguyên; không thêm debounce để phản hồi lọc tức thì với dữ liệu nhỏ |
| 4 | `src/RoomsView.jsx`: Thiếu `aria-describedby` liên kết `<input>` với thông báo lỗi `role="alert"` | Thấp (A, B) | Đọc JSX dòng 71–89 trong `src/RoomsView.jsx` | đã xác nhận | **Sửa** — Thêm `id="rooms-filter-error"` và `aria-describedby` cho `<input>` để tăng accessibility |
| 5 | `server/index.js`: Truyền lặp tham số `?minCapacity=8&minCapacity=abc` không bị từ chối vì `searchParams.get` chỉ lấy giá trị đầu | Thấp (chỉ B) | Đọc dòng 84 `server/index.js` và gọi thật `GET /api/rooms?date=2027-03-15&minCapacity=8&minCapacity=abc` -> trả `200` | đã xác nhận | **Sửa** — Dùng `searchParams.getAll('minCapacity')` và trả `400` nếu truyền nhiều hơn 1 giá trị |
| 6 | `tests/room-capacity.test.js`: Thiếu test cho số vượt `MAX_SAFE_INTEGER`, `minCapacity=%20%20`, tham số trùng lặp; chưa có UI test tự động | Thấp (A, B) | Đọc `tests/room-capacity.test.js`, `package.json` và chạy `npm test` | đã xác nhận (case biên) / tùy bối cảnh (UI test) | **Sửa phần test biên** — Bổ sung đầy đủ test cho `MAX_SAFE_INTEGER`, `%20%20` và tham số trùng lặp; giữ nguyên runner `node --test` không cài thêm jsdom |

Phân loại: đã xác nhận / đúng nhưng đã biết / tùy bối cảnh / chưa kiểm / sai.
