import { useEffect, useState, type ReactNode } from "react";
import { Animated, Pressable, View } from "react-native";

import { colors } from "@/constants/colors";

type BottomSheetProps = {
  onClose: () => void; // bấm lớp tối phía sau
  children: ReactNode;
  className?: string; // lề trong, khoảng cách giữa các phần…
  style?: object;
};

// Khung trượt từ dưới lên, đè lên màn đang xem (thấy mờ phía sau). Dùng cho màn 28 Mời đăng nhập
// và bảng Bộ lọc. Màn dùng nó mở dạng "transparentModal" để màn phía dưới vẫn hiện.
export function BottomSheet({ onClose, children, className = "", style }: BottomSheetProps) {
  // Hiệu ứng trượt lên: khung bắt đầu ở dưới mép màn (dịch xuống 600px) rồi nảy lên vị trí 0.
  // Animated là thư viện hiệu ứng có sẵn của React Native, chạy mượt vì đẩy xuống luồng native.
  // useState(() => …): tạo giá trị hiệu ứng đúng một lần khi màn mở, các lần vẽ lại dùng lại nó
  const [translateY] = useState(() => new Animated.Value(600));
  useEffect(() => {
    Animated.spring(translateY, { toValue: 0, bounciness: 4, useNativeDriver: true }).start();
  }, [translateY]);

  return (
    <View className="flex-1 justify-end">
      {/* Lớp tối phía sau: bấm vào thì đóng */}
      <Pressable
        className="absolute inset-0"
        style={{ backgroundColor: `${colors.textPrimary}80` }} // mực đen, độ mờ 50%
        onPress={onClose}
        accessibilityLabel="Đóng"
      />
      <Animated.View
        className={`rounded-t-[20px] border-bold border-strong bg-page ${className}`}
        style={[style, { transform: [{ translateY }] }]}
      >
        {children}
      </Animated.View>
    </View>
  );
}
