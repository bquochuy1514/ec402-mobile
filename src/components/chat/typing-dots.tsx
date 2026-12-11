import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";

import { colors } from "@/constants/colors";

const DOT_COUNT = 3;
const STAGGER = 150; // chấm sau nhảy chậm hơn chấm trước 150ms → thành "làn sóng"
const RISE = 280; // thời gian nhảy lên (rồi rơi xuống bằng chừng đó)
const LIFT = -5; // nhảy cao 5px

// Bong bóng ba chấm nhấp nhô "đang soạn tin" (người kia ở màn chat, hoặc trợ lý AI).
// Dùng Animated có sẵn của React Native, không cần thư viện. useNativeDriver: chuyển động chạy
// ở phía native, không qua JavaScript từng khung hình → mượt kể cả khi JS đang bận.
export function TypingDots() {
  // Mỗi chấm một giá trị động (0 = nằm yên, 1 = đang ở đỉnh). useState(() => …) chỉ tạo một lần.
  const [values] = useState(() => Array.from({ length: DOT_COUNT }, () => new Animated.Value(0)));

  useEffect(() => {
    const cycle = STAGGER * (DOT_COUNT - 1) + RISE * 2 + 200; // một vòng: cả 3 chấm nhảy xong rồi nghỉ chút
    const loops = values.map((value, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * STAGGER),
          Animated.timing(value, { toValue: 1, duration: RISE, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(value, { toValue: 0, duration: RISE, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          // Chờ cho đủ một vòng để 3 chấm luôn lệch nhau đúng nhịp
          Animated.delay(cycle - i * STAGGER - RISE * 2),
        ]),
      ),
    );
    loops.forEach((loop) => loop.start());
    // Rời màn / ẩn ba chấm thì dừng chuyển động
    return () => loops.forEach((loop) => loop.stop());
  }, [values]);

  return (
    <View
      className="flex-row items-center gap-[5px] self-start rounded-[16px] rounded-bl-[4px] border-bold border-strong bg-surface px-3.5 py-3"
      accessibilityLabel="Đang soạn tin"
    >
      {values.map((value, i) => (
        <Animated.View
          key={i}
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor: colors.textSecondary,
            // Lên cao thì đậm hơn, nằm dưới thì nhạt
            opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
            transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [0, LIFT] }) }],
          }}
        />
      ))}
    </View>
  );
}
