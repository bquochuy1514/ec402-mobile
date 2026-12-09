import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { formatShortPrice } from "@/lib/format";

// Nhãn giá cam dán nghiêng −4°, chữ viết tay (component "PriceTag" trong Figma)
export function PriceTag({ price }: { price: number | string }) {
  return (
    <View
      className="rounded-sm border-bold border-strong bg-primary px-2 py-1"
      style={{ transform: [{ rotate: "-4deg" }] }}
    >
      <AppText variant="hand-m" className="text-on-primary">
        {formatShortPrice(price)}
      </AppText>
    </View>
  );
}
