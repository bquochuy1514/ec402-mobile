import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { EnvelopeIcon } from "phosphor-react-native/src/icons/Envelope";
import { useEffect, useState } from "react";
import { View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { OtpInput } from "@/components/auth/otp-input";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import { parseApiError } from "@/lib/api";
import { OTP_TTL_SECONDS, resendOtp, verifyOtp } from "@/lib/auth";

const RESEND_COOLDOWN_SECONDS = 60; // chống bấm "Gửi lại" liên tục

// Màn Xác thực OTP (màn 09): nhập mã 6 số gửi tới email sau khi đăng ký.
// Đúng mã thì tài khoản được kích hoạt, quay về màn Đăng nhập với email điền sẵn.
export default function VerifyAccountScreen() {
  const { email = "" } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Đếm ngược: lưu mốc hết hạn, mỗi giây cập nhật "bây giờ" để vẽ lại số giây còn lại
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + OTP_TTL_SECONDS * 1000);
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer); // rời màn thì dừng đồng hồ
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const goToLogin = () =>
    router.dismissTo({ pathname: "/dang-nhap", params: { email, verified: "1" } });

  const submit = async () => {
    // Kiểm tra trên máy trước
    if (code.length < 6) {
      setError("Nhập đủ 6 số nhé.");
      return;
    }
    if (secondsLeft === 0) {
      setError("Mã đã hết hạn, bấm Gửi lại để nhận mã mới.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await verifyOtp(email, code);
      goToLogin();
    } catch (err) {
      const parsed = parseApiError(err);
      // Tài khoản đã kích hoạt từ trước (ví dụ xác thực trên web): coi như xong
      if (parsed.errorCode === "ACCOUNT_ALREADY_ACTIVE") {
        goToLogin();
        return;
      }
      setError(parsed.message ?? parsed.errors?.codeOtp ?? "Mã không đúng, thử lại nhé.");
      setLoading(false);
    }
  };

  const resend = async () => {
    setError(null);
    setInfo(null);
    try {
      const { message } = await resendOtp(email);
      setInfo(message);
      setCode("");
      setExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000);
      setResendAt(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
    } catch (err) {
      setError(parseApiError(err).message ?? "Không gửi lại được mã.");
    }
  };

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />

      {/* Phong bì dán nghiêng: sticker trang trí */}
      <View className="items-center pt-3">
        <View
          className="h-24 w-24 items-center justify-center rounded-[24px] border-bold border-strong bg-warning"
          style={[{ transform: [{ rotate: "-6deg" }] }, hardShadow]}
        >
          <EnvelopeIcon size={48} weight="bold" color={colors.textPrimary} />
        </View>
      </View>

      <View className="items-center gap-1.5">
        <AppText variant="heading-l">Kiểm tra hộp thư nhé</AppText>
        <AppText className="text-secondary">Mã 6 số vừa được gửi tới</AppText>
        <AppText variant="label-m">{email}</AppText>
      </View>

      <OtpInput
        value={code}
        onChange={(text) => {
          setCode(text);
          setError(null);
        }}
      />

      <View className="flex-row items-center justify-center gap-1.5">
        <ClockIcon size={16} weight="bold" color={colors.textSecondary} />
        {secondsLeft > 0 ? (
          <>
            <AppText variant="body-s" className="text-secondary">
              Mã hết hạn sau
            </AppText>
            <AppText variant="label-m">{formatCountdown(secondsLeft)}</AppText>
          </>
        ) : (
          <AppText variant="body-s" className="text-danger">
            Mã đã hết hạn, bấm Gửi lại để nhận mã mới.
          </AppText>
        )}
      </View>

      {error && <AppText className="text-center text-danger">{error}</AppText>}
      {info && <AppText className="text-center text-secondary">{info}</AppText>}

      <Button label="Xác nhận" onPress={submit} loading={loading} />

      <View className="flex-row items-center justify-center gap-1.5">
        <AppText className="text-secondary">Chưa nhận được mã?</AppText>
        <TextButton label={resendIn > 0 ? `Gửi lại (${resendIn}s)` : "Gửi lại"} onPress={resend} disabled={resendIn > 0} />
      </View>
      <AppText variant="hand-m" className="text-center text-muted">
        Xem thử cả mục Thư rác (Spam) nhé.
      </AppText>
    </AuthScreen>
  );
}

// 272 giây → "04:32"
function formatCountdown(seconds: number): string {
  const m = String(Math.floor(seconds / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}
