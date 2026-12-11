// Hàm định dạng chữ hiển thị. Bản web dùng dayjs; app tự viết vì chỉ cần vài dạng đơn giản.

// Giá ngắn trên nhãn giá (theo Figma): 350000 → "350k", 1200000 → "1,2tr", 500 → "500đ".
// Nhận cả chuỗi vì backend trả giá (kiểu Decimal của Prisma) dưới dạng chuỗi.
export function formatShortPrice(price: number | string): string {
  const value = Number(price);
  if (value >= 1_000_000) return `${trimDecimal(value / 1_000_000)}tr`;
  if (value >= 1_000) return `${trimDecimal(value / 1_000)}k`;
  return `${value}đ`;
}

// Giá đầy đủ ở màn chi tiết (theo Figma): 350000 → "350.000đ"
export function formatPrice(price: number | string): string {
  return `${new Intl.NumberFormat("vi-VN").format(Number(price))}đ`;
}

// Ô nhập giá: chỉ giữ chữ số rồi thêm dấu chấm hàng nghìn khi đang gõ: "45000" → "45.000"
export function formatPriceInput(text: string): string {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return digits ? new Intl.NumberFormat("vi-VN").format(Number(digits)) : "";
}

// Giữ tối đa 1 chữ số thập phân, dấu phẩy kiểu Việt Nam: 1.25 → "1,3", 2.0 → "2"
function trimDecimal(value: number): string {
  return (Math.round(value * 10) / 10).toString().replace(".", ",");
}

// Thời gian tương đối: "vừa xong", "5 phút trước", "2 giờ trước", "hôm qua", "3 ngày trước"…
export function timeAgo(dateString: string): string {
  const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60_000);
  if (minutes < 1) return "vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "hôm qua";
  if (days < 30) return `${days} ngày trước`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} tháng trước`;
  return `${Math.floor(months / 12)} năm trước`;
}

// Bỏ chữ "Phường"/"Xã" đứng đầu cho gọn: "Phường Linh Trung" → "Linh Trung"
export function shortWardName(wardName: string): string {
  return wardName.replace(/^(Phường|Xã|Thị trấn|Đặc khu)\s+/, "");
}

// Tên tỉnh/thành ngắn: "Thành phố Hồ Chí Minh" → "TP. Hồ Chí Minh", "Tỉnh Bình Dương" → "Bình Dương"
export function shortProvinceName(provinceName: string): string {
  return provinceName.replace(/^Thành phố\s+/, "TP. ").replace(/^Tỉnh\s+/, "");
}

// Bỏ dấu và chữ hoa để tìm không dấu: "Phường Linh Trung" → "phuong linh trung"
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

// Ngày kiểu Việt Nam: "2026-12-21T…" → "21/12/2026"
export function formatDate(dateString: string): string {
  const d = new Date(dateString);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

// Chữ tắt cho avatar khi chưa có ảnh: "Minh Khoa" → "MK"
export function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// Số ngày lịch giữa date và hôm nay (0 = hôm nay, 1 = hôm qua)
function daysAgo(date: Date): number {
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOf(new Date()) - startOf(date)) / 86_400_000);
}

// Giờ tin nhắn: "10:24"
export function formatClock(dateString: string): string {
  const d = new Date(dateString);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

// Thời gian ở dòng hội thoại (màn 14): hôm nay "10:24", "Hôm qua", trong tuần "T2", xa hơn "12/11"
export function formatChatTime(dateString: string): string {
  const d = new Date(dateString);
  const days = daysAgo(d);
  if (days <= 0) return formatClock(dateString);
  if (days === 1) return "Hôm qua";
  if (days < 7) return WEEKDAYS[d.getDay()];
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

// Dòng ngăn ngày trong màn chat: "Hôm nay", "Hôm qua", "12/11/2026"
export function formatChatDay(dateString: string): string {
  const days = daysAgo(new Date(dateString));
  if (days <= 0) return "Hôm nay";
  if (days === 1) return "Hôm qua";
  return formatDate(dateString);
}

// Điểm đánh giá 4.8 → "4,8" (cách viết số thập phân của Việt Nam)
export function formatRating(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}
