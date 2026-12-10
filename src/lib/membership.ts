import { api } from "@/lib/api";

export type MembershipPlan = {
  id: number;
  key: string;
  name: string; // "Miễn phí", "Basic", "Premium"
  price: string; // Decimal dạng chuỗi, "0" với gói Miễn phí
  durationDays: number; // gói trả tiền dùng được bao nhiêu ngày
  listingDurationDays: number; // mỗi tin hiển thị bao nhiêu ngày
  maxActiveListings: number; // số tin đang chờ duyệt + đang hiển thị tối đa
  maxImagesPerListing: number;
};

export type MyMembership = {
  plan: MembershipPlan;
  expiresAt: string | null;
  activeListingsCount: number; // tin đang chờ duyệt + đang hiển thị
};

// GET /membership/me: gói đang dùng và số chỗ đăng tin đã dùng
export async function getMyMembership() {
  const { data } = await api.get<MyMembership>("/membership/me");
  return data;
}

export const FREE_PLAN_KEY = "FREE";

// Màn Gói thành viên mở từ đâu: màn kết quả dựa vào đây để biết quay về chỗ nào
export type MembershipFrom = "dang-tin" | "tai-khoan";

// GET /membership/plans: các gói đang bán, kể cả gói Miễn phí
export async function getPlans() {
  const { data } = await api.get<MembershipPlan[]>("/membership/plans");
  return [...data].sort((a, b) => Number(a.price) - Number(b.price));
}

// POST /membership/purchase: tạo link thanh toán PayOS.
// returnUrl: địa chỉ của app (deep link) để PayOS chuyển về sau khi trả tiền hoặc hủy.
// Web không gửi returnUrl nên vẫn quay về trang /goi-thanh-vien như cũ.
export async function purchaseMembership(planKey: string, returnUrl: string) {
  const { data } = await api.post<{ checkoutUrl: string; transactionId: number; orderCode: number }>(
    "/membership/purchase",
    { planKey, returnUrl },
  );
  return data;
}
