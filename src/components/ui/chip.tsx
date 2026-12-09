import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";

// 3 kiểu chip trong Figma (component "Chip"):
// default = viền trên nền giấy, selected = đang chọn (nền mực), highlight = nổi bật (nền vàng)
const TONES = {
  default: { box: "bg-surface", text: "text-primary" },
  selected: { box: "bg-inverse", text: "text-on-success" },
  highlight: { box: "bg-warning", text: "text-on-warning" },
} as const;

type ChipProps = {
  label: string;
  tone?: keyof typeof TONES;
};

// Chip chỉ để hiển thị. Chip bấm được (bộ lọc) sẽ bọc trong Pressable khi cần.
export function Chip({ label, tone = "default" }: ChipProps) {
  return (
    <View className={`self-start rounded-full border-thin border-strong px-3 py-1 ${TONES[tone].box}`}>
      <AppText variant="label-s" className={TONES[tone].text}>
        {label}
      </AppText>
    </View>
  );
}
