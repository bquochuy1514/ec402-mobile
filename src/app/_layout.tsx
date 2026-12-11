// Nạp CSS Tailwind một lần ở khung ngoài cùng → mọi màn đều dùng được className
import "../global.css";

import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
} from "@expo-google-fonts/be-vietnam-pro";
import {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from "@expo-google-fonts/bricolage-grotesque";
import { PatrickHand_400Regular } from "@expo-google-fonts/patrick-hand";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "@/providers/auth-provider";
import { SocketProvider } from "@/providers/socket-provider";

// Màn "neo" của Stack gốc: luôn có 4 tab nằm dưới cùng. Nhờ vậy dù app mở thẳng vào màn khác
// (Expo Go tải lại khi đang ở màn Đăng nhập, mở bằng link…), đóng màn đó vẫn quay về tab.
export const unstable_settings = { anchor: "(tabs)" };

// Giữ màn chờ cho tới khi font nạp xong, tránh chữ nháy từ font hệ thống sang font Fleazo.
// Gọi ở ngoài component để chạy ngay khi app mở.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Mỗi độ đậm là một tên font riêng: trên iOS, font tự thêm không tự đổi độ đậm theo fontWeight
  const [loaded, error] = useFonts({
    "BricolageGrotesque-Bold": BricolageGrotesque_700Bold,
    "BricolageGrotesque-ExtraBold": BricolageGrotesque_800ExtraBold,
    "BeVietnamPro-Regular": BeVietnamPro_400Regular,
    "BeVietnamPro-Medium": BeVietnamPro_500Medium,
    "BeVietnamPro-SemiBold": BeVietnamPro_600SemiBold,
    "PatrickHand-Regular": PatrickHand_400Regular,
  });

  useEffect(() => {
    // Nạp xong (hoặc lỗi) thì tắt màn chờ; lỗi thì app vẫn chạy bằng font hệ thống
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  // Chưa nạp xong thì chưa vẽ gì, màn chờ vẫn đang che
  if (!loaded && !error) return null;

  // Tắt thanh tiêu đề mặc định: mỗi màn Fleazo tự vẽ header theo Figma.
  // (tabs) là 4 tab dưới; dang-tin trượt từ dưới lên che cả thanh tab.
  // fullScreenModal (khác "modal"): không vuốt xuống để đóng được, tránh lỡ tay mất tin đang viết.
  // AuthProvider bọc ngoài cùng: màn nào cũng đọc được trạng thái đăng nhập bằng useAuth()
  return (
    // GestureHandlerRootView: thư viện cử chỉ cần bọc ngoài cùng app (dùng cho phóng to ảnh ở màn 06)
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        {/* SocketProvider nằm trong AuthProvider: cần biết ai đang đăng nhập để kết nối chat */}
        <SocketProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="dang-tin"
              options={{ presentation: "fullScreenModal" }}
            />
            {/* Chi tiết tin: màn mới trượt từ phải sang, vuốt từ mép trái để quay lại (mặc định của Stack) */}
            <Stack.Screen name="san-pham/[id]" />
            {/* Xem ảnh: hiện dần lên, phủ kín màn */}
            <Stack.Screen
              name="san-pham/[id]/anh"
              options={{ presentation: "fullScreenModal", animation: "fade" }}
            />
            {/* Đăng nhập, đăng ký, xác thực: cả cụm trượt từ dưới lên, vuốt xuống để đóng ("Để sau") */}
            <Stack.Screen name="(auth)" options={{ presentation: "modal" }} />
            {/* Mời đăng nhập: nền trong suốt để thấy màn phía sau, hiện dần; khung trượt tự vẽ trong màn */}
            <Stack.Screen
              name="moi-dang-nhap"
              options={{ presentation: "transparentModal", animation: "fade" }}
            />
            {/* Bộ lọc tìm kiếm: cũng là khung trượt trên nền trong suốt; Chọn danh mục trượt lên đè lên nó */}
            <Stack.Screen name="bo-loc" options={{ presentation: "transparentModal", animation: "fade" }} />
            <Stack.Screen name="chon-danh-muc" options={{ presentation: "modal" }} />
            <Stack.Screen name="tin-cua-toi" />
            <Stack.Screen name="sua-ho-so" />
            <Stack.Screen name="doi-mat-khau" />
            <Stack.Screen name="tin-nhan/[id]" />
            <Stack.Screen name="tro-ly-ai" />
            {/* Trang người bán, Đánh giá tôi đã viết: trượt từ phải như chi tiết tin */}
            <Stack.Screen name="nguoi-dung/[id]" />
            <Stack.Screen name="danh-gia-cua-toi" />
            {/* Viết đánh giá: trượt từ dưới lên, có nút ✕ */}
            <Stack.Screen name="viet-danh-gia" options={{ presentation: "modal" }} />
            <Stack.Screen name="goi-thanh-vien" />
            {/* Màn kết quả thanh toán: tắt vuốt lùi để không lỡ tay quay lại màn chọn gói khi đang xác nhận */}
            <Stack.Screen name="goi-thanh-vien/ket-qua" options={{ gestureEnabled: false }} />
          </Stack>
        </SocketProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
