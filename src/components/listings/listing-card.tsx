import { Image } from "expo-image";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Chip } from "@/components/ui/chip";
import { PriceTag } from "@/components/ui/price-tag";
import { shortWardName, timeAgo } from "@/lib/format";
import { CONDITION_LABELS, coverImage, type Product } from "@/lib/products";

// Thẻ tin trong lưới (component "ListingCard" trong Figma):
// ảnh có nhãn giá góc trên phải và chip tình trạng góc dưới trái, tiêu đề 2 dòng, khu vực · thời gian.
// Thẻ không tự đặt bề ngang: màn cha quyết định (lưới 2 cột thì mỗi thẻ flex-1).
export function ListingCard({ product }: { product: Product }) {
  const image = coverImage(product);

  return (
    <View className="flex-1 gap-1 rounded-lg border-bold border-strong bg-surface p-2">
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
      </View>

      <AppText variant="title-s" numberOfLines={2} className="mt-1 min-h-[44px]">
        {product.title}
      </AppText>
      <AppText variant="body-s" numberOfLines={1} className="text-secondary">
        {shortWardName(product.wardName)} · {timeAgo(product.createdAt)}
      </AppText>
    </View>
  );
}
