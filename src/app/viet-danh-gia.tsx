import { router, useLocalSearchParams } from "expo-router";
import { ChatCircleDotsIcon } from "phosphor-react-native/src/icons/ChatCircleDots";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatAvatar } from "@/components/chat/chat-avatar";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { parseApiError } from "@/lib/api";
import { getConversations, startChat } from "@/lib/chat";
import { getMyGivenReviews, RATING_LABELS, submitReview, type GivenReview } from "@/lib/reviews";

type Params = { sellerId: string; name: string; avatar?: string };

// Màn Viết đánh giá (22), trượt từ dưới lên. Mở từ trang người bán, header màn chat, màn 23 (Sửa).
// Trước khi hiện form, kiểm tra 2 điều (một lần tải):
// - Đã từng nhắn tin với người bán chưa (backend bắt buộc) → chưa thì mời nhắn trước.
// - Đã đánh giá người này chưa → có thì điền sẵn để sửa (gửi lại sẽ ghi đè bản cũ).
export default function WriteReviewScreen() {
  const params = useLocalSearchParams<Params>();
  const sellerId = Number(params.sellerId);
  const seller = { id: sellerId, fullName: params.name, avatar: params.avatar || null };

  const check = useCallback(async () => {
    const [conversations, given] = await Promise.all([getConversations(), getMyGivenReviews()]);
    const existing = given.find((r) => r.sellerId === sellerId) ?? null;
    // Danh sách hội thoại chỉ gồm cuộc đã có tin nhắn, đúng điều kiện backend
    const eligible = !!existing || conversations.some((c) => c.otherUser.id === sellerId);
    return { eligible, existing };
  }, [sellerId]);
  const status = useApi(check);

  const title = status.data?.existing ? "Sửa đánh giá" : "Đánh giá người bán";

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-3 pt-2">
        <IconButton icon={XIcon} label="Đóng" onPress={() => router.back()} />
        <AppText variant="title-s">{title}</AppText>
      </View>

      {!status.data ? (
        <View className="items-start gap-2 px-4">
          {status.error ? (
            <>
              <AppText className="text-danger">{status.error}</AppText>
              <TextButton label="Thử lại" onPress={() => status.reload()} />
            </>
          ) : (
            <AppText className="text-secondary">Đang tải…</AppText>
          )}
        </View>
      ) : status.data.eligible ? (
        <ReviewForm seller={seller} existing={status.data.existing} />
      ) : (
        <NotEligible seller={seller} />
      )}
    </SafeAreaView>
  );
}

type Seller = { id: number; fullName: string; avatar: string | null };

function ReviewForm({ seller, existing }: { seller: Seller; existing: GivenReview | null }) {
  const insets = useSafeAreaInsets();
  // Giá trị ban đầu lấy từ đánh giá cũ (nếu có); component này chỉ dựng sau khi đã tải xong
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [ratingError, setRatingError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (rating === 0) {
      setRatingError(true);
      return;
    }
    setSubmitting(true);
    try {
      await submitReview(seller.id, rating, comment);
      Alert.alert(existing ? "Đã cập nhật đánh giá" : "Đã gửi đánh giá", "Cảm ơn bạn đã chia sẻ cho cả chợ!", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert("Chưa gửi được đánh giá", parseApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1">
      {/* automaticallyAdjustKeyboardInsets (iOS): bàn phím mở thì tự chừa chỗ, cuộn được tới ô đang gõ */}
      <ScrollView
        contentContainerClassName="gap-4 px-4 pb-6"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View className="items-center gap-3 rounded-[18px] border-bold border-strong bg-surface px-4 py-5" style={hardShadow}>
          <ChatAvatar name={seller.fullName} avatar={seller.avatar} size={60} />
          <AppText variant="heading-m" className="text-center">
            {seller.fullName}
          </AppText>
          <AppText className="text-secondary">Giao dịch với bạn này thế nào?</AppText>

          {/* Bấm sao thứ n để chấm n sao */}
          <View className="flex-row gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => {
                  setRating(n);
                  setRatingError(false);
                }}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={`${n} sao`}
                accessibilityState={{ selected: n === rating }}
              >
                {({ pressed }) => (
                  <View style={shrinkStyle(pressed)}>
                    {n <= rating ? (
                      <StarIcon size={40} weight="fill" color={colors.star} />
                    ) : (
                      <StarIcon size={40} weight="bold" color={colors.starEmpty} />
                    )}
                  </View>
                )}
              </Pressable>
            ))}
          </View>

          {rating > 0 ? (
            // Nhãn vàng viết tay, dán như sticker
            <View
              className="rounded-[8px] border-thin border-strong bg-warning px-3 py-1"
              style={{ transform: [{ rotate: "-2deg" }] }}
            >
              <AppText variant="hand-m" className="text-on-warning">
                {rating} sao · {RATING_LABELS[rating]}
              </AppText>
            </View>
          ) : (
            <AppText variant="body-s" className={ratingError ? "text-danger" : "text-muted"}>
              {ratingError ? "Chọn số sao trước nha" : "Bấm vào sao để chấm"}
            </AppText>
          )}
        </View>

        <TextField
          label="Nhận xét (không bắt buộc)"
          value={comment}
          onChangeText={setComment}
          placeholder="Hẹn đúng giờ, đồ đúng như mô tả, nói chuyện dễ chịu…"
          multiline
          helper="Đánh giá hiện công khai ở trang người bán."
        />

        <View className="flex-row items-start gap-2.5 rounded-md bg-sunken px-3 py-2.5">
          <ClockIcon size={18} weight="bold" color={colors.textPrimary} />
          <AppText variant="body-s" className="flex-1">
            Mỗi người bán bạn chỉ có 1 đánh giá. Viết lại sẽ thay bản cũ.
          </AppText>
        </View>
      </ScrollView>

      <View
        className="border-t-bold border-strong bg-page px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <Button label={existing ? "Cập nhật đánh giá" : "Gửi đánh giá"} loading={submitting} onPress={submit} />
      </View>
    </View>
  );
}

// Chưa từng nhắn tin: backend không cho đánh giá → giải thích và mời nhắn trước
function NotEligible({ seller }: { seller: Seller }) {
  const [opening, setOpening] = useState(false);

  const chat = async () => {
    setOpening(true);
    try {
      // Đóng màn đánh giá trước, rồi mở màn chat
      router.back();
      await startChat(seller);
    } catch (err) {
      Alert.alert("Chưa mở được cuộc trò chuyện", parseApiError(err).message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <View className="px-4">
      <View className="items-center gap-3 rounded-[18px] border-bold border-strong bg-surface px-5 py-6" style={hardShadow}>
        <View
          className="h-[60px] w-[60px] items-center justify-center rounded-[16px] border-bold border-strong bg-primary"
          style={{ transform: [{ rotate: "-4deg" }] }}
        >
          <ChatCircleDotsIcon size={32} weight="bold" color={colors.textOnPrimary} />
        </View>
        <AppText variant="heading-m" className="text-center">
          Nhắn tin trước đã nha
        </AppText>
        <AppText className="text-center text-secondary">
          Bạn cần nhắn tin với {seller.fullName} trước khi đánh giá, để đánh giá trên chợ đến từ người đã thật sự
          liên hệ.
        </AppText>
        <View className="self-stretch">
          <Button label="Nhắn người bán" loading={opening} onPress={chat} />
        </View>
      </View>
    </View>
  );
}
