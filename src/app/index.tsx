import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { hardShadow } from "@/constants/shadow";

// Màn thử theme: màu, font và 10 kiểu chữ Fleazo
export default function Index() {
  return (
    <View className="flex-1 items-center justify-center bg-page p-6">
      <View
        className="w-full gap-2 rounded-lg border-bold border-strong bg-surface p-5"
        style={hardShadow}
      >
        <AppText variant="display-xl">Display XL</AppText>
        <AppText variant="heading-l" className="text-accent">
          Heading L · Lục theo sạp
        </AppText>
        <AppText variant="heading-m">Heading M · Mới lên kệ</AppText>
        <AppText variant="title-s">Title S · Sạp của người bán</AppText>
        <AppText>Body M (mặc định) · Giáo trình còn sạch, gửi đúng hẹn.</AppText>
        <AppText variant="body-s" className="text-secondary">
          Body S · Linh Trung · 2 ngày
        </AppText>
        <AppText variant="label-m">Label M · Nhắn người bán</AppText>
        <AppText variant="label-s" className="text-muted">
          Label S · Tiêu đề
        </AppText>
        <AppText variant="hand-l" className="text-accent">
          Hand L · 45.000đ
        </AppText>
        <AppText variant="hand-m" className="text-accent">
          Hand M · 4 sao · Ưng ý
        </AppText>
        <View
          className="mt-2 self-start rounded-md border-bold border-strong bg-primary px-4 py-3"
          style={hardShadow}
        >
          <AppText variant="label-m" className="text-on-primary">
            Nút chính
          </AppText>
        </View>
      </View>
    </View>
  );
}
