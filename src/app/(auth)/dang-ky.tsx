import { router } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { useState } from "react";
import { View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { PasswordRules } from "@/components/auth/password-rules";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { parseApiError, type ApiErrorResponse } from "@/lib/api";
import { register, type RegisterField } from "@/lib/auth";
import { validateRegister } from "@/lib/validation";

// Màn Đăng ký (màn 08). Tạo xong thì backend gửi mã OTP, app sang màn nhập mã.
export default function RegisterScreen() {
  // Gom 4 ô vào một object state: cập nhật ô nào thì chép lại object với ô đó đổi giá trị
  const [form, setForm] = useState<Record<RegisterField, string>>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<ApiErrorResponse<RegisterField>>({});
  const [loading, setLoading] = useState(false);

  // Gõ vào ô nào: lưu giá trị và xóa lỗi của ô đó
  const update = (field: RegisterField) => (text: string) => {
    setForm((prev) => ({ ...prev, [field]: text }));
    setErrors((prev) => ({ ...prev, errors: { ...prev.errors, [field]: undefined } }));
  };

  const submit = async () => {
    // Kiểm tra trên máy trước: ô nào thiếu/sai thì báo đỏ ngay dưới ô đó
    const fieldErrors = validateRegister(form);
    if (fieldErrors) {
      setErrors({ errors: fieldErrors });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      await register({ ...form, fullName: form.fullName.trim(), email: form.email.trim() });
      router.push({ pathname: "/xac-thuc-tai-khoan", params: { email: form.email.trim() } });
    } catch (err) {
      setErrors(parseApiError<RegisterField>(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen>
      {/* Màn đầu của cụm thì router.back() đóng luôn cả cụm */}
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />

      <View className="gap-1">
        <AppText variant="heading-l">Tạo tài khoản</AppText>
        <AppText className="text-secondary">Tạo tài khoản để đăng tin, nhắn người bán và lưu món ưng ý.</AppText>
      </View>

      <TextField
        label="Họ và tên"
        placeholder="Nguyễn Văn A"
        value={form.fullName}
        onChangeText={update("fullName")}
        error={errors.errors?.fullName}
        autoComplete="name"
        textContentType="name"
      />
      <TextField
        label="Email"
        placeholder="ten@gm.uit.edu.vn"
        value={form.email}
        onChangeText={update("email")}
        error={errors.errors?.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
      />
      <TextField
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        value={form.password}
        onChangeText={update("password")}
        error={errors.errors?.password}
        password
        autoComplete="new-password"
        textContentType="newPassword" // iPhone gợi ý mật khẩu mạnh
      />
      <PasswordRules password={form.password} />
      <TextField
        label="Nhập lại mật khẩu"
        placeholder="Nhập lại mật khẩu"
        value={form.confirmPassword}
        onChangeText={update("confirmPassword")}
        error={errors.errors?.confirmPassword}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />

      {/* Lỗi chung, ví dụ email đã được dùng */}
      {errors.message && <AppText className="text-danger">{errors.message}</AppText>}

      <Button label="Tạo tài khoản" onPress={submit} loading={loading} />
      <AppText variant="body-s" className="text-center text-muted">
        Fleazo sẽ gửi mã OTP tới email để xác thực tài khoản.
      </AppText>

      <View className="flex-1" />
      <View className="flex-row items-center justify-center gap-1.5">
        <AppText className="text-secondary">Đã có tài khoản?</AppText>
        {/* dismissTo: lùi về màn Đăng nhập nếu có trong cụm, không thì thay màn này bằng nó */}
        <TextButton label="Đăng nhập" onPress={() => router.dismissTo("/dang-nhap")} />
      </View>
    </AuthScreen>
  );
}
