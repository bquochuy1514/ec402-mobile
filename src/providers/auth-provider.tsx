import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

import { registerAuthFailureHandler } from "@/lib/api";
import { getProfile, login, logout, type User } from "@/lib/auth";
import { tokenStorage } from "@/lib/token-storage";

// Trạng thái đăng nhập dùng chung cả app, chuyển từ providers/auth-provider.tsx của web.
// Màn nào cần biết ai đang đăng nhập thì gọi useAuth() (src/hooks/use-auth.ts).
type AuthContextValue = {
  user: User | null; // null = khách (chưa đăng nhập)
  isLoading: boolean; // đang kiểm tra token cũ lúc mở app
  signIn: (email: string, password: string) => Promise<void>;
  // Đăng nhập Google: backend trả thẳng token qua địa chỉ quay về app, chỉ cần cất token rồi tải hồ sơ
  signInWithTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>; // tải lại người dùng sau khi sửa hồ sơ, đổi ảnh
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Mở app: còn token từ lần trước thì lấy lại người dùng, khỏi đăng nhập lại.
  // Token hết hạn thì interceptor trong api.ts tự làm mới; làm mới cũng hỏng thì coi như khách.
  useEffect(() => {
    let cancelled = false;
    tokenStorage
      .getAccessToken()
      .then(async (token) => {
        if (!token) return null;
        try {
          return await getProfile();
        } catch {
          await tokenStorage.clear();
          return null;
        }
      })
      .then((profile) => {
        if (cancelled) return;
        setUser(profile);
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Phiên đăng nhập hết hẳn giữa chừng (api.ts báo về): đưa app về trạng thái khách
  useEffect(() => {
    registerAuthFailureHandler(() => setUser(null));
  }, []);

  // Đăng nhập: lấy token, cất vào kho bảo mật, rồi lấy thông tin người dùng.
  // Lỗi (sai mật khẩu, chưa xác thực…) ném ra cho màn đăng nhập tự hiện.
  const signIn = useCallback(async (email: string, password: string) => {
    const tokens = await login(email, password);
    await tokenStorage.setTokens(tokens.access_token, tokens.refresh_token);
    setUser(await getProfile());
  }, []);

  const signInWithTokens = useCallback(async (accessToken: string, refreshToken: string) => {
    await tokenStorage.setTokens(accessToken, refreshToken);
    setUser(await getProfile());
  }, []);

  // Đăng xuất: báo backend (lỗi mạng cũng bỏ qua), xóa token trên máy, về trạng thái khách
  const signOut = useCallback(async () => {
    try {
      await logout();
    } catch {
      // Không chặn đăng xuất chỉ vì backend không trả lời
    }
    await tokenStorage.clear();
    setUser(null);
  }, []);

  // Sửa hồ sơ xong: lấy lại người dùng từ backend để mọi màn đang dùng useAuth() thấy thông tin mới
  const refreshUser = useCallback(async () => {
    setUser(await getProfile());
  }, []);

  // useMemo: chỉ tạo object mới khi user/isLoading đổi, tránh vẽ lại mọi màn đang dùng useAuth
  const value = useMemo(
    () => ({ user, isLoading, signIn, signInWithTokens, signOut, refreshUser }),
    [user, isLoading, signIn, signInWithTokens, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
