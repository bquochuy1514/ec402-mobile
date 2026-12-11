import { router } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { useCallback } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/empty-state";
import { ReviewCard } from "@/components/reviews/review-card";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { useApi } from "@/hooks/use-api";
import { useReloadOnFocus } from "@/hooks/use-reload-on-focus";
import { getMyGivenReviews, type GivenReview } from "@/lib/reviews";

// Màn Đánh giá tôi đã viết (23), mở từ tab Tài khoản. Bấm "Sửa" mở màn Viết đánh giá với nội dung cũ.
export default function MyReviewsScreen() {
  const reviews = useApi(getMyGivenReviews);
  const { reload } = reviews;

  // Sửa xong quay lại thì tải lại lặng lẽ
  useReloadOnFocus(useCallback(() => reload({ silent: true }), [reload]));

  const edit = (review: GivenReview) =>
    router.push({
      pathname: "/viet-danh-gia",
      params: { sellerId: String(review.seller.id), name: review.seller.fullName, avatar: review.seller.avatar ?? "" },
    });

  const list = reviews.data ?? [];

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-3 pt-1">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
        <AppText variant="title-s">Đánh giá tôi đã viết</AppText>
      </View>

      {!reviews.data ? (
        <View className="items-start gap-2 px-4">
          {reviews.error ? (
            <>
              <AppText className="text-danger">{reviews.error}</AppText>
              <TextButton label="Thử lại" onPress={() => reload()} />
            </>
          ) : (
            <AppText className="text-secondary">Đang tải…</AppText>
          )}
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(r) => String(r.id)}
          contentContainerClassName="gap-3 px-4 pb-8"
          ListHeaderComponent={
            list.length > 0 ? (
              <View className="flex-row items-start gap-2.5 rounded-md bg-sunken px-3 py-2.5">
                <PencilSimpleIcon size={18} weight="bold" color={colors.textPrimary} />
                <AppText variant="body-s" className="flex-1">
                  Bạn đã đánh giá {list.length} người bán. Mỗi người chỉ có 1 đánh giá, bấm Sửa để chấm lại.
                </AppText>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (
            <ReviewCard
              person={item.seller}
              rating={item.rating}
              comment={item.comment}
              date={item.updatedAt}
              onEdit={() => edit(item)}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              icon={StarIcon}
              title="Bạn chưa đánh giá ai"
              message="Mua bán xong thì vào trang người bán hoặc màn chat, bấm “Đánh giá” để chấm sao cho bạn ấy nha."
            />
          }
          refreshControl={<RefreshControl refreshing={reviews.refreshing} onRefresh={() => reload()} />}
        />
      )}
    </SafeAreaView>
  );
}
