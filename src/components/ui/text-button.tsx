import { Pressable } from "react-native";

import { AppText } from "@/components/ui/app-text";

const TONES = {
  accent: "text-accent", // link cam: "Đăng ký", "Gửi lại", "Thử lại"
  secondary: "text-secondary", // chữ nâu nhạt: "Để sau"
} as const;

type TextButtonProps = {
  label: string;
  onPress?: () => void;
  tone?: keyof typeof TONES;
  disabled?: boolean; // chữ xám, bấm không được
};

// Nút chỉ có chữ (link). Nhấn thì chữ mờ đi; vùng chạm nới thêm 12px mỗi phía cho đủ 44px.
export function TextButton({ label, onPress, tone = "accent", disabled }: TextButtonProps) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={12} accessibilityRole="button">
      {({ pressed }) => (
        <AppText
          variant="label-m"
          className={disabled ? "text-muted" : TONES[tone]}
          style={pressed ? { opacity: 0.5 } : undefined}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}
