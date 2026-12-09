import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Khung chung của các màn đăng nhập/đăng ký: nền giấy, cuộn được khi bàn phím che.
// keyboardShouldPersistTaps="handled": bàn phím đang mở vẫn bấm được nút ngay lần đầu.
// automaticallyAdjustKeyboardInsets (iOS): bàn phím hiện thì tự chừa chỗ để cuộn tới ô đang gõ.
export function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-page">
      <ScrollView
        contentContainerClassName="flex-grow gap-4 px-4 pb-4 pt-4"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
