import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Nơi cất access token và refresh token.
// iPhone/Android: expo-secure-store (Keychain / Keystore, được mã hóa).
// Web (chỉ để xem thử trên laptop): expo-secure-store không chạy trên web nên dùng localStorage.
// Mọi hàm đều async vì SecureStore đọc ghi bất đồng bộ (khác localStorage bên web).

const ACCESS_KEY = "access_token";
const REFRESH_KEY = "refresh_token";

const isWeb = Platform.OS === "web";

async function getItem(key: string): Promise<string | null> {
  if (isWeb) return localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string): Promise<void> {
  if (isWeb) {
    localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteItem(key: string): Promise<void> {
  if (isWeb) {
    localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  getAccessToken: () => getItem(ACCESS_KEY),
  getRefreshToken: () => getItem(REFRESH_KEY),

  // Lưu cả cặp token (sau khi đăng nhập hoặc làm mới token)
  async setTokens(accessToken: string, refreshToken: string) {
    await Promise.all([setItem(ACCESS_KEY, accessToken), setItem(REFRESH_KEY, refreshToken)]);
  },

  // Xóa khi đăng xuất hoặc phiên đăng nhập hết hạn
  async clear() {
    await Promise.all([deleteItem(ACCESS_KEY), deleteItem(REFRESH_KEY)]);
  },
};
