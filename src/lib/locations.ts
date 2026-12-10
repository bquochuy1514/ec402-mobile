import { api } from "@/lib/api";

export type Ward = { code: number; name: string };
export type Province = { code: number; name: string; wards: Ward[] };

// GET /locations/provinces?includeWards=true: 34 tỉnh/thành kèm phường/xã (sau sáp nhập 2025).
// Dữ liệu ít đổi, đã sắp theo tên.
export async function getProvinces() {
  const { data } = await api.get<Province[]>("/locations/provinces", { params: { includeWards: true } });
  return data;
}
