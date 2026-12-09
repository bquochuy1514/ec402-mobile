import { CheckCircleIcon } from "phosphor-react-native/src/icons/CheckCircle";
import { CircleIcon } from "phosphor-react-native/src/icons/Circle";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

// Điều kiện mật khẩu, khớp RegisterDto / ResetPasswordDto của backend (và newPasswordError trong src/lib/validation.ts)
const RULES = [
  { label: "Ít nhất 6 ký tự", test: (p: string) => p.length >= 6 },
  { label: "Có chữ thường và chữ hoa", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "Có ít nhất 1 chữ số", test: (p: string) => /\d/.test(p) },
];

// Danh sách điều kiện tự tích khi gõ (màn Đăng ký, Đặt mật khẩu mới)
export function PasswordRules({ password }: { password: string }) {
  return (
    <View className="gap-1.5 rounded-md bg-sunken px-3 py-2.5">
      {RULES.map((rule) => {
        const passed = rule.test(password);
        return (
          <View key={rule.label} className="flex-row items-center gap-2">
            {passed ? (
              <CheckCircleIcon size={16} weight="bold" color={colors.success} />
            ) : (
              <CircleIcon size={16} weight="bold" color={colors.textPrimary} />
            )}
            {/* Nền trũng: chữ luôn text-primary (quy ước độ tương phản) */}
            <AppText variant="body-s">{rule.label}</AppText>
          </View>
        );
      })}
    </View>
  );
}
