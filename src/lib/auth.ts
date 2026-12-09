import { api } from "@/lib/api";

// Người dùng đang đăng nhập (GET /users/profile). Chỉ khai báo các trường app đang dùng.
export type User = {
  id: number;
  email: string;
  fullName: string;
  avatar: string | null;
  university: { id: number; name: string } | null;
  hasPassword: boolean;
};

// Tên các ô nhập, khớp tên trường trong DTO của backend, để đọc lỗi theo từng ô
export type LoginField = "email" | "password";
export type RegisterField = "fullName" | "email" | "password" | "confirmPassword";
export type OtpField = "email" | "codeOtp";

type MessageResponse = { message: string };

// POST /auth/login: trả về cặp token (người dùng lấy sau bằng getProfile)
export async function login(email: string, password: string) {
  const { data } = await api.post<{ access_token: string; refresh_token: string }>("/auth/login", {
    email,
    password,
  });
  return data;
}

// POST /auth/register: tạo tài khoản chưa kích hoạt, backend gửi mã OTP tới email
export async function register(payload: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  const { data } = await api.post<MessageResponse>("/auth/register", payload);
  return data;
}

// POST /auth/verify-otp: nhập đúng mã thì tài khoản được kích hoạt (chưa đăng nhập)
export async function verifyOtp(email: string, codeOtp: string) {
  const { data } = await api.post<MessageResponse>("/auth/verify-otp", { email, codeOtp });
  return data;
}

// POST /auth/resend-otp: gửi mã mới, mã cũ hết hiệu lực. Mã sống 5 phút.
export async function resendOtp(email: string) {
  const { data } = await api.post<MessageResponse>("/auth/resend-otp", { email });
  return data;
}

// POST /auth/logout: backend xóa refresh token đã lưu
export async function logout() {
  await api.post("/auth/logout");
}

// GET /users/profile: người dùng ứng với access token đang gắn
export async function getProfile() {
  const { data } = await api.get<User>("/users/profile");
  return data;
}

// Thời gian sống của mã OTP (backend: 5 phút)
export const OTP_TTL_SECONDS = 5 * 60;
