import { router } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { GoogleLogoIcon } from "phosphor-react-native/src/icons/GoogleLogo";
import { useState } from "react";
import { Alert, View } from "react-native";

import { AuthScreen } from "@/components/auth/auth-screen";
import { PasswordRules } from "@/components/auth/password-rules";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/constants/colors";
import { useAuth } from "@/hooks/use-auth";
import { parseApiError, type ApiErrorResponse } from "@/lib/api";
import { changePassword, setInitialPassword, type ChangePasswordField } from "@/lib/auth";
import { confirmPasswordError, newPasswordError } from "@/lib/validation";

// Màn Đổi mật khẩu (19) / Đặt mật khẩu lần đầu (19b), chọn theo user.hasPassword.
// 19b dành cho tài khoản Google chưa có mật khẩu (khi app có đăng nhập Google).
// Dùng chung tên ô của form đổi mật khẩu; với 19b, newPassword/confirmNewPassword gửi đi thành password/confirmPassword.
export default function ChangePasswordScreen() {
  const { user, refreshUser } = useAuth();
  const hasPassword = user?.hasPassword ?? true;

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [errors, setErrors] = useState<ApiErrorResponse<ChangePasswordField>>({});
  const [loading, setLoading] = useState(false);

  const clearError = (field: ChangePasswordField) =>
    setErrors((prev) => ({ ...prev, message: undefined, errors: { ...prev.errors, [field]: undefined } }));

  const submit = async () => {
    // Kiểm tra trên máy trước, cùng điều kiện với ChangePasswordDto / SetInitialPasswordDto
    const found = {
      currentPassword: hasPassword && !currentPassword ? "Mật khẩu hiện tại không được để trống" : undefined,
      newPassword: newPasswordError(newPassword),
      confirmNewPassword: confirmPasswordError(newPassword, confirmNewPassword),
    };
    if (found.currentPassword || found.newPassword || found.confirmNewPassword) {
      setErrors({ errors: found });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      if (hasPassword) {
        await changePassword({ currentPassword, newPassword, confirmNewPassword });
      } else {
        await setInitialPassword({ password: newPassword, confirmPassword: confirmNewPassword });
        await refreshUser(); // hasPassword thành true: hồ sơ người bán đủ điều kiện, dòng Tài khoản đổi tên
      }
      // Vẫn giữ đăng nhập (backend không thu hồi phiên), báo rồi quay về
      Alert.alert(hasPassword ? "Đã đổi mật khẩu" : "Đã đặt mật khẩu", undefined, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      const parsed = parseApiError<ChangePasswordField | "password" | "confirmPassword">(err);
      // 19b: lỗi theo ô của backend mang tên password/confirmPassword, đổi về tên ô trên màn
      const e = parsed.errors;
      // Sai mật khẩu hiện tại: backend chỉ trả message, hiện ngay dưới ô đó cho dễ thấy
      if (!e && parsed.message?.startsWith("Mật khẩu hiện tại")) {
        setErrors({ errors: { currentPassword: parsed.message } });
        return;
      }
      setErrors({
        message: parsed.message,
        errors: e && {
          currentPassword: e.currentPassword,
          newPassword: e.newPassword ?? e.password,
          confirmNewPassword: e.confirmNewPassword ?? e.confirmPassword,
        },
      });
    } finally {
      setLoading(false);
    }
  };

  // Quên mật khẩu hiện tại: mở luồng quên mật khẩu 3 bước, email điền sẵn.
  // Xong luồng đó (đang đăng nhập) thì tự đóng cả luồng lẫn màn này, về tab Tài khoản.
  const forgot = () => router.push({ pathname: "/quen-mat-khau", params: { email: user?.email ?? "" } });

  return (
    <AuthScreen>
      <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />

      <View className="gap-1.5">
        <AppText variant="heading-l">{hasPassword ? "Đổi mật khẩu" : "Đặt mật khẩu"}</AppText>
        <AppText className="text-secondary">
          {hasPassword
            ? "Đổi mật khẩu định kỳ để giữ tài khoản an toàn."
            : "Tạo mật khẩu cho tài khoản để đăng nhập bằng email và đăng tin bán."}
        </AppText>
      </View>

      {hasPassword ? (
        <View className="gap-2">
          <TextField
            label="Mật khẩu hiện tại"
            placeholder="Nhập mật khẩu"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text);
              clearError("currentPassword");
            }}
            error={errors.errors?.currentPassword}
            password
            autoComplete="current-password"
            textContentType="password"
          />
          <View className="flex-row">
            <TextButton label="Quên mật khẩu?" onPress={forgot} />
          </View>
        </View>
      ) : (
        // Ghi chú viết tay trên nền vàng (19b)
        <View className="flex-row items-center gap-2.5 rounded-[12px] border-thin border-strong bg-warning px-3 py-2.5">
          <GoogleLogoIcon size={22} weight="bold" color={colors.textPrimary} />
          <AppText variant="hand-m" className="flex-1">
            Bạn đang vào bằng Google, nên tài khoản chưa có mật khẩu.
          </AppText>
        </View>
      )}

      <TextField
        label={hasPassword ? "Mật khẩu mới" : "Mật khẩu"}
        placeholder={hasPassword ? "Nhập mật khẩu mới" : "Nhập mật khẩu"}
        value={newPassword}
        onChangeText={(text) => {
          setNewPassword(text);
          clearError("newPassword");
        }}
        error={errors.errors?.newPassword}
        password
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <PasswordRules password={newPassword} />
      <TextField
        label={hasPassword ? "Nhập lại mật khẩu mới" : "Nhập lại mật khẩu"}
        placeholder="Nhập lại mật khẩu"
        value={confirmNewPassword}
        onChangeText={(text) => {
          setConfirmNewPassword(text);
          clearError("confirmNewPassword");
        }}
        error={errors.errors?.confirmNewPassword}
        password
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
      />

      {/* Lỗi chung, ví dụ "Mật khẩu hiện tại không chính xác." */}
      {errors.message && !errors.errors && <AppText className="text-danger">{errors.message}</AppText>}

      <Button label={hasPassword ? "Lưu mật khẩu mới" : "Đặt mật khẩu"} onPress={submit} loading={loading} />
    </AuthScreen>
  );
}
