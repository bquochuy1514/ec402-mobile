import type { Icon } from "phosphor-react-native";
import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";

type DialogProps = {
  visible: boolean;
  icon: Icon;
  rotate?: string; // góc nghiêng của sticker, ví dụ "-5deg"
  title: string;
  message: string;
  onClose: () => void; // bấm nền tối hoặc vuốt/nút back (Android)
  children: ReactNode; // nội dung thêm + các nút
};

// Hộp thoại giữa màn (component "Dialog" trong Figma: màn 13, 29a–c): sticker icon cam dán nghiêng,
// tiêu đề, lời nhắn, rồi tới nút. Dùng <Modal transparent> của React Native: không tự vẽ nền,
// màn phía sau vẫn thấy qua lớp tối mờ.
export function Dialog({ visible, icon: IconComponent, rotate = "-4deg", title, message, onClose, children }: DialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          className="absolute inset-0"
          style={{ backgroundColor: `${colors.textPrimary}80` }}
          onPress={onClose}
          accessibilityLabel="Đóng"
        />
        <View
          className="w-full gap-4 rounded-[20px] border-bold border-strong bg-page px-5 pb-5 pt-6"
          style={hardShadow}
        >
          {/* Sticker trang trí, không bấm được */}
          <View
            className="h-[68px] w-[68px] items-center justify-center rounded-[18px] border-bold border-strong bg-primary"
            style={{ transform: [{ rotate }] }}
          >
            <IconComponent size={36} weight="bold" color={colors.textOnPrimary} />
          </View>
          <AppText variant="heading-l">{title}</AppText>
          <AppText className="text-secondary">{message}</AppText>
          {children}
        </View>
      </View>
    </Modal>
  );
}
