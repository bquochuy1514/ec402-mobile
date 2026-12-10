import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";

import { AuthScreen } from "@/components/auth/auth-screen";
import { OtpStep } from "@/components/auth/otp-step";
import { IconButton } from "@/components/ui/icon-button";
import { parseApiError } from "@/lib/api";
import { resendOtp, verifyOtp } from "@/lib/auth";

// Màn Xác thực OTP (màn 09): nhập mã 6 số gửi tới email sau khi đăng ký.
// Đúng mã thì tài khoản được kích hoạt, quay về màn Đăng nhập với email điền sẵn.
export default function VerifyAccountScreen() {
  const { email = "" } = useLocalSearchParams<{ email: string }>();

  const goToLogin = () => router.dismissTo({ pathname: "/dang-nhap", params: { email, verified: "1" } });

  const verify = async (code: string) => {
    try {
      await verifyOtp(email, code);
    } catch (err) {
      // Tài khoản đã kích hoạt từ trước (ví dụ xác thực trên web): coi như xong.
      // Lỗi khác thì ném tiếp cho OtpStep hiện ra.
      if (parseApiError(err).errorCode !== "ACCOUNT_ALREADY_ACTIVE") throw err;
    }
    goToLogin();
  };

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
      <OtpStep
        email={email}
        subtitle="Mã 6 số vừa được gửi tới"
        onVerify={verify}
        onResend={() => resendOtp(email)}
      />
    </AuthScreen>
  );
}
