import { router, useLocalSearchParams } from "expo-router";
import { ChatCircleDotsIcon } from "phosphor-react-native/src/icons/ChatCircleDots";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { PlusIcon } from "phosphor-react-native/src/icons/Plus";
import { useEffect, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
} as const;

// Màn Mời đăng nhập (màn 28): khung trượt từ dưới lên, đè lên màn đang xem (thấy mờ phía sau).
// Route riêng mở dạng "transparentModal" (nền trong suốt), khung trượt tự vẽ.
// Tham số reason: chat | save | post.
export default function LoginPromptScreen() {
  const { reason = "chat" } = useLocalSearchParams<{ reason?: AuthReason }>();
  const { Icon, title } = REASONS[reason] ?? REASONS.chat;
  const insets = useSafeAreaInsets();

  // Hiệu ứng trượt lên: khung bắt đầu ở dưới mép màn (dịch xuống 500px) rồi nảy lên vị trí 0.
  // Animated là thư viện hiệu ứng có sẵn của React Native, chạy mượt vì đẩy xuống luồng native.
  // useState(() => …): tạo giá trị hiệu ứng đúng một lần khi màn mở, các lần vẽ lại dùng lại nó
  const [translateY] = useState(() => new Animated.Value(500));
  useEffect(() => {
    Animated.spring(translateY, { toValue: 0, bounciness: 4, useNativeDriver: true }).start();
  }, [translateY]);

  // Thay màn này bằng màn Đăng nhập/Đăng ký: đăng nhập xong hoặc "Để sau" là về thẳng màn đang xem
  const goTo = (path: "/dang-nhap" | "/dang-ky") => router.replace(path);

  return (
    <View className="flex-1 justify-end">
      {/* Lớp tối phía sau: bấm vào thì đóng, như "Để sau" */}
      <Pressable
        className="absolute inset-0"
        style={{ backgroundColor: `${colors.textPrimary}80` }} // mực đen, độ mờ 50%
        onPress={() => router.back()}
        accessibilityLabel="Đóng"
      />

      <Animated.View
        className="items-center gap-4 rounded-t-[20px] border-bold border-strong bg-page px-5 pt-6"
        style={{ paddingBottom: insets.bottom + 16, transform: [{ translateY }] }}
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
      </Animated.View>
    </View>
  );
}
