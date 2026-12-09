import { router } from "expo-router";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

// Màn Đăng tin: nằm ngoài nhóm (tabs) nên che cả thanh tab, mở bằng nút + ở giữa.
// Tạm thời chỉ có header; nút ✕ đóng màn và quay về tab đang đứng.
// Padding đặt ở View bên trong vì SafeAreaView tự đặt padding để chừa vùng an toàn.
export default function PostScreen() {
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pt-2">
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          className="h-11 w-11 items-center justify-center rounded-full border-thin border-strong bg-surface"
        >
          <XIcon size={22} weight="bold" color={colors.textPrimary} />
        </Pressable>
        <AppText variant="heading-m">Đăng tin</AppText>
      </View>
      <AppText className="mt-4 px-4 text-secondary">Màn này đang làm.</AppText>
    </SafeAreaView>
  );
}
