import { router, useNavigation } from "expo-router";

// Đóng cả cụm màn đăng nhập/đăng ký (nhóm (auth) mở dạng modal), quay về đúng màn đang xem trước đó
// (đang ở tab Tài khoản thì về tab Tài khoản, đang xem tin thì về tin đó).
// - navigation là Stack của cụm (auth); getParent() là Stack gốc chứa cả cụm.
// - goBack() ở Stack gốc gỡ nguyên cụm, dù trong cụm đã mở mấy màn.
// - Không còn màn nào bên dưới (app mở thẳng vào màn Đăng nhập): thay bằng trang chủ.
export function useCloseAuth() {
  const navigation = useNavigation();
  return () => {
    const root = navigation.getParent();
    if (root?.canGoBack()) root.goBack();
    else router.replace("/");
  };
}
