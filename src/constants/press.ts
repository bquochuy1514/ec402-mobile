import { hardShadow } from "@/constants/shadow";

// Hiệu ứng khi nhấn nút (bàn tay đang chạm, chưa nhấc lên).
//
// Lưu ý NativeWind: KHÔNG viết <Pressable className="…" style={({ pressed }) => …}>.
// Khi có className, NativeWind bỏ qua style dạng hàm → mất kích thước, mất hiệu ứng.
// Cách dùng đúng: Pressable chỉ lo bấm, phần vẽ đặt ở View bên trong:
//   <Pressable>{({ pressed }) => <View className="…" style={pressed ? … : …} />}</Pressable>

// Nút có bóng đổ cứng: nhấn thì dịch xuống phải đúng bằng bóng và mất bóng,
// như ấn tờ giấy dán xuống mặt bàn ("lún" xuống).
export const sinkStyle = (pressed: boolean) =>
  pressed ? { transform: [{ translateX: 3 }, { translateY: 3 }] } : hardShadow;

// Nút không có bóng: nhấn thì co nhẹ lại
export const shrinkStyle = (pressed: boolean) => (pressed ? { transform: [{ scale: 0.95 }] } : undefined);
