import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";

// Màn tạm cho các tab chưa làm: chỉ có tiêu đề.
// SafeAreaView edges={["top"]} đẩy nội dung xuống dưới Dynamic Island / tai thỏ.
// SafeAreaView tự đặt padding để chừa vùng an toàn nên padding riêng phải đặt ở View bên trong.
export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="px-4 pt-4">
        <AppText variant="heading-l">{title}</AppText>
        <AppText className="mt-2 text-secondary">Màn này đang làm.</AppText>
      </View>
    </SafeAreaView>
  );
}
