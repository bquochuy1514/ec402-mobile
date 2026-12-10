import { useCallback, useEffect, useState } from "react";

import { parseApiError } from "@/lib/api";
import { getProducts, type Product, type ProductQuery } from "@/lib/products";

const PAGE_SIZE = 20;

type Result = {
  key: string; // bộ lọc của lần tải này (dạng chuỗi JSON)
  items: Product[];
  total: number;
  page: number;
  totalPages: number;
};

// Tải danh sách tin theo bộ lọc, có chia trang: cuộn gần hết thì gọi loadMore() lấy trang tiếp.
// Cùng kiểu với useApi (useEffect + useState), thêm phần nối trang.
//
// Bộ lọc đổi (gõ từ khóa mới, bấm ✕ trên chip…) thì tải lại từ trang 1.
// Mẹo: kết quả lưu kèm "key" là bộ lọc lúc tải. key khác bộ lọc hiện tại nghĩa là đang tải bộ lọc mới,
// nên không cần setLoading(true) trong useEffect.
export function useProductSearch(query: ProductQuery) {
  // Đổi object thành chuỗi để so sánh: object mới mỗi lần vẽ nhưng cùng nội dung thì chuỗi giống nhau
  const key = JSON.stringify(query);

  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPage = useCallback(
    async (page: number) => {
      const res = await getProducts({ ...(JSON.parse(key) as ProductQuery), page, limit: PAGE_SIZE });
      return { key, items: res.data, total: res.total, page: res.page, totalPages: res.totalPages };
    },
    [key],
  );

  // Trang 1, chạy lại mỗi khi bộ lọc đổi
  useEffect(() => {
    let cancelled = false; // bộ lọc đổi tiếp trong lúc chờ: bỏ kết quả cũ
    fetchPage(1)
      .then((res) => {
        if (!cancelled) setResult(res);
      })
      .catch((err) => {
        if (!cancelled) setError({ key, message: parseApiError(err).message ?? "Không tải được tin." });
      });
    return () => {
      cancelled = true;
    };
  }, [fetchPage, key]);

  const current = result?.key === key ? result : null;
  const currentError = error?.key === key ? error.message : null;
  const hasMore = !!current && current.page < current.totalPages;

  // Trang tiếp theo, nối vào cuối danh sách
  const loadMore = async () => {
    if (!current || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const next = await fetchPage(current.page + 1);
      setResult((prev) => (prev && prev.key === next.key ? { ...next, items: [...prev.items, ...next.items] } : prev));
    } catch {
      // Lỗi khi tải thêm: bỏ qua, cuộn xuống lần nữa sẽ thử lại
    } finally {
      setLoadingMore(false);
    }
  };

  // Kéo xuống để tải lại từ trang 1
  const reload = async () => {
    setRefreshing(true);
    try {
      setResult(await fetchPage(1));
      setError(null);
    } catch (err) {
      setError({ key, message: parseApiError(err).message ?? "Không tải được tin." });
    } finally {
      setRefreshing(false);
    }
  };

  return {
    items: current?.items ?? [],
    total: current?.total ?? 0,
    loading: !current && !currentError,
    error: currentError,
    hasMore,
    loadingMore,
    refreshing,
    loadMore,
    reload,
  };
}
