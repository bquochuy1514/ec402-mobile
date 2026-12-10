import { EyeIcon } from "phosphor-react-native/src/icons/Eye";
import { EyeSlashIcon } from "phosphor-react-native/src/icons/EyeSlash";
import { useState } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

type TextFieldProps = Omit<TextInputProps, "style"> & {
  label: string;
  error?: string; // có lỗi: viền đỏ, dòng dưới hiện lỗi
  helper?: string; // gợi ý dưới ô khi không có lỗi
  password?: boolean; // ô mật khẩu: ẩn chữ, có nút 👁 để xem
  suffix?: string; // chữ cố định cuối ô, ví dụ "đ" ở ô giá
};

// Ô nhập có nhãn (component "Input" trong Figma): 3 trạng thái thường / đang gõ / lỗi.
// Nhận thêm mọi prop của TextInput (value, onChangeText, keyboardType…), giống <input> bên web.
// multiline: ô nhiều dòng (component "Textarea" trong Figma), cao tối thiểu 120, chữ bắt đầu từ trên.
export function TextField({
  label,
  error,
  helper,
  password,
  suffix,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const multiline = inputProps.multiline === true;
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Viền: lỗi = đỏ, đang gõ = mực đậm 2px, thường = nâu nhạt 1,5px
  const border = error ? "border-bold border-danger" : focused ? "border-bold border-strong" : "border-thin border-default";

  return (
    <View className="gap-1">
      <AppText variant="label-s">{label}</AppText>
      <View
        className={`flex-row rounded-md bg-surface px-4 ${multiline ? "min-h-[120px] py-3" : "h-[50px] items-center"} ${border}`}
      >
        <TextInput
          {...inputProps}
          secureTextEntry={password && !showPassword}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.textAccent}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          // Không dùng lineHeight cho TextInput: iOS sẽ lệch chữ khỏi giữa ô
          textAlignVertical={multiline ? "top" : undefined} // Android: chữ ô nhiều dòng bắt đầu từ trên
          className={`flex-1 font-vietnam text-[15px] text-primary ${multiline ? "min-h-[96px]" : "h-full"}`}
        />
        {suffix && <AppText className="ml-2 text-secondary">{suffix}</AppText>}
        {password && (
          <Pressable
            onPress={() => setShowPassword((v) => !v)}
            hitSlop={11}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            className="ml-2"
          >
            {showPassword ? (
              <EyeSlashIcon size={22} weight="bold" color={colors.textSecondary} />
            ) : (
              <EyeIcon size={22} weight="bold" color={colors.textSecondary} />
            )}
          </Pressable>
        )}
      </View>
      {error ? (
        <AppText variant="body-s" className="text-danger">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="body-s" className="text-secondary">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}
