import type { Icon } from "phosphor-react-native";
import { Pressable } from "react-native";

import { colors } from "@/constants/colors";

type IconButtonProps = {
  icon: Icon;
  label: string; // đọc cho trình đọc màn hình (VoiceOver), vì nút không có chữ
  onPress?: () => void;
  size?: 44 | 40;
};

// Nút tròn chỉ có icon, nền giấy viền mực (nút quay lại, chia sẻ, đóng, ảnh trước/sau)
export function IconButton({ icon: IconComponent, label, onPress, size = 44 }: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      // Nút 40px: nới vùng chạm cho đủ 44×44
      hitSlop={(44 - size) / 2}
      className="items-center justify-center rounded-full border-bold border-strong bg-surface"
      style={({ pressed }) => ({ width: size, height: size, opacity: pressed ? 0.7 : 1 })}
    >
      <IconComponent size={size === 44 ? 22 : 20} weight="bold" color={colors.textPrimary} />
    </Pressable>
  );
}
