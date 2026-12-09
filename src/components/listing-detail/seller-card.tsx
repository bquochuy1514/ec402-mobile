import { Image } from "expo-image";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { GraduationCapIcon } from "phosphor-react-native/src/icons/GraduationCap";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import type { ProductDetail } from "@/lib/products";

// Thẻ người bán ở màn chi tiết: ảnh đại diện, tên, trường, số sao.
// Tạm chưa bấm được: màn hồ sơ người bán (05) chưa làm.
export function SellerCard({ seller }: { seller: ProductDetail["seller"] }) {
  const reviewCount = seller._count?.reviewsReceived;

  return (
    <View className="flex-row items-center gap-3 rounded-lg border-bold border-strong bg-surface p-3.5">
      <View className="h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-full border-bold border-strong bg-sunken">
        {seller.avatar ? (
          <Image source={seller.avatar} contentFit="cover" style={{ width: "100%", height: "100%" }} />
        ) : (
          <AppText variant="heading-m">{initials(seller.fullName)}</AppText>
        )}
      </View>

      <View className="flex-1 gap-[3px]">
        <AppText variant="title-s" numberOfLines={1}>
          {seller.fullName}
        </AppText>
        {seller.university && (
          <View className="flex-row items-center gap-[5px]">
            <GraduationCapIcon size={15} weight="bold" color={colors.textSecondary} />
            <AppText variant="body-s" numberOfLines={1} className="flex-shrink text-secondary">
              {seller.university.name}
            </AppText>
          </View>
        )}
        <View className="flex-row items-center gap-[5px]">
          <StarIcon size={15} weight="bold" color={colors.textAccent} />
          {seller.avgRating > 0 ? (
            <>
              {/* 4.8 → "4,8" theo cách viết số thập phân của Việt Nam */}
              <AppText variant="label-s">{seller.avgRating.toFixed(1).replace(".", ",")}</AppText>
              {reviewCount !== undefined && (
                <AppText variant="body-s" className="text-secondary">
                  · {reviewCount} đánh giá
                </AppText>
              )}
            </>
          ) : (
            <AppText variant="body-s" className="text-secondary">
              Chưa có đánh giá
            </AppText>
          )}
        </View>
      </View>

      <CaretRightIcon size={20} weight="bold" color={colors.textPrimary} />
    </View>
  );
}

// Chữ cái đầu của họ và tên cuối: "Trần Minh Anh" → "TA"
function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}
