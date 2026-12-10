import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { sinkStyle } from "@/constants/press";

// Thẻ vàng "Để AI điền giúp" dưới mục ảnh của form Đăng tin (AIAssist trong Figma 11b).
// Có bóng đổ nên nhấn thì "lún" xuống như nút chính.
export function AiAssistCard({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Để AI điền giúp">
      {({ pressed }) => (
        <View
          className="flex-row items-center gap-3 rounded-[14px] border-bold border-strong bg-warning px-3.5 py-3"
          style={sinkStyle(pressed)}
        >
          <SparkleIcon size={26} weight="bold" color={colors.textPrimary} />
          <View className="flex-1 gap-0.5">
            <AppText variant="hand-l">Để AI điền giúp</AppText>
            <AppText variant="body-s">Nhìn ảnh rồi gợi ý tiêu đề, danh mục và mô tả.</AppText>
          </View>
          <CaretRightIcon size={20} weight="bold" color={colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}
