import type { LoginField, RegisterField } from "@/lib/auth";

// Kiểm tra form ngay trên máy trước khi gửi: báo lỗi tức thì, khỏi chờ mạng.
// Câu báo lỗi chép đúng từ DTO của backend để hai bên nói giống nhau. Backend vẫn kiểm tra lại.

type FieldErrors<T extends string> = Partial<Record<T, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailError(email: string) {
  if (!email.trim()) return "Email không được để trống";
  if (!EMAIL_PATTERN.test(email.trim())) return "Email phải có định dạng hợp lệ";
}

// Cùng điều kiện với RegisterDto: ≥ 6 ký tự, có chữ thường, chữ hoa và số
export function newPasswordError(password: string) {
  if (!password) return "Mật khẩu không được để trống";
  if (password.length < 6) return "Mật khẩu phải có ít nhất 6 ký tự";
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Mật khẩu phải chứa ít nhất 1 chữ thường, 1 chữ hoa và 1 số";
  }
}

export function confirmPasswordError(password: string, confirmPassword: string) {
  if (!confirmPassword) return "Xác nhận không được để trống";
  if (confirmPassword !== password) return "Mật khẩu xác nhận không khớp";
}

// Bỏ các ô không có lỗi; trả về undefined nếu cả form hợp lệ
function onlyErrors<T extends string>(errors: FieldErrors<T>): FieldErrors<T> | undefined {
  const entries = Object.entries(errors).filter(([, message]) => message);
  return entries.length > 0 ? (Object.fromEntries(entries) as FieldErrors<T>) : undefined;
}

export function validateLogin(email: string, password: string) {
  return onlyErrors<LoginField>({
    email: emailError(email),
    password: password ? undefined : "Mật khẩu không được để trống",
  });
}

export function validateRegister(form: Record<RegisterField, string>) {
  return onlyErrors<RegisterField>({
    fullName: form.fullName.trim() ? undefined : "Họ tên không được để trống",
    email: emailError(form.email),
    password: newPasswordError(form.password),
    confirmPassword: confirmPasswordError(form.password, form.confirmPassword),
  });
}
