import { useRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

const LENGTH = 6;

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
};

// 6 ô nhập mã OTP. Thực ra chỉ có MỘT ô nhập ẩn phía sau, 6 ô vuông chỉ để vẽ từng chữ số.
// Làm vậy thì dán mã, xóa lùi, iPhone tự điền mã từ Mail đều chạy như ô nhập thường.
export function OtpInput({ value, onChange }: OtpInputProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  return (
    <Pressable onPress={() => inputRef.current?.focus()} accessibilityLabel="Nhập mã 6 số">
      <View className="flex-row justify-center gap-2.5">
        {Array.from({ length: LENGTH }, (_, i) => {
          const digit = value[i] ?? "";
          // Ô đang chờ gõ: viền cam dày hơn
          const active = focused && i === Math.min(value.length, LENGTH - 1);
          return (
            <View
              key={i}
              className="h-[58px] w-12 items-center justify-center rounded-md bg-surface"
              style={{
                borderWidth: active ? 2.5 : 2,
                borderColor: active ? colors.bgPrimary : digit ? colors.textPrimary : colors.borderDefault,
              }}
            >
              <AppText variant="heading-l">{digit}</AppText>
            </View>
          );
        })}
      </View>

      <TextInput
        ref={inputRef}
        value={value}
        // Chỉ giữ chữ số, tối đa 6 số
        onChangeText={(text) => onChange(text.replace(/\D/g, "").slice(0, LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode" // iPhone gợi ý mã vừa nhận trên bàn phím
        autoComplete="one-time-code"
        maxLength={LENGTH}
        autoFocus
        caretHidden
        // Phủ lên 6 ô và trong suốt: chạm vào ô nào cũng là chạm vào ô nhập này
        className="absolute inset-0 opacity-0"
      />
    </Pressable>
  );
}
