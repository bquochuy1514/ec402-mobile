import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

type StepBarProps = {
  step: number; // bước đang ở, đếm từ 1
  total: number;
  label: string; // tên bước, ví dụ "Nhập mã"
};

// Thanh tiến trình nhiều bước (màn Quên mật khẩu 10a–c): bước đã qua và đang ở tô cam.
export function StepBar({ step, total, label }: StepBarProps) {
  return (
    <View className="gap-2">
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            className="h-1.5 flex-1 rounded-full"
            style={{ backgroundColor: i < step ? colors.bgPrimary : colors.borderDefault }}
          />
        ))}
      </View>
      <AppText variant="label-s" className="text-secondary">
        Bước {step}/{total} · {label}
      </AppText>
    </View>
  );
}
