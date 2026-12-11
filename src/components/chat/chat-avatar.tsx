import { Image } from "expo-image";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { initials } from "@/lib/format";

type ChatAvatarProps = {
  name: string;
  avatar: string | null;
  size: number; // 52 ở danh sách hội thoại, 42 ở header chat
  online?: boolean; // chấm xanh góc dưới phải
};

// Ảnh đại diện tròn trong chat; chưa có ảnh thì hiện chữ tắt. Đang online thì có chấm xanh rêu.
export function ChatAvatar({ name, avatar, size, online }: ChatAvatarProps) {
  const dot = size >= 50 ? 14 : 12;
  return (
    <View style={{ width: size, height: size }}>
      <View
        className="items-center justify-center overflow-hidden rounded-full border-bold border-strong bg-sunken"
        style={{ width: size, height: size }}
      >
        {avatar ? (
          <Image source={avatar} contentFit="cover" style={{ width: "100%", height: "100%" }} />
        ) : (
          <AppText variant="label-m">{initials(name)}</AppText>
        )}
      </View>
      {online && (
        <View
          className="absolute bottom-0 right-0 rounded-full border-bold bg-success"
          style={{ width: dot, height: dot, borderColor: colors.bgSurface }}
        />
      )}
    </View>
  );
}
