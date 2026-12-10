import { XIcon } from "phosphor-react-native/src/icons/X";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";

type SelectChipProps = {
  label: string;
  selected?: boolean; // đang chọn: nền mực, chữ kem
  removable?: boolean; // có dấu ✕ (chip bộ lọc đang bật ở màn kết quả)
  onPress?: () => void;
};

// Chip bấm được: lựa chọn trong bảng lọc (Sắp xếp, Tình trạng, mốc giá) và chip bộ lọc đang bật.
// Khác Chip (chỉ hiển thị) ở chỗ có hiệu ứng nhấn và vùng chạm nới cho đủ 44px.
export function SelectChip({ label, selected, removable, onPress }: SelectChipProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={removable ? `Bỏ lọc ${label}` : label}
    >
      {({ pressed }) => (
        <View
          className={`flex-row items-center gap-1.5 rounded-full border-bold border-strong py-1.5 ${
            removable ? "pl-3 pr-2" : "px-3.5"
          } ${selected ? "bg-inverse" : pressed ? "bg-sunken" : "bg-surface"}`}
          style={shrinkStyle(pressed)}
        >
          <AppText variant="label-s" className={selected ? "text-on-success" : "text-primary"}>
            {label}
          </AppText>
          {removable && <XIcon size={14} weight="bold" color={colors.textPrimary} />}
        </View>
      )}
    </Pressable>
  );
}
