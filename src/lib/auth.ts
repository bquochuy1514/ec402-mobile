import { api } from "@/lib/api";
import type { LocalImage } from "@/lib/products";

// Người dùng đang đăng nhập (GET /users/profile). Chỉ khai báo các trường app đang dùng.
export type User = {
  id: number;
  email: string;
  fullName: string;
  avatar: string | null;
  university: { id: number; name: string } | null;
  hasPassword: boolean;
  // Hồ sơ người bán: thiếu số điện thoại, khu vực hay mật khẩu thì chưa đăng tin được
  phone: string | null;
  provinceCode: number | null;
  provinceName: string | null;
  wardCode: number | null;
  wardName: string | null;
  addressDetail: string | null; // địa chỉ chi tiết, không hiện công khai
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

// Các ô của form Sửa hồ sơ, khớp UpdateProfileDto của backend
export type ProfileField = "fullName" | "phone" | "universityId" | "provinceCode" | "wardCode" | "addressDetail";

export type ProfileForm = {
  fullName: string;
  phone: string;
  universityId?: number;
  provinceCode?: number;
  provinceName?: string;
  wardCode?: number;
  wardName?: string;
  addressDetail: string;
};

// PUT /users/me: sửa hồ sơ. Mã và tên tỉnh/phường phải đi cùng nhau (backend kiểm tra).
export async function updateProfile(form: ProfileForm) {
  await api.put("/users/me", {
    fullName: form.fullName.trim(),
    phone: form.phone.trim(),
    addressDetail: form.addressDetail.trim(),
    ...(form.universityId && { universityId: form.universityId }),
    ...(form.provinceCode && { provinceCode: form.provinceCode, provinceName: form.provinceName }),
    ...(form.wardCode && { wardCode: form.wardCode, wardName: form.wardName }),
  });
}

// PUT /users/me/avatar (multipart, ô "avatar"): tải ảnh đại diện mới lên Cloudinary, trả về địa chỉ ảnh
export async function updateAvatar(image: LocalImage) {
  const body = new FormData();
  const type = image.mimeType ?? "image/jpeg";
  const name = image.fileName ?? `avatar.${type.split("/")[1] ?? "jpg"}`;
  // Giống appendImages ở products.ts: React Native nhận file dạng { uri, name, type }
  body.append("avatar", { uri: image.uri, name, type } as unknown as Blob);
  const { data } = await api.put<{ avatar: string }>("/users/me/avatar", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data.avatar;
}

export type University = { id: number; name: string };

// GET /universities: khoảng 300 trường, đã sắp theo tên. Nhớ tạm sau lần tải đầu như getProvinces.
let universitiesCache: Promise<University[]> | null = null;

export function getUniversities() {
  universitiesCache ??= api
    .get<University[]>("/universities")
    .then((res) => res.data)
    .catch((err) => {
      universitiesCache = null;
      throw err;
    });
  return universitiesCache;
}

// Tên ô của form đổi/đặt mật khẩu, khớp ChangePasswordDto / SetInitialPasswordDto
export type ChangePasswordField = "currentPassword" | "newPassword" | "confirmNewPassword";
export type SetPasswordField = "password" | "confirmPassword";

// PUT /users/me/change-password: đổi mật khẩu, cần mật khẩu hiện tại. Không thu hồi phiên đăng nhập.
export async function changePassword(payload: { currentPassword: string; newPassword: string; confirmNewPassword: string }) {
  const { data } = await api.put<MessageResponse>("/users/me/change-password", payload);
  return data;
}

// POST /auth/set-initial-password: tài khoản Google chưa có mật khẩu thì đặt lần đầu, không cần mật khẩu cũ
export async function setInitialPassword(payload: { password: string; confirmPassword: string }) {
  const { data } = await api.post<MessageResponse>("/auth/set-initial-password", payload);
  return data;
}

// Thời gian sống của mã OTP (backend: 5 phút)
export const OTP_TTL_SECONDS = 5 * 60;

// Quên mật khẩu, 3 bước. Backend tự nhớ email nào đã nhập đúng mã, bước 3 không cần token.
// POST /auth/forgot-password: gửi mã 6 số tới email (gọi lại để gửi mã mới)
export async function forgotPassword(email: string) {
  const { data } = await api.post<MessageResponse>("/auth/forgot-password", { email });
  return data;
}

// POST /auth/verify-forgot-otp: kiểm tra mã, đúng thì được phép đặt mật khẩu mới
export async function verifyForgotOtp(email: string, codeOtp: string) {
  const { data } = await api.post<MessageResponse>("/auth/verify-forgot-otp", { email, codeOtp });
  return data;
}

export type ResetPasswordField = "password" | "confirmPassword";

// POST /auth/reset-password: đặt mật khẩu mới (chỉ chạy sau khi verifyForgotOtp thành công)
export async function resetPassword(payload: { email: string; password: string; confirmPassword: string }) {
  const { data } = await api.post<MessageResponse>("/auth/reset-password", payload);
  return data;
}

// Đăng nhập Google: không gọi bằng axios mà mở trang này trong trình duyệt (WebBrowser).
// returnUrl = địa chỉ của app; backend gửi nó qua Google (tham số "state" của OAuth) rồi
// cuối cùng chuyển về đó kèm ?access_token=…&refresh_token=… (hoặc ?error=… nếu lỗi).
export function googleLoginUrl(returnUrl: string) {
  return `${process.env.EXPO_PUBLIC_API_URL}/auth/google/login?returnUrl=${encodeURIComponent(returnUrl)}`;
}
