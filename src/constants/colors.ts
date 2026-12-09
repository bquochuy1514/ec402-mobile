// Một số màu theo vai trò dùng trong code JavaScript, ở những chỗ không viết được className
// (ví dụ prop `color` của icon). Giá trị phải khớp palette trong tailwind.config.js.
export const colors = {
  textPrimary: "#2B2118", // ink900
  textSecondary: "#6B5A48", // ink600
  textMuted: "#7A6854", // ink400
  textOnPrimary: "#FFF6EC", // cream50
  textAccent: "#B04A1A", // clay500
  bgPrimary: "#B04A1A", // clay500, nền/viền cam (ví dụ viền ảnh nhỏ đang chọn)
} as const;
