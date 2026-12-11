import { useEffect, useState } from "react";

import { getProduct, type ProductDetail } from "@/lib/products";

// Nhớ tạm thông tin món đồ đã tải, dùng chung mọi màn chat. null = tin không còn hiển thị
// (đã bán, hết hạn… vì GET /products/:id chỉ trả tin Đang bán).
const cache = new Map<number, ProductDetail | null>();
const pending = new Set<number>();
// Các component đang dùng hook: có món tải xong thì báo để chúng vẽ lại
const listeners = new Set<() => void>();

function load(id: number) {
  if (cache.has(id) || pending.has(id)) return;
  pending.add(id);
  getProduct(id)
    .then((product) => cache.set(id, product))
    .catch(() => cache.set(id, null))
    .finally(() => {
      pending.delete(id);
      listeners.forEach((notify) => notify());
    });
}

// Lấy thông tin các món đồ được nhắc trong chat (thẻ món đồ, dải món đồ, dòng hội thoại).
// Trả về { [productId]: món đồ | null }; món chưa tải xong thì chưa có khóa.
export function useProductPreviews(ids: (number | null | undefined)[]) {
  const [, setVersion] = useState(0);
  const key = [...new Set(ids.filter((id): id is number => !!id))].sort((a, b) => a - b).join(",");

  // Đăng ký nghe "có món mới tải xong" trong lúc component còn trên màn
  useEffect(() => {
    const notify = () => setVersion((v) => v + 1);
    listeners.add(notify);
    return () => {
      listeners.delete(notify);
    };
  }, []);

  useEffect(() => {
    key.split(",").filter(Boolean).map(Number).forEach(load);
  }, [key]);

  const result: Record<number, ProductDetail | null> = {};
  for (const id of key.split(",").filter(Boolean).map(Number)) {
    if (cache.has(id)) result[id] = cache.get(id)!;
  }
  return result;
}
