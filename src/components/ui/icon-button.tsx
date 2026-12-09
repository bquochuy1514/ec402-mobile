import type { Icon } from "phosphor-react-native";
import { Pressable, View } from "react-native";

import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";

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
      // self-start: không bị kéo giãn hết bề ngang khi nằm trong cột (lỗi mũi tên bè ra)
      className="self-start"
    >
      {({ pressed }) => (
        <View
          className={`items-center justify-center rounded-full border-bold border-strong ${
            size === 44 ? "h-11 w-11" : "h-10 w-10"
          } ${pressed ? "bg-sunken" : "bg-surface"}`}
          style={shrinkStyle(pressed)}
        >
          <IconComponent size={size === 44 ? 22 : 20} weight="bold" color={colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}
