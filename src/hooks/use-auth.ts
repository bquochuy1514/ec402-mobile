import { useContext } from "react";

import { AuthContext } from "@/providers/auth-provider";

// Đọc trạng thái đăng nhập: const { user, signIn, signOut } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải dùng bên trong <AuthProvider>");
  }
  return context;
}
