// Một số màu theo vai trò dùng trong code JavaScript, ở những chỗ không viết được className
// (ví dụ prop `color` của icon). Giá trị phải khớp palette trong tailwind.config.js.
export const colors = {
  textPrimary: "#2B2118", // ink900
  textSecondary: "#6B5A48", // ink600
  textMuted: "#7A6854", // ink400
  textOnPrimary: "#FFF6EC", // cream50
  textAccent: "#B04A1A", // clay500
  success: "#3E5C46", // moss600, dấu tích đạt điều kiện
  borderDefault: "#6B5A48", // ink600, viền thường của ô nhập
  bgPrimary: "#B04A1A", // clay500, nền/viền cam (ví dụ viền ảnh nhỏ đang chọn)
  danger: "#B23A2E", // brick600, chữ/icon việc nguy hiểm (Đăng xuất, Hủy tin)
  bgSurface: "#FBF6EC", // paper100, nền thẻ (viền quanh chấm online)
  star: "#E8B23A", // turmeric400, sao đánh giá đã tô
  starEmpty: "#D9C9AE", // kraft300, sao chưa tô
} as const;
