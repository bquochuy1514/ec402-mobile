import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";

import { AuthScreen } from "@/components/auth/auth-screen";
import { OtpStep } from "@/components/auth/otp-step";
import { StepBar } from "@/components/auth/step-bar";
import { IconButton } from "@/components/ui/icon-button";
import { forgotPassword, verifyForgotOtp } from "@/lib/auth";

// Quên mật khẩu, bước 2/3 (màn 10b): nhập mã 6 số. Dùng chung phần thân OtpStep với màn 09.
export default function ForgotPasswordOtpScreen() {
  const { email = "" } = useLocalSearchParams<{ email: string }>();

  const verify = async (code: string) => {
    await verifyForgotOtp(email, code); // sai mã thì ném lỗi, OtpStep tự hiện
    router.push({ pathname: "/quen-mat-khau/mat-khau-moi", params: { email } });
  };

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
      <StepBar step={2} total={3} label="Nhập mã" />
      <OtpStep
        email={email}
        subtitle="Mã đặt lại mật khẩu đã gửi tới"
        onVerify={verify}
        // Backend không có API "gửi lại" riêng cho quên mật khẩu: gọi lại bước 1 là ra mã mới
        onResend={() => forgotPassword(email)}
      />
    </AuthScreen>
  );
}
