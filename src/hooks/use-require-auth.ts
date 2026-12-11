import { router } from "expo-router";

import { useAuth } from "@/hooks/use-auth";

// Lý do cần đăng nhập, quyết định icon và tiêu đề ở màn Mời đăng nhập (màn 28)
export type AuthReason = "chat" | "save" | "post" | "review";

// Bọc một thao tác cần tài khoản: đã đăng nhập thì làm luôn, là khách thì mở màn Mời đăng nhập.
// Cách dùng: const requireAuth = useRequireAuth();
//            <Button onPress={() => requireAuth("save", toggleSave)} />
export function useRequireAuth() {
  const { user } = useAuth();
  return (reason: AuthReason, action: () => void) => {
    if (user) action();
    else router.push({ pathname: "/moi-dang-nhap", params: { reason } });
  };
}
