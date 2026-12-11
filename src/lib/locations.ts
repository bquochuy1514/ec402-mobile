import { api } from "@/lib/api";

export type Ward = { code: number; name: string };
export type Province = { code: number; name: string; wards: Ward[] };

// GET /locations/provinces?includeWards=true: 34 tỉnh/thành kèm phường/xã (sau sáp nhập 2025).
// Dữ liệu ít đổi, đã sắp theo tên.
// Nhớ tạm sau lần tải đầu (dùng ở Đăng tin, Sửa hồ sơ, Bộ lọc, chip ở màn kết quả).
// Lỗi thì không nhớ, lần sau gọi lại.
let provincesCache: Promise<Province[]> | null = null;

export function getProvinces() {
  provincesCache ??= api
    .get<Province[]>("/locations/provinces", { params: { includeWards: true } })
    .then((res) => res.data)
    .catch((err) => {
      provincesCache = null;
      throw err;
    });
  return provincesCache;
}
