import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { useState } from "react";
import { View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { StepBar } from "@/components/auth/step-bar";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { parseApiError } from "@/lib/api";
import { forgotPassword, resendOtp } from "@/lib/auth";
import { emailError } from "@/lib/validation";

// Quên mật khẩu, bước 1/3 (màn 10a): nhập email, backend gửi mã 6 số.
// Tham số email: điền sẵn email đang gõ dở ở màn Đăng nhập.
export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? "");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);
  // Email đăng ký rồi nhưng chưa nhập mã kích hoạt: hiện nút đi xác thực
  const [unverified, setUnverified] = useState(false);

  const submit = async () => {
    setUnverified(false);
    const localError = emailError(email);
    if (localError) {
      setError(localError);
      return;
    }

    setLoading(true);
    setError(undefined);
    try {
      await forgotPassword(email.trim());
      router.push({ pathname: "/quen-mat-khau/nhap-ma", params: { email: email.trim() } });
    } catch (err) {
      const parsed = parseApiError<"email">(err);
      // "Email không tồn tại trong hệ thống." cũng hiện ngay dưới ô email
      setError(parsed.errors?.email ?? parsed.message);
      setUnverified(parsed.errorCode === "ACCOUNT_NOT_VERIFIED");
    } finally {
      setLoading(false);
    }
  };

  const goVerify = async () => {
    setLoading(true);
    try {
      await resendOtp(email.trim());
      router.push({ pathname: "/xac-thuc-tai-khoan", params: { email: email.trim() } });
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
      <StepBar step={1} total={3} label="Nhập email" />

      <View className="gap-1">
        <AppText variant="heading-l">Quên mật khẩu?</AppText>
        <AppText className="text-secondary">
          Không sao, ai cũng có lúc quên. Nhập email đã đăng ký, Fleazo sẽ gửi mã 6 số để bạn đặt lại mật khẩu.
        </AppText>
      </View>

      <TextField
        label="Email"
        placeholder="ten@gm.uit.edu.vn"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setError(undefined);
        }}
        error={error}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username"
        onSubmitEditing={submit}
      />

      {unverified && (
        <Button label="Xác thực tài khoản" variant="secondary" onPress={goVerify} disabled={loading} />
      )}
      <Button label="Gửi mã" onPress={submit} loading={loading} />

      <View className="flex-1" />
      <View className="flex-row items-center justify-center gap-1.5">
        <AppText className="text-secondary">Nhớ ra rồi?</AppText>
        <TextButton label="Đăng nhập" onPress={() => router.dismissTo("/dang-nhap")} />
      </View>
    </AuthScreen>
  );
}
