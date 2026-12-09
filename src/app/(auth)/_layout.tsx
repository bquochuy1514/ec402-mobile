import { Stack } from "expo-router";

// Cụm màn đăng nhập có Stack riêng: bên trong cụm, màn mới trượt từ phải sang như thường;
// cả cụm thì được Stack gốc mở dạng modal (xem src/app/_layout.tsx).
// (auth) là route group như bên Next.js: không thêm vào đường dẫn, /dang-nhap vẫn là /dang-nhap.
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
