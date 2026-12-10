import { Image } from "expo-image";
import { Link } from "expo-router";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Chip } from "@/components/ui/chip";
import { PriceTag } from "@/components/ui/price-tag";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { shortWardName, timeAgo } from "@/lib/format";
import { CONDITION_LABELS, coverImage, type Product } from "@/lib/products";

// Thẻ tin trong lưới (component "ListingCard" trong Figma):
// ảnh có nhãn giá góc trên phải và chip tình trạng góc dưới trái, tiêu đề 2 dòng, khu vực · thời gian.
// Thẻ không tự đặt bề ngang: màn cha quyết định (lưới 2 cột thì mỗi thẻ flex-1).
// Bấm thẻ mở màn chi tiết tin. Link giống <Link> của Next.js; asChild: dùng Pressable bên trong làm nút bấm.
//
// onUnsave (tùy chọn, tab Đã lưu): hiện nút ♥ tô kín ở góc dưới phải ảnh, bấm để bỏ lưu.
export function ListingCard({ product, onUnsave }: { product: Product; onUnsave?: () => void }) {
  const image = coverImage(product);

  return (
    <Link href={{ pathname: "/san-pham/[id]", params: { id: product.id } }} asChild>
      <Pressable accessibilityRole="link" className="flex-1">
        {/* Nhấn thì thẻ co nhẹ lại (xem src/constants/press.ts) */}
        {({ pressed }) => (
          <View
            className="gap-1 rounded-lg border-bold border-strong bg-surface p-2"
            style={shrinkStyle(pressed)}
          >
            <View className="h-[120px] overflow-hidden rounded-md border-bold border-strong bg-sunken">
              {image && (
                // expo-image: tự lưu ảnh vào bộ nhớ đệm, cuộn qua lại không tải lại
                <Image source={image} contentFit="cover" transition={150} style={{ width: "100%", height: "100%" }} />
              )}
              <View className="absolute right-1.5 top-1.5">
                <PriceTag price={product.price} />
              </View>
              <View className="absolute bottom-2 left-2">
                <Chip label={CONDITION_LABELS[product.condition]} tone="highlight" />
              </View>
              {onUnsave && (
                // Pressable lồng trong thẻ: bấm trúng nút thì nút nhận, thẻ không mở tin
                <Pressable
                  onPress={onUnsave}
                  hitSlop={5}
                  accessibilityRole="button"
                  accessibilityLabel="Bỏ lưu tin"
                  className="absolute bottom-1.5 right-1.5"
                >
                  {({ pressed }) => (
                    <View
                      className={`h-[34px] w-[34px] items-center justify-center rounded-full border-bold border-strong ${
                        pressed ? "bg-sunken" : "bg-surface"
                      }`}
                      style={shrinkStyle(pressed)}
                    >
                      <HeartIcon size={18} weight="fill" color={colors.bgPrimary} />
                    </View>
                  )}
                </Pressable>
              )}
            </View>

            <AppText variant="title-s" numberOfLines={2} className="mt-1 min-h-[44px]">
              {product.title}
            </AppText>
            <AppText variant="body-s" numberOfLines={1} className="text-secondary">
              {shortWardName(product.wardName)} · {timeAgo(product.createdAt)}
            </AppText>
          </View>
        )}
      </Pressable>
    </Link>
  );
}
