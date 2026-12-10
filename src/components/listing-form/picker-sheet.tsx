import { CheckCircleIcon } from "phosphor-react-native/src/icons/CheckCircle";
import { MagnifyingGlassIcon } from "phosphor-react-native/src/icons/MagnifyingGlass";
import { useMemo, useState, type ReactNode } from "react";
import { FlatList, Modal, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { normalizeText } from "@/lib/format";

type SheetFrameProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// Khung chọn trượt từ dưới lên của form Đăng tin (PickerSheet, màn 27a/27b).
// Dùng <Modal> có sẵn của React Native thay vì một route riêng: lựa chọn trả thẳng về state của form,
// không phải truyền qua tham số đường dẫn như bảng Bộ lọc. pageSheet (iOS): thẻ trượt lên, vuốt xuống để đóng.
export function PickerSheetFrame({ visible, title, onClose, children }: SheetFrameProps) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-page">
        <View className="items-center pt-2">
          <View className="h-1 w-10 rounded-full bg-sunken" />
        </View>
        <View className="flex-row items-center justify-between px-4 pb-3 pt-3">
          <AppText variant="heading-m">{title}</AppText>
          <TextButton label="Đóng" onPress={onClose} />
        </View>
        {children}
      </View>
    </Modal>
  );
}

type Option = { value: number; label: string };

type ListPickerSheetProps = {
  visible: boolean;
  title: string;
  searchLabel: string; // nhãn trên ô tìm, ví dụ "Trong TP. Hồ Chí Minh"
  searchPlaceholder: string;
  options: Option[];
  selected?: number;
  onSelect: (value: number) => void;
  onClose: () => void;
};

// Danh sách chọn có ô tìm (màn 27b Chọn phường/xã; dùng cả cho Tỉnh/Thành phố).
// Tìm không dấu: gõ "linh trung" vẫn ra "Phường Linh Trung".
export function ListPickerSheet({
  visible,
  title,
  searchLabel,
  searchPlaceholder,
  options,
  selected,
  onSelect,
  onClose,
}: ListPickerSheetProps) {
  const [query, setQuery] = useState("");
  const insets = useSafeAreaInsets();

  const filtered = useMemo(() => {
    const q = normalizeText(query.trim());
    return q ? options.filter((o) => normalizeText(o.label).includes(q)) : options;
  }, [options, query]);

  const close = () => {
    setQuery("");
    onClose();
  };

  return (
    <PickerSheetFrame visible={visible} title={title} onClose={close}>
      <View className="gap-1 px-4 pb-3">
        <AppText variant="label-s">{searchLabel}</AppText>
        <View className="h-[50px] flex-row items-center gap-2 rounded-md border-thin border-default bg-surface px-4">
          <MagnifyingGlassIcon size={20} weight="bold" color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.textAccent}
            autoCorrect={false}
            clearButtonMode="while-editing"
            className="h-full flex-1 font-vietnam text-[15px] text-primary"
          />
        </View>
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(o) => String(o.value)}
        keyboardShouldPersistTaps="handled" // đang mở bàn phím vẫn bấm chọn được ngay, không phải bấm 2 lần
        contentContainerClassName="gap-2 px-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        ListEmptyComponent={<AppText className="text-secondary">Không thấy “{query}”.</AppText>}
        renderItem={({ item }) => {
          const isSelected = item.value === selected;
          return (
            <Pressable
              onPress={() => {
                setQuery("");
                onSelect(item.value);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
            >
              {({ pressed }) => (
                <View
                  className={`min-h-[48px] flex-row items-center gap-2 rounded-md px-3.5 py-3 ${
                    isSelected ? "border-bold border-strong" : "border-thin border-subtle"
                  } ${pressed ? "bg-sunken" : "bg-surface"}`}
                >
                  <AppText variant={isSelected ? "title-s" : "body-m"} className="flex-1">
                    {item.label}
                  </AppText>
                  {isSelected && <CheckCircleIcon size={22} weight="fill" color={colors.bgPrimary} />}
                </View>
              )}
            </Pressable>
          );
        }}
      />
    </PickerSheetFrame>
  );
}
