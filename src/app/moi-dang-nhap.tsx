import { router, useLocalSearchParams } from "expo-router";
import { ChatCircleDotsIcon } from "phosphor-react-native/src/icons/ChatCircleDots";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { PlusIcon } from "phosphor-react-native/src/icons/Plus";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BottomSheet } from "@/components/layout/bottom-sheet";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import type { AuthReason } from "@/hooks/use-require-auth";

// Icon và tiêu đề theo lý do bị mời đăng nhập; câu mô tả và 3 nút dùng chung
const REASONS = {
  chat: { Icon: ChatCircleDotsIcon, title: "Đăng nhập để nhắn người bán" },
  save: { Icon: HeartIcon, title: "Đăng nhập để lưu tin" },
  post: { Icon: PlusIcon, title: "Đăng nhập để đăng tin" },
  review: { Icon: StarIcon, title: "Đăng nhập để đánh giá" },
} as const;

// Màn Mời đăng nhập (màn 28): khung trượt từ dưới lên, đè lên màn đang xem (thấy mờ phía sau).
// Route riêng mở dạng "transparentModal" (nền trong suốt), khung trượt là BottomSheet.
// Tham số reason: chat | save | post | review.
export default function LoginPromptScreen() {
  const { reason = "chat" } = useLocalSearchParams<{ reason?: AuthReason }>();
  const { Icon, title } = REASONS[reason] ?? REASONS.chat;
  const insets = useSafeAreaInsets();

  // Thay màn này bằng màn Đăng nhập/Đăng ký: đăng nhập xong hoặc "Để sau" là về thẳng màn đang xem
  const goTo = (path: "/dang-nhap" | "/dang-ky") => router.replace(path);

  return (
    <BottomSheet
      onClose={() => router.back()}
      className="items-center gap-4 px-5 pt-6"
      style={{ paddingBottom: insets.bottom + 16 }}
    >
      {/* Sticker icon dán nghiêng: trang trí, không bấm được */}
      <View
        className="h-[68px] w-[68px] items-center justify-center rounded-[18px] border-bold border-strong bg-primary"
        style={[{ transform: [{ rotate: "-5deg" }] }, hardShadow]}
      >
        <Icon size={36} weight="bold" color={colors.textOnPrimary} />
      </View>

      <View className="gap-2 self-stretch">
        <AppText variant="heading-l">{title}</AppText>
        <AppText className="text-secondary">
          Xem tin thì thoải mái. Còn nhắn tin, lưu tin hay đăng tin thì cần tài khoản Fleazo nha.
        </AppText>
      </View>

      <View className="gap-3 self-stretch">
        <Button label="Đăng nhập" onPress={() => goTo("/dang-nhap")} />
        <Button label="Tạo tài khoản mới" variant="secondary" onPress={() => goTo("/dang-ky")} />
        <Button label="Để sau" variant="ghost" onPress={() => router.back()} />
      </View>
    </BottomSheet>
  );
}
