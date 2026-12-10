import { useCallback, useEffect, useState } from "react";

import { parseApiError } from "@/lib/api";

// Gọi một hàm lấy dữ liệu khi màn vừa mở, kèm trạng thái đang tải / lỗi / tải lại.
// Giống viết useEffect + useState bên web, gom lại để màn nào cũng dùng chung.
//
// const { data, error, loading, refreshing, reload } = useApi(getCategories);
//
// fetcher phải là hàm cố định (khai báo ngoài component hoặc bọc useCallback),
// nếu không mỗi lần vẽ lại sẽ gọi API lại.
export function useApi<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true); // lần tải đầu tiên
  const [refreshing, setRefreshing] = useState(false); // đang kéo xuống để tải lại

  // Tải lần đầu khi màn mở. Chỉ đổi state sau khi API trả về (trong then/catch);
  // cờ cancelled bỏ qua kết quả nếu màn đã đóng trước khi API trả về.
  useEffect(() => {
    let cancelled = false;
    fetcher()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(toMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetcher]);

  // Gọi khi người dùng kéo xuống để tải lại, hoặc bấm "Thử lại".
  // silent: tải lại lặng lẽ, không hiện vòng xoay (ví dụ mỗi lần quay lại tab Đã lưu)
  const reload = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent === true;
      if (!silent) setRefreshing(true);
      try {
        setData(await fetcher());
        setError(null);
      } catch (err) {
        setError(toMessage(err));
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [fetcher],
  );

  return { data, error, loading, refreshing, reload };
}

function toMessage(err: unknown): string {
  return parseApiError(err).message ?? "Không tải được dữ liệu.";
}
