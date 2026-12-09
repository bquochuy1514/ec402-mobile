import type { Icon } from "phosphor-react-native";
import { ArmchairIcon } from "phosphor-react-native/src/icons/Armchair";
import { BackpackIcon } from "phosphor-react-native/src/icons/Backpack";
import { BicycleIcon } from "phosphor-react-native/src/icons/Bicycle";
import { BooksIcon } from "phosphor-react-native/src/icons/Books";
import { DropIcon } from "phosphor-react-native/src/icons/Drop";
import { GuitarIcon } from "phosphor-react-native/src/icons/Guitar";
import { LaptopIcon } from "phosphor-react-native/src/icons/Laptop";
import { PackageIcon } from "phosphor-react-native/src/icons/Package";
import { PawPrintIcon } from "phosphor-react-native/src/icons/PawPrint";
import { PencilRulerIcon } from "phosphor-react-native/src/icons/PencilRuler";
import { SneakerIcon } from "phosphor-react-native/src/icons/Sneaker";
import { SoccerBallIcon } from "phosphor-react-native/src/icons/SoccerBall";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { TShirtIcon } from "phosphor-react-native/src/icons/TShirt";
import { WatchIcon } from "phosphor-react-native/src/icons/Watch";

// Icon và nhãn ngắn cho ô danh mục ở trang chủ, ghép theo slug danh mục gốc của backend.
// Danh mục chưa có trong bảng: icon nhãn mác, tên đầy đủ từ backend.
const CATEGORY_DISPLAY: Record<string, { label: string; Icon: Icon }> = {
  "dien-tu-cong-nghe": { label: "Điện tử", Icon: LaptopIcon },
  "sach-tai-lieu": { label: "Sách & Tài liệu", Icon: BooksIcon },
  "do-dung-hoc-tap": { label: "Học tập", Icon: PencilRulerIcon },
  "thoi-trang": { label: "Thời trang", Icon: TShirtIcon },
  "giay-dep": { label: "Giày dép", Icon: SneakerIcon },
  "tui-balo": { label: "Túi & Balo", Icon: BackpackIcon },
  "dong-ho-trang-suc": { label: "Đồng hồ", Icon: WatchIcon },
  "my-pham-cham-soc-ca-nhan": { label: "Mỹ phẩm", Icon: DropIcon },
  "nha-cua-doi-song": { label: "Nhà cửa", Icon: ArmchairIcon },
  "the-thao-da-ngoai": { label: "Thể thao", Icon: SoccerBallIcon },
  "nhac-cu-giai-tri": { label: "Nhạc cụ", Icon: GuitarIcon },
  "xe-co": { label: "Xe cộ", Icon: BicycleIcon },
  "thu-cung-phu-kien": { label: "Thú cưng", Icon: PawPrintIcon },
  khac: { label: "Khác", Icon: PackageIcon },
};

export function categoryDisplay(slug: string, name: string) {
  return CATEGORY_DISPLAY[slug] ?? { label: name, Icon: TagIcon };
}
