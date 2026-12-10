import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { useState } from "react";
import { View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { PasswordRules } from "@/components/auth/password-rules";
import { StepBar } from "@/components/auth/step-bar";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextField } from "@/components/ui/text-field";
import { parseApiError, type ApiErrorResponse } from "@/lib/api";
import { resetPassword, type ResetPasswordField } from "@/lib/auth";
import { confirmPasswordError, newPasswordError } from "@/lib/validation";

// Quên mật khẩu, bước 3/3 (màn 10c): đặt mật khẩu mới, xong quay về màn Đăng nhập.
export default function NewPasswordScreen() {
  const { email = "" } = useLocalSearchParams<{ email: string }>();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<ApiErrorResponse<ResetPasswordField>>({});
  const [loading, setLoading] = useState(false);

  const clearError = (field: ResetPasswordField) =>
    setErrors((prev) => ({ ...prev, errors: { ...prev.errors, [field]: undefined } }));

  const submit = async () => {
    // Kiểm tra trên máy trước, cùng điều kiện với ResetPasswordDto
    const passwordError = newPasswordError(password);
    const confirmError = confirmPasswordError(password, confirmPassword);
    if (passwordError || confirmError) {
      setErrors({ errors: { password: passwordError, confirmPassword: confirmError } });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      await resetPassword({ email, password, confirmPassword });
      // Về màn Đăng nhập (lùi qua 3 màn quên mật khẩu), email điền sẵn, kèm lời báo
      router.dismissTo({ pathname: "/dang-nhap", params: { email, reset: "1" } });
    } catch (err) {
      setErrors(parseApiError<ResetPasswordField>(err));
      setLoading(false);
    }
  };

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
      <StepBar step={3} total={3} label="Đặt mật khẩu mới" />

      <View className="gap-1">
        <AppText variant="heading-l">Đặt mật khẩu mới</AppText>
        <AppText className="text-secondary">Chọn mật khẩu mới cho {email}.</AppText>
      </View>

      <TextField
        label="Mật khẩu mới"
        placeholder="Nhập mật khẩu mới"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          clearError("password");
        }}
        error={errors.errors?.password}
        password
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <PasswordRules password={password} />
      <TextField
        label="Nhập lại mật khẩu mới"
        placeholder="Nhập lại mật khẩu"
        value={confirmPassword}
        onChangeText={(text) => {
          setConfirmPassword(text);
          clearError("confirmPassword");
        }}
        error={errors.errors?.confirmPassword}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />

      {/* Lỗi chung, ví dụ "Vui lòng xác thực mã OTP trước khi đổi mật khẩu." */}
      {errors.message && <AppText className="text-danger">{errors.message}</AppText>}

      <Button label="Đặt lại mật khẩu" onPress={submit} loading={loading} />
    </AuthScreen>
  );
}
