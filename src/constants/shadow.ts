import type { ViewStyle } from "react-native";

// Bóng đổ cứng theo "Shadow/Hard" trong Figma: lệch 3px phải, 3px xuống, không mờ, màu mực (ink900).
// Dùng thuộc tính boxShadow của React Native (viết như CSS, chạy cả iOS, Android, web).
// Gắn bằng style, ví dụ: <View className="border-bold border-strong" style={hardShadow} />
export const hardShadow: ViewStyle = {
  boxShadow: "3px 3px 0px #2B2118",
};
