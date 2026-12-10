import { ActivityIndicator, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle, sinkStyle } from "@/constants/press";

// 3 kiểu nút trong Figma (component "Button"):
// primary = nền cam có bóng đổ, secondary = nền giấy viền mực, ghost = chỉ có chữ cam, danger-ghost = chữ đỏ,
// danger = nền đỏ có bóng đổ (nút chính của hộp xác nhận việc nguy hiểm, ví dụ Hủy tin ở 29b)
const VARIANTS = {
  primary: { box: "border-bold border-strong bg-primary", pressedBox: "", text: "text-on-primary", spinner: colors.textOnPrimary },
  secondary: { box: "border-bold border-strong", pressedBox: "bg-sunken", text: "text-primary", spinner: colors.textPrimary },
  ghost: { box: "", pressedBox: "bg-sunken", text: "text-accent", spinner: colors.textAccent },
  // Chữ đỏ, cho việc không hoàn tác được trong hộp xác nhận (Bỏ tin, Hủy tin…)
  "danger-ghost": { box: "", pressedBox: "bg-sunken", text: "text-danger", spinner: colors.textAccent },
  danger: { box: "border-bold border-strong bg-danger", pressedBox: "", text: "text-on-danger", spinner: colors.textOnPrimary },
} as const;

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: keyof typeof VARIANTS;
  disabled?: boolean; // mờ đi, bấm không được
  loading?: boolean; // đang gửi: hiện vòng xoay thay chữ, bấm không được
};

export function Button({ label, onPress, variant = "primary", disabled, loading }: ButtonProps) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
    >
      {/* Phần vẽ đổi theo pressed: primary "lún" xuống (mất bóng), còn lại co nhẹ và tối nền */}
      {({ pressed }) => (
        <View
          className={`h-12 items-center justify-center rounded-md px-5 ${v.box} ${
            pressed ? v.pressedBox : variant === "secondary" ? "bg-surface" : ""
          }`}
          style={[
            variant === "primary" || variant === "danger" ? sinkStyle(pressed) : shrinkStyle(pressed),
            disabled && { opacity: 0.4 },
          ]}
        >
          {loading ? (
            <ActivityIndicator color={v.spinner} />
          ) : (
            <AppText variant="label-m" className={v.text}>
              {label}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}
