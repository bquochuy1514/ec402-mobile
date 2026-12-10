import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { hardShadow } from "@/constants/shadow";
import { useAuth } from "@/hooks/use-auth";
import { useCloseAuth } from "@/hooks/use-close-auth";
import { parseApiError, type ApiErrorResponse } from "@/lib/api";
import { resendOtp, type LoginField } from "@/lib/auth";
import { validateLogin } from "@/lib/validation";

// Màn Đăng nhập (màn 07). Mở từ tab Tài khoản hoặc từ màn Mời đăng nhập.
// Tham số: email (điền sẵn), verified=1 (vừa xác thực tài khoản xong ở màn OTP),
// reset=1 (vừa đặt lại mật khẩu xong).
export default function LoginScreen() {
  const params = useLocalSearchParams<{ email?: string; verified?: string; reset?: string }>();
  const { signIn } = useAuth();
  const close = useCloseAuth();

  const [email, setEmail] = useState(params.email ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<ApiErrorResponse<LoginField>>({});
  const [loading, setLoading] = useState(false);
  // Đăng nhập bằng tài khoản chưa nhập mã OTP: hiện nút đi xác thực
  const [unverified, setUnverified] = useState(false);

  // Gõ lại vào ô nào thì xóa lỗi của ô đó
  const clearError = (field: LoginField) =>
    setErrors((prev) => ({ ...prev, errors: { ...prev.errors, [field]: undefined } }));

  const submit = async () => {
    setUnverified(false);
    // Kiểm tra trên máy trước: thiếu ô nào thì báo ngay, không gửi
    const fieldErrors = validateLogin(email, password);
    if (fieldErrors) {
      setErrors({ errors: fieldErrors });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      await signIn(email.trim(), password);
      close(); // đăng nhập xong: đóng cả cụm, quay về màn đang xem
    } catch (err) {
      const parsed = parseApiError<LoginField>(err);
      setErrors(parsed);
      setUnverified(parsed.errorCode === "ACCOUNT_NOT_VERIFIED");
      setLoading(false);
    }
  };

  // Gửi mã mới (mã cũ có thể đã hết hạn) rồi sang màn nhập mã
  const goVerify = async () => {
    setLoading(true);
    try {
      await resendOtp(email.trim());
      router.push({ pathname: "/xac-thuc-tai-khoan", params: { email: email.trim() } });
    } catch (err) {
      setErrors(parseApiError<LoginField>(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreen>
      {/* "Để sau": đóng, tiếp tục xem như khách */}
      <View className="items-end py-2.5 pr-2">
        <TextButton label="Để sau" tone="secondary" onPress={close} />
      </View>

      {/* Logo dán nghiêng: sticker trang trí, không bấm được */}
      <View className="items-center gap-1.5 py-2">
        <View
          className="rounded-lg border-bold border-strong bg-primary px-[22px] py-2.5"
          style={[{ transform: [{ rotate: "-3deg" }] }, hardShadow]}
        >
          <AppText variant="display-xl" className="text-on-primary">
            fleazo
          </AppText>
        </View>
        <AppText variant="hand-m" className="mt-2 text-secondary">
          Đồ cũ, chuyện mới — chợ của sinh viên
        </AppText>
      </View>

      <View className="gap-1">
        <AppText variant="heading-l">Đăng nhập</AppText>
        <AppText className="text-secondary">Chào bạn quay lại chợ!</AppText>
      </View>

      {(params.verified === "1" || params.reset === "1") && (
        <View className="rounded-md border-thin border-strong bg-sunken px-3 py-2.5">
          <AppText variant="body-s">
            {params.reset === "1"
              ? "Đổi mật khẩu xong! Đăng nhập bằng mật khẩu mới nhé."
              : "Xác thực xong! Đăng nhập để bắt đầu nhé."}
          </AppText>
        </View>
      )}

      <TextField
        label="Email"
        placeholder="ten@gm.uit.edu.vn"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          clearError("email");
        }}
        error={errors.errors?.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="username" // iPhone gợi ý tài khoản đã lưu trong Mật khẩu (Keychain)
      />
      <TextField
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          clearError("password");
        }}
        error={errors.errors?.password}
        password
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      <View className="items-end">
        <TextButton
          label="Quên mật khẩu?"
          onPress={() => router.push({ pathname: "/quen-mat-khau", params: { email: email.trim() } })}
        />
      </View>

      {errors.message && <AppText className="text-danger">{errors.message}</AppText>}
      {unverified && (
        <Button label="Xác thực tài khoản" variant="secondary" onPress={goVerify} disabled={loading} />
      )}

      <Button label="Đăng nhập" onPress={submit} loading={loading} />
      {/* Nút Google: chờ làm phần backend cho Google, tạm ẩn */}

      {/* Đẩy dòng "Đăng ký" xuống đáy màn */}
      <View className="flex-1" />
      <View className="flex-row items-center justify-center gap-1.5">
        <AppText className="text-secondary">Chưa có tài khoản?</AppText>
        <TextButton label="Đăng ký" onPress={() => router.push("/dang-ky")} />
      </View>
    </AuthScreen>
  );
}
