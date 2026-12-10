import { View } from "react-native";

import { ListingCard } from "@/components/listings/listing-card";
import type { Product } from "@/lib/products";

// Một hàng của lưới tin 2 cột. Số tin lẻ: ô trống giữ thẻ cuối ở nửa trái.
// (Lưới làm bằng từng hàng flex-row + thẻ flex-1; flex-wrap với bề ngang lẻ pixel bị rớt thành 1 cột.)
// onUnsave (tùy chọn): truyền xuống thẻ để hiện nút bỏ lưu (tab Đã lưu)
export function ListingRow({
  row: [left, right],
  onUnsave,
}: {
  row: [Product, Product | undefined];
  onUnsave?: (product: Product) => void;
}) {
  return (
    <View className="flex-row gap-[13px]">
      <ListingCard product={left} onUnsave={onUnsave && (() => onUnsave(left))} />
      {right ? (
        <ListingCard product={right} onUnsave={onUnsave && (() => onUnsave(right))} />
      ) : (
        <View className="flex-1" />
      )}
    </View>
  );
}

// Chia danh sách thành từng hàng 2 thẻ: [a, b, c] → [[a, b], [c, undefined]]
export function toRows<T>(items: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], items[i + 1]]);
  return rows;
}
