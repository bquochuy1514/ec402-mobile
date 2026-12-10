import { Stack } from "expo-router";

// Tab Khám phá có Stack riêng (Stack lồng trong Tabs): Trang chủ → Tìm kiếm / Danh mục
// mở chồng lên nhau mà thanh tab dưới vẫn hiện (đúng Figma màn 03, 04).
// Chuyển sang tab khác rồi quay lại thì vẫn ở đúng màn đang xem trong tab này.
// Tên nhóm (kham-pha) có ngoặc nên không thành một đoạn đường dẫn: vẫn là "/", "/tim-kiem", "/danh-muc".
export default function ExploreLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
