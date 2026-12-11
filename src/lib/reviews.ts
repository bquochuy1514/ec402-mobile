import { api } from "@/lib/api";
import type { Paginated } from "@/lib/products";

// ===== Đánh giá người bán =====
// Đánh giá chấm người bán, không gắn với món đồ nào. Mỗi người chỉ có 1 đánh giá cho mỗi người bán;
// viết lại thì ghi đè bản cũ. Phải từng nhắn tin với người bán mới được đánh giá.

type ReviewUser = { id: number; fullName: string; avatar: string | null };

export type Review = {
  id: number;
  reviewerId: number;
  sellerId: number;
  rating: number; // 1–5 sao
  comment: string | null;
  createdAt: string;
  updatedAt: string;
};

// Đánh giá về một người bán (kèm người viết)
export type SellerReview = Review & { reviewer: ReviewUser };
// Đánh giá mình đã viết (kèm người được đánh giá)
export type GivenReview = Review & { seller: ReviewUser };

// Hồ sơ công khai (GET /users/:id/public): chỉ thông tin ai cũng được xem
export type PublicProfile = ReviewUser & {
  provinceName: string | null;
  wardName: string | null;
  createdAt: string; // ngày tham gia
  avgRating: number;
  reviewCount: number;
};

export async function getPublicProfile(userId: number) {
  const { data } = await api.get<PublicProfile>(`/users/${userId}/public`);
  return data;
}

export const REVIEWS_PAGE_SIZE = 20;

// GET /reviews/seller/:id: mới nhất trước, 20 đánh giá mỗi trang
export async function getSellerReviews(sellerId: number, page: number) {
  const { data } = await api.get<Paginated<SellerReview>>(`/reviews/seller/${sellerId}`, {
    params: { page, limit: REVIEWS_PAGE_SIZE },
  });
  return data;
}

// GET /reviews/me/given: các đánh giá mình đã viết. Lấy một lần 100 bản (mỗi người bán chỉ 1 bản nên ít).
export async function getMyGivenReviews() {
  const { data } = await api.get<Paginated<GivenReview>>("/reviews/me/given", { params: { limit: 100 } });
  return data.data;
}

// POST /reviews: viết mới hoặc ghi đè đánh giá cũ cho người bán này
export async function submitReview(sellerId: number, rating: number, comment: string) {
  const { data } = await api.post<Review>("/reviews", {
    sellerId,
    rating,
    ...(comment.trim() && { comment: comment.trim() }),
  });
  return data;
}

// Nhãn dưới hàng sao ở màn Viết đánh giá ("4 sao · Ưng ý")
export const RATING_LABELS: Record<number, string> = {
  1: "Không ổn",
  2: "Chưa ưng",
  3: "Tạm được",
  4: "Ưng ý",
  5: "Rất hài lòng",
};
