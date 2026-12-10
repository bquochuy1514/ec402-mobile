import { api } from "@/lib/api";

export type MembershipPlan = {
  id: number;
  key: string;
  name: string; // "Miễn phí", "Basic", "Premium"
  price: string;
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
