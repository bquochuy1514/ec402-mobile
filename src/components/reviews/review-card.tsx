import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { Pressable, View } from "react-native";

import { ChatAvatar } from "@/components/chat/chat-avatar";
import { Stars } from "@/components/reviews/stars";
import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { formatDate } from "@/lib/format";

type ReviewCardProps = {
  person: { fullName: string; avatar: string | null }; // người viết (05b) hoặc người được đánh giá (23)
  rating: number;
  comment: string | null;
  date: string;
  onEdit?: () => void; // có thì hiện nút "Sửa" (màn 23)
};

// Thẻ một đánh giá: avatar, tên, sao, nhận xét, ngày.
// Màn 05b: ngày nằm góc phải. Màn 23: "Viết ngày …" ở dưới cùng nút Sửa.
export function ReviewCard({ person, rating, comment, date, onEdit }: ReviewCardProps) {
  return (
    <View className="gap-2.5 rounded-[14px] border-bold border-strong bg-surface p-3.5">
      <View className="flex-row items-center gap-2.5">
        <ChatAvatar name={person.fullName} avatar={person.avatar} size={34} />
        <View className="flex-1 gap-0.5">
          <AppText variant="title-s" numberOfLines={1}>
            {person.fullName}
          </AppText>
          <Stars rating={rating} />
        </View>
        {!onEdit && (
          <AppText variant="label-s" className="text-muted">
            {formatDate(date)}
          </AppText>
        )}
      </View>

      {comment ? (
        <AppText>{comment}</AppText>
      ) : (
        <AppText className="text-muted">Không để lại lời nhắn.</AppText>
      )}

      {onEdit && (
        <View className="flex-row items-center justify-between">
          <AppText variant="label-s" className="text-muted">
            Viết ngày {formatDate(date)}
          </AppText>
          <Pressable onPress={onEdit} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Sửa đánh giá ${person.fullName}`}>
            {({ pressed }) => (
              <View
                className="flex-row items-center gap-1 rounded-full border-thin border-strong bg-surface px-3 py-1.5"
                style={shrinkStyle(pressed)}
              >
                <PencilSimpleIcon size={14} weight="bold" color={colors.textPrimary} />
                <AppText variant="label-s">Sửa</AppText>
              </View>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}
