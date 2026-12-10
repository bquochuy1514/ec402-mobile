import { api } from "@/lib/api";

// Kiểu dữ liệu tin đăng, khớp response của backend (chỉ khai báo các trường app đang dùng)

export type ProductCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR" | "POOR";

export const CONDITION_LABELS: Record<ProductCondition, string> = {
  NEW: "Mới",
  LIKE_NEW: "Như mới",
  GOOD: "Tốt",
  FAIR: "Khá",
  POOR: "Cũ",
};

export type ProductImage = {
  id: number;
  url: string;
  order: number;
};

export type Product = {
  id: number;
  title: string;
  price: string; // Decimal của Prisma trả về dạng chuỗi, ví dụ "350000"
  condition: ProductCondition;
  provinceName: string;
  wardName: string;
  images: ProductImage[];
  createdAt: string;
};

// Dạng trả về của các API có chia trang
export type Paginated<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type ProductQuery = {
  keyword?: string;
  categoryId?: number;
  sort?: "relevance" | "newest" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
};

// GET /products: danh sách tin đang hiển thị, có lọc và chia trang
export async function getProducts(query: ProductQuery = {}): Promise<Paginated<Product>> {
  const { data } = await api.get<Paginated<Product>>("/products", { params: query });
  return data;
}

// Ảnh bìa = ảnh có order nhỏ nhất. Backend trả mảng ảnh chưa sắp xếp nên không lấy images[0].
export function coverImage(product: Product): string | undefined {
  if (product.images.length === 0) return undefined;
  return product.images.reduce((a, b) => (b.order < a.order ? b : a)).url;
}

// Chi tiết một tin (GET /products/:id): thêm mô tả, danh mục kèm danh mục cha, người bán
export type ProductDetail = Product & {
  description: string;
  saveCount: number;
  isSaved: boolean;
  category: { id: number; name: string; parent: { id: number; name: string } | null };
  seller: {
    id: number;
    fullName: string;
    avatar: string | null;
    avgRating: number;
    university: { id: number; name: string } | null;
    // Số lượt đánh giá. Bản backend cũ chưa có trường này nên để tùy chọn.
    _count?: { reviewsReceived: number };
  };
};

// GET /products/:id: tin không tồn tại hoặc không còn hiển thị thì backend trả 404
export async function getProduct(id: number): Promise<ProductDetail> {
  const { data } = await api.get<ProductDetail>(`/products/${id}`);
  return data;
}

// Lưu / bỏ lưu tin (cần đăng nhập). Không lưu được tin của chính mình.
export async function saveProduct(id: number) {
  await api.post(`/products/${id}/save`);
}

export async function unsaveProduct(id: number) {
  await api.delete(`/products/${id}/save`);
}
