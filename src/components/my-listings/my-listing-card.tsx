import { Image } from "expo-image";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { formatDate, formatPrice, timeAgo } from "@/lib/format";
import { coverImage, STATUS_LABELS, type MyProduct, type ProductStatus } from "@/lib/products";

// Màu nhãn trạng thái theo Figma (component "StatusBadge")
const BADGE_TONES: Record<ProductStatus, { box: string; text: string }> = {
  ACTIVE: { box: "bg-success", text: "text-on-success" },
  PENDING: { box: "bg-warning", text: "text-on-warning" },
  DRAFT: { box: "bg-sunken", text: "text-primary" },
  REJECTED: { box: "bg-danger", text: "text-on-danger" },
  SOLD: { box: "bg-inverse", text: "text-on-success" },
  EXPIRED: { box: "bg-sunken", text: "text-primary" },
  CANCELLED: { box: "bg-sunken", text: "text-primary" },
  BANNED: { box: "bg-danger", text: "text-on-danger" },
};

export type MyListingAction = "sold" | "cancel" | "edit" | "submit" | "repost";

type MyListingCardProps = {
  product: MyProduct;
  onAction: (action: MyListingAction, product: MyProduct) => void;
  onOpen: (product: MyProduct) => void; // bấm vào thẻ (chỉ tin Đang bán)
  busy?: boolean; // đang gửi thao tác của thẻ này (Gửi duyệt)
};

// Thẻ một tin ở màn Tin của tôi (20): ảnh, nhãn trạng thái, giá + dòng phụ, khung báo (nếu có), nút theo trạng thái.
export function MyListingCard({ product, onAction, onOpen, busy }: MyListingCardProps) {
  const image = coverImage(product);
  const tone = BADGE_TONES[product.status];
  const actions = ACTIONS[product.status];
  // Backend chỉ cho xem chi tiết tin đang hiển thị
  const openable = product.status === "ACTIVE";

  return (
    <View className="gap-2.5 rounded-[14px] border-bold border-strong bg-surface p-3">
      <Pressable
        onPress={() => onOpen(product)}
        disabled={!openable}
        accessibilityRole={openable ? "button" : undefined}
        accessibilityLabel={product.title}
      >
        {({ pressed }) => (
          <View className="flex-row gap-3" style={openable ? shrinkStyle(pressed) : undefined}>
            <View className="h-[72px] w-[72px] overflow-hidden rounded-md border-thin border-strong bg-sunken">
              {image && <Image source={image} contentFit="cover" style={{ width: "100%", height: "100%" }} />}
            </View>
            <View className="flex-1 gap-1">
              <View className={`self-start rounded-full px-2 py-1 ${tone.box}`}>
                <AppText variant="label-s" className={tone.text}>
                  {STATUS_LABELS[product.status]}
                </AppText>
              </View>
              <AppText variant="title-s" numberOfLines={1}>
                {product.title}
              </AppText>
              <View className="flex-row items-center gap-1.5">
                <AppText variant="label-m" className="text-accent">
                  {formatPrice(product.price)}
                </AppText>
                <AppText variant="body-s" numberOfLines={1} className="flex-shrink text-muted">
                  · {subtitle(product)}
                </AppText>
              </View>
            </View>
          </View>
        )}
      </Pressable>

      {/* Tin đang bán mà người bán vừa sửa: bản sửa chờ duyệt, người mua vẫn thấy bản cũ */}
      {product.status === "ACTIVE" && product.revision && (
        <View className="flex-row gap-2 rounded-[8px] border-thin border-strong bg-warning px-2.5 py-2">
          <ClockIcon size={16} weight="bold" color={colors.textPrimary} />
          <AppText variant="body-s" className="flex-1">
            Đang chờ duyệt thay đổi. Người mua vẫn thấy bản cũ cho tới khi được duyệt.
          </AppText>
        </View>
      )}

      {product.status === "REJECTED" && (
        <View className="gap-0.5 rounded-[8px] border-thin border-danger bg-page px-2.5 py-2">
          <AppText variant="label-s" className="text-danger">
            Lý do từ chối
          </AppText>
          <AppText variant="body-s">{product.rejectedReason || "Tin chưa đạt yêu cầu."}</AppText>
          <AppText variant="body-s" className="text-muted">
            Tin bị từ chối không gửi lại được, bạn đăng tin mới nhé.
          </AppText>
        </View>
      )}

      {actions.length > 0 && (
        <View className="flex-row gap-2">
          {actions.map((action) => (
            <SmallButton
              key={action}
              action={action}
              loading={busy && action === "submit"}
              onPress={() => onAction(action, product)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// Nút theo trạng thái. Đúng đường đổi trạng thái backend cho phép (tin bị từ chối không hủy được).
const ACTIONS: Record<ProductStatus, MyListingAction[]> = {
  ACTIVE: ["cancel", "edit", "sold"],
  PENDING: ["cancel", "edit"],
  DRAFT: ["cancel", "edit", "submit"],
  REJECTED: ["repost"],
  SOLD: [],
  EXPIRED: [],
  CANCELLED: [],
  BANNED: [],
};

const ACTION_STYLES: Record<MyListingAction, { label: string; box: string; text: string }> = {
  cancel: { label: "Hủy tin", box: "border-thin border-danger", text: "text-danger" },
  edit: { label: "Sửa", box: "border-thin border-strong bg-page", text: "text-primary" },
  sold: { label: "Đánh dấu đã bán", box: "border-thin border-strong bg-primary", text: "text-on-primary" },
  submit: { label: "Gửi duyệt", box: "border-thin border-strong bg-primary", text: "text-on-primary" },
  repost: { label: "Đăng tin mới", box: "border-thin border-strong bg-primary", text: "text-on-primary" },
};

function SmallButton({ action, onPress, loading }: { action: MyListingAction; onPress: () => void; loading?: boolean }) {
  const style = ACTION_STYLES[action];
  return (
    // Nút cao 33px theo Figma: nới vùng chạm lên trên/dưới cho đủ 44
    <Pressable
      onPress={onPress}
      disabled={loading}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="button"
      accessibilityState={{ busy: loading }}
    >
      {({ pressed }) => (
        <View className={`rounded-md px-3 py-[7px] ${style.box}`} style={[shrinkStyle(pressed), loading && { opacity: 0.5 }]}>
          <AppText variant="label-s" className={style.text}>
            {loading ? "Đang gửi…" : style.label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

// Dòng phụ cạnh giá, đổi theo trạng thái: "12 lượt lưu · còn 18 ngày", "gửi 2 giờ trước"…
function subtitle(product: MyProduct): string {
  switch (product.status) {
    case "ACTIVE": {
      const saves = `${product.saveCount} lượt lưu`;
      if (!product.expiresAt) return saves;
      const days = Math.ceil((new Date(product.expiresAt).getTime() - Date.now()) / 86_400_000);
      return `${saves} · ${days > 0 ? `còn ${days} ngày` : "hết hạn hôm nay"}`;
    }
    case "PENDING":
      return `gửi ${timeAgo(product.updatedAt)}`;
    case "DRAFT":
      return `lưu nháp ${timeAgo(product.updatedAt)}`;
    case "SOLD":
      return `bán ngày ${shortDate(product.updatedAt)}`;
    case "EXPIRED":
      return `hết hạn ngày ${shortDate(product.expiresAt ?? product.updatedAt)}`;
    case "CANCELLED":
      return `hủy ngày ${shortDate(product.updatedAt)}`;
    default:
      return shortDate(product.updatedAt);
  }
}

// "08/11/2026" → "08/11"
const shortDate = (date: string) => formatDate(date).slice(0, 5);
