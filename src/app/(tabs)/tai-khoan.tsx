import { router } from "expo-router";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

// Tab Tài khoản, bản tạm để thử đăng nhập/đăng xuất và mở Gói thành viên. Màn 17 đầy đủ làm sau.
export default function AccountScreen() {
  const { user, isLoading, signOut } = useAuth();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="gap-4 px-4 pt-4">
        <AppText variant="heading-l">Tài khoản</AppText>

        {isLoading ? (
          <AppText className="text-secondary">Đang tải…</AppText>
        ) : user ? (
          <>
            <View className="gap-1 rounded-lg border-bold border-strong bg-surface p-4">
              <AppText variant="title-s">{user.fullName}</AppText>
              <AppText variant="body-s" className="text-secondary">
                {user.email}
              </AppText>
            </View>
            <Button
              label="Gói thành viên"
              variant="secondary"
              onPress={() => router.push({ pathname: "/goi-thanh-vien", params: { from: "tai-khoan" } })}
            />
            {/* Đăng xuất không hỏi xác nhận (quy ước Hộp xác nhận trong AGENTS.md) */}
            <Button label="Đăng xuất" variant="secondary" onPress={signOut} />
          </>
        ) : (
          <>
            <AppText className="text-secondary">
              Xem tin thì thoải mái. Còn nhắn tin, lưu tin hay đăng tin thì cần tài khoản Fleazo nha.
            </AppText>
            <Button label="Đăng nhập" onPress={() => router.push("/dang-nhap")} />
            <Button label="Tạo tài khoản mới" variant="secondary" onPress={() => router.push("/dang-ky")} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
