// Màu gốc lấy từ Figma (collection "Primitives"). Chỉ dùng trong file này,
// code giao diện dùng màu theo vai trò bên dưới.
const palette = {
  paper100: "#FBF6EC",
  paper200: "#F4ECDC",
  kraft300: "#D9C9AE",
  ink900: "#2B2118",
  ink600: "#6B5A48",
  ink400: "#7A6854", // đậm lên 2026-11-23 cho đủ tương phản 4.5:1
  clay500: "#B04A1A", // như trên
  clay600: "#8E3A16",
  moss600: "#3E5C46",
  turmeric400: "#E8B23A",
  brick600: "#B23A2E",
  cream50: "#FFF6EC",
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Tailwind chỉ sinh style cho class xuất hiện trong các file này
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  // Preset của NativeWind: đổi class Tailwind thành style React Native
  presets: [require("nativewind/preset")],
  // Fleazo chỉ có giao diện sáng. "class" = chỉ bật dark khi tự gán class "dark",
  // không tự theo cài đặt của máy. Mặc định "media" làm bản web báo lỗi
  // "Cannot manually set color scheme".
  darkMode: "class",
  theme: {
    extend: {
      // Tên font phải khớp tên đặt trong useFonts (src/app/_layout.tsx).
      // Mỗi độ đậm là một font riêng nên không dùng font-bold với các font này.
      fontFamily: {
        "bricolage-bold": ["BricolageGrotesque-Bold"],
        "bricolage-extrabold": ["BricolageGrotesque-ExtraBold"],
        vietnam: ["BeVietnamPro-Regular"],
        "vietnam-medium": ["BeVietnamPro-Medium"],
        "vietnam-semibold": ["BeVietnamPro-SemiBold"],
        hand: ["PatrickHand-Regular"],
      },
      // Khoảng cách dùng thang mặc định của Tailwind (p-1 = 4px … p-10 = 40px), đã khớp Figma.
      // Bo góc: ghi đè sm/md/lg cho khớp "radius" trong Figma (md = 10px không có sẵn).
      borderRadius: {
        sm: "4px",
        md: "10px",
        lg: "16px",
      },
      // Độ dày viền theo "stroke" trong Figma: border-thin, border-bold
      borderWidth: {
        thin: "1.5px",
        bold: "2px",
      },
      // Cỡ chữ theo 10 kiểu chữ trong Figma: [cỡ, { chiều cao dòng, khoảng cách chữ }]
      fontSize: {
        "display-xl": ["32px", { lineHeight: "36px", letterSpacing: "-0.5px" }],
        "heading-l": ["24px", { lineHeight: "30px", letterSpacing: "-0.3px" }],
        "heading-m": ["20px", { lineHeight: "26px", letterSpacing: "-0.2px" }],
        "title-s": ["16px", { lineHeight: "22px" }],
        "body-m": ["15px", { lineHeight: "22px" }],
        "body-s": ["13px", { lineHeight: "18px" }],
        "label-m": ["15px", { lineHeight: "20px" }],
        "label-s": ["12px", { lineHeight: "16px" }],
        "hand-l": ["24px", { lineHeight: "28px" }],
        "hand-m": ["18px", { lineHeight: "22px" }],
      },
      // Màu theo vai trò, khớp tên biến "Color" trong Figma.
      // Chú ý: cùng chữ "primary" nhưng bg-primary là cam đất, text-primary là mực đen.
      backgroundColor: {
        page: palette.paper200, // nền màn hình
        surface: palette.paper100, // nền thẻ, ô nhập, thanh dưới
        sunken: palette.kraft300, // nền chìm: ô ảnh trống, ô bị khóa
        primary: palette.clay500, // nút chính
        "primary-pressed": palette.clay600, // nút chính khi đang bấm
        success: palette.moss600,
        warning: palette.turmeric400, // sticker vàng
        danger: palette.brick600,
        inverse: palette.ink900, // nền tối: chip đang chọn, màn xem ảnh
      },
      textColor: {
        primary: palette.ink900, // chữ chính
        secondary: palette.ink600, // chữ phụ
        muted: palette.ink400, // chữ mờ, placeholder
        accent: palette.clay500, // chữ nhấn màu cam
        "on-primary": palette.cream50, // chữ trên nền primary
        "on-success": palette.paper200,
        "on-warning": palette.ink900,
        "on-danger": palette.paper100,
        danger: palette.brick600, // chữ báo lỗi
      },
      borderColor: {
        strong: palette.ink900, // viền mực đậm của thẻ, nút
        default: palette.ink600,
        subtle: palette.kraft300, // vạch ngăn nhạt
        danger: palette.brick600, // viền ô lỗi
      },
    },
  },
  plugins: [],
};
