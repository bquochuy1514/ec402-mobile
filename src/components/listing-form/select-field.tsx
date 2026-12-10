import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";

type SelectFieldProps = {
  label: string;
  value?: string; // chữ của lựa chọn hiện tại; trống thì hiện placeholder
  placeholder: string;
  error?: string;
  helper?: string; // gợi ý dưới ô khi không có lỗi
  onPress: () => void;
};

// Ô chọn (component "Input" có mũi tên › trong Figma): trông như ô nhập, bấm thì mở khung chọn.
// Dùng cho Danh mục, Tỉnh/Thành phố, Phường/Xã. Giống <select> bên web nhưng tự vẽ danh sách.
export function SelectField({ label, value, placeholder, error, helper, onPress }: SelectFieldProps) {
  return (
    <View className="gap-1">
      <AppText variant="label-s">{label}</AppText>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? placeholder}`}>
        {({ pressed }) => (
          <View
            className={`h-[50px] flex-row items-center gap-2 rounded-md px-4 ${
              error ? "border-bold border-danger" : "border-thin border-default"
            } ${pressed ? "bg-sunken" : "bg-surface"}`}
          >
            <AppText numberOfLines={1} className={`flex-1 ${value ? "" : "text-muted"}`}>
              {value ?? placeholder}
            </AppText>
            <CaretRightIcon size={20} weight="bold" color={colors.textSecondary} />
          </View>
        )}
      </Pressable>
      {error ? (
        <AppText variant="body-s" className="text-danger">
          {error}
        </AppText>
      ) : (
        helper && (
          <AppText variant="body-s" className="text-secondary">
            {helper}
          </AppText>
        )
      )}
    </View>
  );
}
