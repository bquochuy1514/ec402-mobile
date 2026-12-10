import type { LoginField, ProfileField, ProfileForm, RegisterField } from "@/lib/auth";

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

// Form Đăng tin (câu lỗi chép từ CreateProductDto và createProduct của backend)
export type ListingDraft = {
  imageCount: number;
  title: string;
  categoryId?: number;
  condition?: string;
  price: string; // chữ số đã bỏ dấu chấm
  description: string;
  provinceCode?: number;
  wardCode?: number;
};

export function validateListing(draft: ListingDraft) {
  const errors: Partial<Record<"images" | "title" | "categoryId" | "condition" | "price" | "description" | "provinceCode" | "wardCode", string>> = {};
  if (draft.imageCount === 0) errors.images = "Vui lòng tải lên ít nhất 1 ảnh sản phẩm";
  if (!draft.title.trim()) errors.title = "Tiêu đề không được để trống";
  if (!draft.categoryId) errors.categoryId = "Danh mục không được để trống";
  if (!draft.condition) errors.condition = "Tình trạng sản phẩm không được để trống";
  if (!draft.price) errors.price = "Giá không được để trống";
  else if (Number(draft.price) < 1) errors.price = "Giá phải lớn hơn 0";
  if (!draft.description.trim()) errors.description = "Mô tả không được để trống";
  if (!draft.provinceCode) errors.provinceCode = "Tỉnh/thành phố không được để trống";
  if (!draft.wardCode) errors.wardCode = "Phường/xã không được để trống";
  return errors;
}

// Số điện thoại Việt Nam: đúng 10 số, bắt đầu bằng 0. Backend chưa kiểm tra định dạng nên app tự kiểm tra.
const PHONE_PATTERN = /^0\d{9}$/;

export function validateProfile(form: ProfileForm) {
  return onlyErrors<ProfileField>({
    fullName: form.fullName.trim() ? undefined : "Họ tên không được để trống",
    phone: !form.phone.trim()
      ? "Số điện thoại không được để trống"
      : PHONE_PATTERN.test(form.phone.trim())
        ? undefined
        : "Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0",
    wardCode: form.provinceCode && !form.wardCode ? "Phường/xã không được để trống" : undefined,
  });
}
