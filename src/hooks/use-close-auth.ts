import { router } from "expo-router";

// Đóng cả cụm màn đăng nhập/đăng ký (nhóm (auth) mở dạng modal), quay về màn đang xem trước đó.
// 1. Đang ở màn thứ 2, 3… của cụm: dismissAll() lùi về màn đầu tiên của cụm.
// 2. Ở màn đầu của cụm: back() không còn màn nào trong cụm để lùi, nên đóng luôn cả cụm (modal).
export function useCloseAuth() {
  return () => {
    if (router.canDismiss()) router.dismissAll();
    router.back();
  };
}
