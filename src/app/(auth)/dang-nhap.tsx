import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { GoogleLogoIcon } from "phosphor-react-native/src/icons/GoogleLogo";
import { useState } from "react";
import { Alert, Pressable, View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { hardShadow } from "@/constants/shadow";
import { useAuth } from "@/hooks/use-auth";
import { useCloseAuth } from "@/hooks/use-close-auth";
import { parseApiError, type ApiErrorResponse } from "@/lib/api";
import { googleLoginUrl, resendOtp, type LoginField } from "@/lib/auth";
import { validateLogin } from "@/lib/validation";

// Màn Đăng nhập (màn 07). Mở từ tab Tài khoản hoặc từ màn Mời đăng nhập.
// Tham số: email (điền sẵn), verified=1 (vừa xác thực tài khoản xong ở màn OTP),
// reset=1 (vừa đặt lại mật khẩu xong).
export default function LoginScreen() {
  const params = useLocalSearchParams<{ email?: string; verified?: string; reset?: string }>();
  const { signIn, signInWithTokens } = useAuth();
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

  // Đăng nhập Google: mở trang Google trong trình duyệt "đăng nhập" của iOS (như luồng PayOS).
  // Backend xong việc thì chuyển về returnUrl của app kèm token; trình duyệt tự đóng và trả URL đó về.
  const [googleLoading, setGoogleLoading] = useState(false);
  const signInWithGoogle = async () => {
    setGoogleLoading(true);
    try {
      // Trong Expo Go có dạng exp://192.168.x.x:8081/--/dang-nhap
      const returnUrl = Linking.createURL("dang-nhap");
      const result = await WebBrowser.openAuthSessionAsync(googleLoginUrl(returnUrl), returnUrl);
      // Người dùng bấm Hủy / đóng trình duyệt: thôi, không báo gì
      if (result.type !== "success") return;

      const query = Linking.parse(result.url).queryParams ?? {};
      if (typeof query.access_token === "string" && typeof query.refresh_token === "string") {
        await signInWithTokens(query.access_token, query.refresh_token);
        close(); // như đăng nhập thường: đóng cả cụm, quay về màn đang xem
        return;
      }
      // Từ chối ở Google, tài khoản bị khóa…: backend gửi kèm ?error=<câu tiếng Việt>
      Alert.alert(
        "Chưa đăng nhập được",
        typeof query.error === "string" ? query.error : "Đăng nhập Google thất bại, vui lòng thử lại.",
      );
    } catch (err) {
      Alert.alert("Chưa đăng nhập được", parseApiError(err).message);
    } finally {
      setGoogleLoading(false);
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

      {/* Đường kẻ "hoặc" rồi nút Google (viền mực, nền giấy) */}
      <View className="flex-row items-center gap-3 py-1">
        <View className="h-0.5 flex-1 bg-inverse" />
        <AppText variant="body-s" className="text-secondary">
          hoặc
        </AppText>
        <View className="h-0.5 flex-1 bg-inverse" />
      </View>
      <Pressable
        onPress={signInWithGoogle}
        disabled={googleLoading || loading}
        accessibilityRole="button"
        accessibilityLabel="Tiếp tục với Google"
      >
        {({ pressed }) => (
          <View
            className={`h-12 flex-row items-center justify-center gap-2.5 rounded-md border-bold border-strong ${
              pressed ? "bg-sunken" : "bg-surface"
            }`}
            style={[shrinkStyle(pressed), (googleLoading || loading) && { opacity: 0.5 }]}
          >
            <GoogleLogoIcon size={20} weight="bold" color={colors.textPrimary} />
            <AppText variant="label-m">{googleLoading ? "Đang mở Google…" : "Tiếp tục với Google"}</AppText>
          </View>
        )}
      </Pressable>

      {/* Đẩy dòng "Đăng ký" xuống đáy màn */}
      <View className="flex-1" />
      <View className="flex-row items-center justify-center gap-1.5">
        <AppText className="text-secondary">Chưa có tài khoản?</AppText>
        <TextButton label="Đăng ký" onPress={() => router.push("/dang-ky")} />
      </View>
    </AuthScreen>
  );
}
