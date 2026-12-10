import { Image } from "expo-image";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { useEffect, useState } from "react";
import { Modal, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BottomSheet } from "@/components/layout/bottom-sheet";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { colors } from "@/constants/colors";
import { parseApiError } from "@/lib/api";
import { categoryPath, type Category } from "@/lib/categories";
import { MAX_IMAGES_FOR_AI, suggestListing, type ListingSuggestion, type LocalImage } from "@/lib/products";

type AiAssistSheetProps = {
  visible: boolean;
  images: LocalImage[];
  categories: Category[] | null;
  onApply: (suggestion: ListingSuggestion) => void; // "Dùng gợi ý"
  onClose: () => void; // "Hủy" / bấm nền tối
};

// Khung trợ lý AI của form Đăng tin: đang xem ảnh (12a) rồi hiện gợi ý (12b).
// <Modal transparent> chứa BottomSheet (khung trượt dùng chung). Modal đóng thì phần bên trong bị gỡ,
// nên mỗi lần mở là một lần gọi AI mới.
export function AiAssistSheet({ visible, onClose, ...rest }: AiAssistSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <SheetBody onClose={onClose} {...rest} />
    </Modal>
  );
}

// Kết quả gắn với lượt gọi (attempt) đã sinh ra nó: lượt hiện tại chưa có kết quả nghĩa là đang chờ.
// Cách này tránh gọi setState ngay trong useEffect (luật lint set-state-in-effect).
type Outcome = { attempt: number; suggestion?: ListingSuggestion; error?: string };

function SheetBody({ images, categories, onApply, onClose }: Omit<AiAssistSheetProps, "visible">) {
  const insets = useSafeAreaInsets();
  const [attempt, setAttempt] = useState(1);
  const [outcome, setOutcome] = useState<Outcome>();
  const done = outcome?.attempt === attempt ? outcome : undefined;

  // Gọi AI mỗi lượt. Bấm Hủy (khung bị gỡ) hoặc Thử lại (lượt mới) thì cờ cancelled bỏ qua kết quả cũ:
  // backend vẫn chạy nốt, app chỉ không dùng kết quả đó nữa.
  useEffect(() => {
    let cancelled = false;
    suggestListing(images)
      .then((suggestion) => {
        if (!cancelled) setOutcome({ attempt, suggestion });
      })
      .catch((err: unknown) => {
        if (!cancelled) setOutcome({ attempt, error: parseApiError(err).message ?? "AI chưa xem được ảnh." });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, images]);

  return (
    <BottomSheet onClose={onClose} className="gap-4 px-5 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
      <View className="items-center">
        <View className="h-[5px] w-11 rounded-full bg-sunken" />
      </View>
      {done?.suggestion ? (
        <Suggestion
          suggestion={done.suggestion}
          categoryLabel={categories ? categoryPath(categories, done.suggestion.categoryId)?.label : undefined}
          onRetry={() => setAttempt((a) => a + 1)}
          onApply={() => onApply(done.suggestion!)}
        />
      ) : done?.error ? (
        <View className="gap-3">
          <AppText variant="heading-m">AI chưa xem được</AppText>
          <AppText className="text-secondary">{done.error}</AppText>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button label="Đóng" variant="secondary" onPress={onClose} />
            </View>
            <View className="flex-1">
              <Button label="Thử lại" onPress={() => setAttempt((a) => a + 1)} />
            </View>
          </View>
        </View>
      ) : (
        <Looking images={images} onCancel={onClose} />
      )}
    </BottomSheet>
  );
}

// 12a: AI đang xem ảnh. Viền cam chạy lần lượt qua các ảnh và 3 chấm, cho thấy app vẫn đang làm việc.
function Looking({ images, onCancel }: { images: LocalImage[]; onCancel: () => void }) {
  const shown = images.slice(0, MAX_IMAGES_FOR_AI);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 600);
    return () => clearInterval(id);
  }, []);

  const note =
    images.length > MAX_IMAGES_FOR_AI
      ? `AI dùng ${MAX_IMAGES_FOR_AI} ảnh đầu, các ảnh sau không gửi.`
      : images.length < MAX_IMAGES_FOR_AI
        ? `Có ${images.length} ảnh, AI dùng ${images.length} ảnh hiện có.`
        : undefined;

  return (
    <View className="gap-3 pt-2">
      <View
        className="h-[72px] w-[72px] items-center justify-center rounded-[20px] border-bold border-strong bg-warning"
        style={{ transform: [{ rotate: "6deg" }] }}
      >
        <SparkleIcon size={38} weight="bold" color={colors.textPrimary} />
      </View>
      <AppText variant="heading-m">AI đang ngắm món đồ…</AppText>
      <AppText className="text-secondary">
        Dùng tối đa {MAX_IMAGES_FOR_AI} ảnh đầu để đoán tiêu đề, danh mục và viết mô tả nháp.
      </AppText>
      <View className="flex-row gap-2.5">
        {shown.map((image, index) => (
          <View
            key={image.uri}
            className={`h-[72px] w-[72px] overflow-hidden rounded-[12px] bg-sunken ${
              tick % shown.length === index ? "border-[3px] border-primary" : "border-bold border-strong"
            }`}
          >
            <Image source={image.uri} contentFit="cover" style={{ width: "100%", height: "100%" }} />
          </View>
        ))}
      </View>
      {note && (
        <AppText variant="body-s" className="text-muted">
          {note}
        </AppText>
      )}
      <View className="flex-row gap-2" accessibilityLabel="Đang chờ AI">
        {[0, 1, 2].map((i) => (
          <View key={i} className={`h-2.5 w-2.5 rounded-full ${tick % 3 === i ? "bg-primary" : "bg-inverse opacity-40"}`} />
        ))}
      </View>
      <Button label="Hủy" variant="ghost" onPress={onCancel} />
    </View>
  );
}

// 12b: gợi ý của AI, xem trước rồi mới điền vào form
function Suggestion(props: {
  suggestion: ListingSuggestion;
  categoryLabel?: string;
  onRetry: () => void;
  onApply: () => void;
}) {
  const { suggestion, categoryLabel, onRetry, onApply } = props;
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-2.5">
        <View
          className="h-10 w-10 items-center justify-center rounded-[12px] border-bold border-strong bg-warning"
          style={{ transform: [{ rotate: "-4deg" }] }}
        >
          <SparkleIcon size={22} weight="bold" color={colors.textPrimary} />
        </View>
        <AppText variant="heading-m">AI gợi ý thế này</AppText>
      </View>
      <SuggestionBox label="Tiêu đề" value={suggestion.title} strong />
      <SuggestionBox label="Danh mục" value={categoryLabel ?? "Chưa đoán được, bạn tự chọn nhé"} strong />
      <SuggestionBox label="Mô tả nháp" value={suggestion.description} />
      <AppText variant="hand-m" className="text-secondary">
        Tình trạng và giá thì bạn tự chọn nhé, AI chỉ nhìn được ảnh thôi.
      </AppText>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button label="Thử lại" variant="secondary" onPress={onRetry} />
        </View>
        <View className="flex-1">
          <Button label="Dùng gợi ý" onPress={onApply} />
        </View>
      </View>
    </View>
  );
}

function SuggestionBox({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className="gap-1 rounded-[12px] border-bold border-strong bg-surface px-3.5 py-3">
      <AppText variant="label-s" className="text-secondary">
        {label}
      </AppText>
      <AppText variant={strong ? "title-s" : "body-m"} numberOfLines={strong ? undefined : 6}>
        {value}
      </AppText>
    </View>
  );
}
