# Chế độ chấm điểm

Dùng khi người dùng hỏi "bài này có giống AI viết không", "chấm xem", "kiểm tra giọng AI". Không viết lại bài, trừ khi được yêu cầu.

## Cách tính điểm (0–100, càng cao càng giống AI)

1. Đếm dấu hiệu theo `signals.md`, bỏ qua chỗ nằm trong trích dẫn, tên riêng, mẫu bắt buộc.
2. Cộng điểm thô:
   - Mỗi lần xuất hiện dấu hiệu **nhóm A** hoặc **E1**: 6 điểm.
   - Mỗi lần dấu hiệu **nhóm B, C, D, E2–E4, F**: 3 điểm.
   - Mỗi lần dấu hiệu **yếu**: 1 điểm (chỉ tính khi cùng đoạn có từ hai dấu hiệu khác).
3. Quy về mật độ: `điểm = điểm thô × 300 / số chữ của bài`, làm tròn, tối đa 100.
   (Bài 300 chữ có điểm thô 30 → 30 điểm; bài 600 chữ cùng điểm thô → 15 điểm.)
4. Cộng thêm 10 điểm nếu có **nhịp đều** rõ (B3) trên toàn bài; trừ 10 điểm nếu bài có chi tiết riêng, lạ, khó bịa (địa danh nhỏ, tên người, thông số thật, trải nghiệm cụ thể). Giữ trong khoảng 0–100.

Đây là ước lượng để định hướng sửa, không phải máy dò AI và không chứng minh ai đã viết bài.

## Thang đọc kết quả

| Điểm | Đọc là | Gợi ý |
|---|---|---|
| 0–20 | Đọc như người viết | Không cần sửa, hoặc sửa vài chỗ |
| 21–45 | Có vài dấu vết AI | Sửa nhẹ |
| 46–70 | Giọng AI rõ | Sửa bình thường |
| 71–100 | Gần như nguyên văn AI | Sửa mạnh, viết lại theo ý chính |

## Mẫu báo cáo

```
Điểm giọng AI: 58/100 (giọng AI rõ)

Dấu hiệu tìm thấy (mạnh trước):
- A1 "không chỉ… mà còn": 3 lần (đoạn 1, 2, 4)
- A7 mở bài thời đại hóa: "Trong bối cảnh xã hội hiện đại ngày nay…"
- C1 "đóng vai trò quan trọng": 2 lần
- B4 từ nối đầu câu: "Bên cạnh đó", "Ngoài ra", "Hơn thế nữa"
- A8 kết bài hô hào: "Mỗi chúng ta hãy…"

Điểm cộng giọng người: có chi tiết riêng (tên xóm, giờ giấc cụ thể).

Nên sửa trước: mở bài và kết bài, rồi 3 chỗ "không chỉ… mà còn".
```

Sau báo cáo, hỏi một câu: có muốn sửa luôn không.

## Chế độ "lặp đến khi sạch"

Chấm → sửa → chấm lại bản sửa. Dừng khi điểm ≤ 20 hoặc sau 3 vòng. Báo điểm từng vòng trên một dòng, rồi đưa bản cuối.
