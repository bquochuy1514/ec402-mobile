import type { Icon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";

type EmptyStateProps = {
  icon: Icon;
  title: string;
  message: string;
  children?: ReactNode; // nút hành động bên dưới (ví dụ "Xem tin mới")
};

// Màn trống: sticker icon dán nghiêng, tiêu đề, lời nhắn, nút hành động (màn 21b, 30a–c trong Figma)
export function EmptyState({ icon: IconComponent, title, message, children }: EmptyStateProps) {
  return (
    <View className="items-center gap-3 pt-[90px]">
      {/* Sticker trang trí, không bấm được */}
      <View
        className="mb-2 h-24 w-24 items-center justify-center rounded-[24px] border-bold border-strong bg-surface"
        style={[{ transform: [{ rotate: "6deg" }] }, hardShadow]}
      >
        <IconComponent size={48} weight="bold" color={colors.textPrimary} />
      </View>
      <AppText variant="heading-m" className="text-center">
        {title}
      </AppText>
      <AppText className="text-center text-secondary">{message}</AppText>
      {children && <View className="mt-1 items-center gap-3">{children}</View>}
    </View>
  );
}
