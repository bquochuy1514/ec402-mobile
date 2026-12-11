import type { Icon } from "phosphor-react-native";
import { ArrowBendUpLeftIcon } from "phosphor-react-native/src/icons/ArrowBendUpLeft";
import { ArrowCounterClockwiseIcon } from "phosphor-react-native/src/icons/ArrowCounterClockwise";
import { CopyIcon } from "phosphor-react-native/src/icons/Copy";
import { Modal, Pressable, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";

// Vị trí bong bóng trên màn hình (đo bằng measureInWindow lúc nhấn giữ)
export type BubbleFrame = { x: number; y: number; width: number; height: number };

type MessageMenuProps = {
  frame: BubbleFrame | null; // null = đóng menu
  mine: boolean; // tin của mình: menu canh phải, có thêm "Thu hồi"
  onReply: () => void;
  onCopy: () => void;
  onRecall: () => void;
  onClose: () => void;
};

const MENU_WIDTH = 200;
const ROW_HEIGHT = 46;
const GAP = 8; // khoảng cách giữa bong bóng và menu

// Menu khi nhấn giữ tin nhắn (màn 15b): nền tối mờ, menu nổi ngay dưới bong bóng
// (gần đáy màn thì bật lên trên). Vẽ trong <Modal transparent> nên nằm đè lên mọi thứ.
export function MessageMenu({ frame, mine, onReply, onCopy, onRecall, onClose }: MessageMenuProps) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const items: { label: string; icon: Icon; danger?: boolean; onPress: () => void }[] = [
    { label: "Trả lời", icon: ArrowBendUpLeftIcon, onPress: onReply },
    { label: "Sao chép", icon: CopyIcon, onPress: onCopy },
    ...(mine ? [{ label: "Thu hồi", icon: ArrowCounterClockwiseIcon, danger: true, onPress: onRecall }] : []),
  ];

  // Tính chỗ đặt menu: ưu tiên dưới bong bóng, không đủ chỗ thì đặt trên, cuối cùng ép vào trong màn
  let top = 0;
  let left = 0;
  if (frame) {
    const menuHeight = items.length * ROW_HEIGHT + 4;
    const below = frame.y + frame.height + GAP;
    const above = frame.y - GAP - menuHeight;
    const bottomLimit = screenHeight - insets.bottom - 80; // chừa ô nhập tin
    top = below + menuHeight <= bottomLimit ? below : Math.max(above, insets.top + 8);
    // Tin mình (lệch phải): menu canh mép phải bong bóng; tin người kia: canh mép trái
    left = mine ? frame.x + frame.width - MENU_WIDTH : frame.x;
    left = Math.min(Math.max(left, 16), screenWidth - MENU_WIDTH - 16);
  }

  return (
    <Modal visible={!!frame} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="absolute inset-0"
        style={{ backgroundColor: `${colors.textPrimary}66` }}
        onPress={onClose}
        accessibilityLabel="Đóng menu"
      />
      {/* Khung ngoài mang bóng đổ; khung trong cắt góc (overflow-hidden) để nền nhấn không lòi ra ngoài góc bo */}
      <View
        className="absolute rounded-[14px] border-bold border-strong bg-surface"
        style={[hardShadow, { top, left, width: MENU_WIDTH }]}
      >
        <View className="overflow-hidden rounded-[12px]">
        {items.map((item, index) => (
          <Pressable key={item.label} onPress={item.onPress} accessibilityRole="button">
              {({ pressed }) => (
                <View
                  className={`flex-row items-center gap-3 px-4 ${index > 0 ? "border-t-thin border-subtle" : ""} ${
                    pressed ? "bg-sunken" : ""
                  }`}
                  style={{ height: ROW_HEIGHT }}
                >
                  <item.icon size={20} weight="bold" color={item.danger ? colors.danger : colors.textPrimary} />
                  <AppText variant="label-m" className={item.danger ? "text-danger" : "text-primary"}>
                    {item.label}
                  </AppText>
                </View>
              )}
          </Pressable>
        ))}
        </View>
      </View>
    </Modal>
  );
}
