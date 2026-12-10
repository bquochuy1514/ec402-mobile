import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

// Mỗi lần màn được hiện lại (quay về tab, đóng màn phía trên…) thì gọi reload để lấy dữ liệu mới.
// Lần hiện đầu tiên bỏ qua vì useApi đã tự tải khi màn mở.
// useFocusEffect (Expo Router) giống useEffect nhưng chạy mỗi khi màn được hiện ra, không chỉ lần đầu.
//
// useReloadOnFocus(() => saved.reload({ silent: true }));
// reload phải là hàm cố định (ví dụ reload lấy từ useApi), nếu không mỗi lần vẽ lại sẽ chạy lại.
export function useReloadOnFocus(reload: () => void) {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );
}
