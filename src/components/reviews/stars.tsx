import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { View } from "react-native";

import { colors } from "@/constants/colors";

// Hàng 5 sao chỉ để xem (thẻ đánh giá, điểm trung bình). Sao lẻ (4,6) làm tròn tới sao gần nhất.
export function Stars({ rating, size = 14 }: { rating: number; size?: number }) {
  const filled = Math.round(rating);
  return (
    <View className="flex-row gap-0.5" accessibilityLabel={`${rating} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) =>
        n <= filled ? (
          <StarIcon key={n} size={size} weight="fill" color={colors.star} />
        ) : (
          <StarIcon key={n} size={size} weight="bold" color={colors.starEmpty} />
        ),
      )}
    </View>
  );
}
