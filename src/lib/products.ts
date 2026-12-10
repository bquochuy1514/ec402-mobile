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

// Gợi ý dưới hàng chip Tình trạng ở form Đăng tin (câu "Như mới" lấy từ Figma)
export const CONDITION_HINTS: Record<ProductCondition, string> = {
  NEW: "Mới: chưa dùng, còn nguyên tem hoặc hộp.",
  LIKE_NEW: "Như mới: dùng ít, không trầy xước, còn đủ phụ kiện.",
  GOOD: "Tốt: có dấu hiệu đã dùng nhưng chạy tốt, không lỗi.",
  FAIR: "Khá: trầy xước hoặc cũ thấy rõ, vẫn dùng bình thường.",
  POOR: "Cũ: hư hỏng nhẹ hoặc thiếu phụ kiện, nhớ ghi rõ trong mô tả.",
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

export type ProductSort = "relevance" | "newest" | "price_asc" | "price_desc";

// Tham số lọc của GET /products (khớp QueryProductDto). categoryId là danh mục gốc thì backend tự gom các danh mục con.
export type ProductQuery = {
  keyword?: string;
  categoryId?: number;
  condition?: ProductCondition;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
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

export type SavedProduct = { product: Product; savedAt: string };

// GET /products/saved: tin đã lưu còn đang bán (đã bán, hết hạn thì backend tự bỏ), mới lưu xếp trước.
// Tải một lần tối đa 100 tin, không chia trang (sinh viên hiếm khi lưu nhiều hơn).
export async function getSavedProducts() {
  const { data } = await api.get<Paginated<SavedProduct>>("/products/saved", { params: { limit: 100 } });
  return data;
}

// Ảnh vừa chọn/chụp trên máy, chưa tải lên (expo-image-picker trả về)
export type LocalImage = { uri: string; mimeType?: string | null; fileName?: string | null };

export type ProductForm = {
  title: string;
  description: string;
  price: number;
  condition: ProductCondition;
  categoryId: number;
  provinceCode: number;
  provinceName: string;
  wardCode: number;
  wardName: string;
  addressDetail?: string;
};

export type ProductFormField = keyof ProductForm | "images";

// POST /products: gửi duyệt, tin vào hàng chờ admin duyệt (trạng thái PENDING).
// Gửi dạng multipart/form-data như form có <input type="file"> bên web. Khác web: React Native không có
// đối tượng File, mỗi ảnh là { uri, name, type } trỏ tới file trên máy, thư viện mạng tự đọc file gửi đi.
export async function createProduct(form: ProductForm, images: LocalImage[]) {
  const body = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    if (value !== undefined && value !== "") body.append(key, String(value));
  });
  appendImages(body, images);
  const { data } = await api.post<Product>("/products", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// Gắn ảnh trên máy vào FormData dưới tên "images" (backend: FilesInterceptor('images'))
function appendImages(body: FormData, images: LocalImage[]) {
  images.forEach((image, index) => {
    const type = image.mimeType ?? "image/jpeg";
    const name = image.fileName ?? `anh-${index + 1}.${type.split("/")[1] ?? "jpg"}`;
    // `as unknown as Blob`: kiểu FormData của TypeScript chỉ biết Blob, React Native nhận thêm dạng { uri, name, type }
    body.append("images", { uri: image.uri, name, type } as unknown as Blob);
  });
}

// Trợ lý AI chỉ xem tối đa 3 ảnh đầu (backend: MAX_IMAGES_FOR_AI_SUGGEST)
export const MAX_IMAGES_FOR_AI = 3;

export type ListingSuggestion = { title: string; description: string; categoryId: number };

// POST /products/listing-assistant/suggest: backend chuyển ảnh sang dịch vụ fleazo-ai (Gemini),
// nhận lại tiêu đề, danh mục con, mô tả nháp. Tình trạng và giá AI không đoán.
export async function suggestListing(images: LocalImage[]) {
  const body = new FormData();
  appendImages(body, images.slice(0, MAX_IMAGES_FOR_AI));
  const { data } = await api.post<ListingSuggestion>("/products/listing-assistant/suggest", body, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

// ===== Tin của tôi (người bán xem tin của chính mình, mọi trạng thái) =====

export type ProductStatus = "DRAFT" | "PENDING" | "ACTIVE" | "REJECTED" | "SOLD" | "EXPIRED" | "BANNED" | "CANCELLED";

// Tên trạng thái hiện trên chip và nhãn (theo Figma màn 20)
export const STATUS_LABELS: Record<ProductStatus, string> = {
  ACTIVE: "Đang bán",
  PENDING: "Chờ duyệt",
  DRAFT: "Nháp",
  REJECTED: "Bị từ chối",
  SOLD: "Đã bán",
  EXPIRED: "Hết hạn",
  CANCELLED: "Đã hủy",
  BANNED: "Bị khóa",
};

export type MyProduct = Product & {
  status: ProductStatus;
  saveCount: number;
  expiresAt: string | null; // hạn hiển thị (chỉ có khi đã được duyệt)
  rejectedReason: string | null;
  updatedAt: string;
  revision: { id: number; updatedAt: string } | null; // có = đang chờ duyệt bản sửa
};

// GET /products/me: tin của chính mình, mọi trạng thái, mới nhất trước.
// Tải một lần tối đa 100 tin rồi đếm, lọc theo trạng thái ngay trên máy (sinh viên hiếm khi đăng nhiều hơn).
export async function getMyProducts() {
  const { data } = await api.get<Paginated<MyProduct>>("/products/me", { params: { limit: 100 } });
  return data.data;
}

// PATCH /products/:id/status: người bán đổi trạng thái. Backend chỉ cho:
// Nháp → Chờ duyệt (Gửi duyệt) hoặc Đã hủy; Chờ duyệt → Đã hủy; Đang bán → Đã bán hoặc Đã hủy.
export async function updateProductStatus(id: number, status: "PENDING" | "SOLD" | "CANCELLED") {
  const { data } = await api.patch<Product>(`/products/${id}/status`, { status });
  return data;
}
