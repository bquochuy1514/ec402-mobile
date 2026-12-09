import { View } from "react-native";

import { hardShadow } from "@/constants/shadow";
import { AppText } from "@/components/ui/app-text";
import { formatPrice, formatShortPrice } from "@/lib/format";

type PriceTagProps = {
  price: number | string;
  // small: thẻ tin trong lưới, giá ngắn "350k"
  // large: ảnh lớn ở màn chi tiết, giá đầy đủ "350.000đ", có bóng đổ
  size?: "small" | "large";
};

// Nhãn giá cam dán nghiêng −4°, chữ viết tay (component "PriceTag" trong Figma)
export function PriceTag({ price, size = "small" }: PriceTagProps) {
  const large = size === "large";

  return (
    <View
      className={`rounded-sm border-bold border-strong bg-primary py-1 ${large ? "px-3.5" : "px-2"}`}
      style={[{ transform: [{ rotate: "-4deg" }] }, large && hardShadow]}
    >
      <AppText variant={large ? "hand-l" : "hand-m"} className="text-on-primary">
        {large ? formatPrice(price) : formatShortPrice(price)}
      </AppText>
    </View>
  );
}
