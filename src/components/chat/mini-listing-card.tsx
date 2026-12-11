import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { shrinkStyle } from "@/constants/press";
import { formatPrice } from "@/lib/format";
import { CONDITION_LABELS, coverImage, type Product } from "@/lib/products";

// Thẻ tin nhỏ trong câu trả lời của trợ lý AI (MiniListing trong Figma màn 16): ảnh, tên, giá · tình trạng.
// Bấm để mở trang tin.
export function MiniListingCard({ product }: { product: Product }) {
  const image = coverImage(product);
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/san-pham/[id]", params: { id: String(product.id) } })}
      accessibilityRole="button"
      accessibilityLabel={`${product.title}, ${formatPrice(product.price)}`}
    >
      {({ pressed }) => (
        <View
          className="w-[140px] gap-1.5 rounded-[12px] border-bold border-strong bg-surface p-2.5"
          style={shrinkStyle(pressed)}
        >
          <View className="h-[84px] overflow-hidden rounded-[8px] bg-sunken">
            {image && <Image source={image} contentFit="cover" style={{ width: "100%", height: "100%" }} />}
          </View>
          <AppText variant="label-m" numberOfLines={2} className="h-10">
            {product.title}
          </AppText>
          <View className="flex-row items-baseline gap-1.5">
            <AppText variant="label-m" className="text-accent" numberOfLines={1}>
              {formatPrice(product.price)}
            </AppText>
            <AppText variant="label-s" className="flex-shrink text-muted" numberOfLines={1}>
              · {CONDITION_LABELS[product.condition]}
            </AppText>
          </View>
        </View>
      )}
    </Pressable>
  );
}
