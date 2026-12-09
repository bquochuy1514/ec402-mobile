import { Text, type TextProps } from "react-native";

// 10 kiểu chữ trong Figma → font + cỡ chữ (khai báo trong tailwind.config.js)
const variants = {
  "display-xl": "font-bricolage-extrabold text-display-xl",
  "heading-l": "font-bricolage-extrabold text-heading-l",
  "heading-m": "font-bricolage-bold text-heading-m",
  "title-s": "font-vietnam-semibold text-title-s",
  "body-m": "font-vietnam text-body-m",
  "body-s": "font-vietnam text-body-s",
  "label-m": "font-vietnam-semibold text-label-m",
  "label-s": "font-vietnam-medium text-label-s",
  "hand-l": "font-hand text-hand-l",
  "hand-m": "font-hand text-hand-m",
} as const;

export type TextVariant = keyof typeof variants;

// Class màu chữ trong theme; nếu className đã có màu thì bỏ màu mặc định
const COLOR_CLASS = /(^|\s)text-(primary|secondary|muted|accent|on-[a-z]+|danger)(\s|$)/;

type AppTextProps = TextProps & {
  variant?: TextVariant;
  className?: string;
};

// Dùng thay cho <Text> ở mọi nơi: luôn có font Fleazo, mặc định Body/M màu chữ chính.
// Ví dụ: <AppText variant="heading-l" className="text-accent">Tiêu đề</AppText>
export function AppText({ variant = "body-m", className = "", ...rest }: AppTextProps) {
  const color = COLOR_CLASS.test(className) ? "" : "text-primary";
  return <Text className={`${variants[variant]} ${color} ${className}`} {...rest} />;
}
