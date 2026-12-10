import { formatShortPrice } from "@/lib/format";
import { CONDITION_LABELS, type ProductCondition, type ProductQuery, type ProductSort } from "@/lib/products";

// Bộ lọc tìm kiếm nằm trên đường dẫn, như URL query của web Fleazo:
//   /tim-kiem?keyword=giáo trình&condition=LIKE_NEW&maxPrice=500000
// Tham số trên đường dẫn luôn là chuỗi, nên ở đây đổi qua lại giữa "chuỗi trên đường dẫn" và "query gửi API".

export type SearchParams = {
  keyword?: string;
  categoryId?: string;
  condition?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
};

// Các khóa bộ lọc (không tính keyword), dùng khi "Đặt lại" hay đếm số bộ lọc đang bật
export const FILTER_KEYS = ["categoryId", "condition", "minPrice", "maxPrice", "sort"] as const;

export const SORT_OPTIONS: { value: ProductSort; label: string; note: string }[] = [
  { value: "relevance", label: "Phù hợp", note: "phù hợp nhất lên trước" },
  { value: "newest", label: "Mới nhất", note: "mới đăng lên trước" },
  { value: "price_asc", label: "Giá thấp", note: "giá thấp lên trước" },
  { value: "price_desc", label: "Giá cao", note: "giá cao lên trước" },
];

// Mốc giá nhanh trong bảng lọc: chỉ đặt giá tối đa
export const PRICE_PRESETS = [100_000, 500_000, 1_000_000];

const toNumber = (value?: string) => (value && /^\d+$/.test(value) ? Number(value) : undefined);

// Chuỗi trên đường dẫn → query gửi GET /products (bỏ giá trị rỗng, sai kiểu)
export function toProductQuery(params: SearchParams): ProductQuery {
  return {
    keyword: params.keyword?.trim() || undefined,
    categoryId: toNumber(params.categoryId),
    condition: params.condition && params.condition in CONDITION_LABELS ? (params.condition as ProductCondition) : undefined,
    minPrice: toNumber(params.minPrice),
    maxPrice: toNumber(params.maxPrice),
    sort: SORT_OPTIONS.some((o) => o.value === params.sort) ? (params.sort as ProductSort) : undefined,
  };
}

// Nhãn khoảng giá: "Dưới 500k", "Từ 100k", "100k – 500k"
export function priceLabel(min?: number, max?: number) {
  if (min && max) return `${formatShortPrice(min)} – ${formatShortPrice(max)}`;
  if (max) return `Dưới ${formatShortPrice(max)}`;
  if (min) return `Từ ${formatShortPrice(min)}`;
}
