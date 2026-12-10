import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { CheckIcon } from "phosphor-react-native/src/icons/Check";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { categoryDisplay } from "@/constants/categories";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import type { Category, SubCategory } from "@/lib/categories";

type CategoryBrowserProps = {
  categories: Category[];
  initialRootId?: number; // danh mục gốc mở sẵn, không có thì mở cái đầu tiên
  selectedId?: number; // danh mục đang chọn (màn chọn danh mục của bộ lọc): hiện dấu ✓
  // Chữ của dòng "Xem tất cả · 1.240 món". Không truyền thì ẩn dòng này (màn Đăng tin: chỉ chọn danh mục con)
  seeAllLabel?: (root: Category) => string;
  onSelectRoot?: (root: Category) => void;
  onSelectChild: (child: SubCategory) => void;
  bottomInset?: number; // chừa đáy cho thanh tab / thanh vuốt
};

// Duyệt danh mục 2 cấp (màn 04): cột trái là danh mục gốc, bên phải là danh mục con của gốc đang chọn.
// Dùng ở màn Danh mục (bấm là xem tin) và màn Chọn danh mục của bộ lọc (bấm là chọn).
export function CategoryBrowser({
  categories,
  initialRootId,
  selectedId,
  seeAllLabel,
  onSelectRoot,
  onSelectChild,
  bottomInset = 0,
}: CategoryBrowserProps) {
  const [rootId, setRootId] = useState(initialRootId ?? categories[0]?.id);
  const root = categories.find((c) => c.id === rootId) ?? categories[0];
  if (!root) return null;

  return (
    <View className="flex-1 flex-row">
      {/* Cột trái: danh mục gốc, cuộn dọc */}
      <ScrollView
        className="w-[100px] flex-grow-0 border-r-bold border-strong bg-sunken"
        contentContainerStyle={{ paddingBottom: bottomInset }}
      >
        {categories.map((category) => {
          const { Icon } = categoryDisplay(category.slug, category.name);
          const active = category.id === root.id;
          return (
            <Pressable
              key={category.id}
              onPress={() => setRootId(category.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              {({ pressed }) => (
                <View
                  className={`items-center gap-1.5 px-2 py-3 ${active ? "bg-page" : pressed ? "bg-surface" : ""}`}
                >
                  {/* Gốc đang chọn: vạch cam bên trái */}
                  {active && <View className="absolute bottom-0 left-0 top-0 w-1 bg-primary" />}
                  <Icon size={26} weight="bold" color={colors.textPrimary} />
                  <AppText variant="label-s" className="text-center">
                    {category.name}
                  </AppText>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Bên phải: danh mục con của gốc đang chọn */}
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-2.5 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomInset + 16 }}
      >
        <View className="gap-0.5 pb-1">
          <AppText variant="heading-m">{root.name}</AppText>
          {seeAllLabel && (
            <Pressable onPress={() => onSelectRoot?.(root)} hitSlop={12} accessibilityRole="button">
              {({ pressed }) => (
                <View className="flex-row items-center gap-1" style={pressed ? { opacity: 0.5 } : undefined}>
                  <AppText variant="label-s" className="text-accent">
                    {seeAllLabel(root)}
                  </AppText>
                  {selectedId === root.id ? (
                    <CheckIcon size={14} weight="bold" color={colors.textAccent} />
                  ) : (
                    <CaretRightIcon size={14} weight="bold" color={colors.textAccent} />
                  )}
                </View>
              )}
            </Pressable>
          )}
        </View>

        {root.children.map((child) => {
          const selected = child.id === selectedId;
          return (
            <Pressable key={child.id} onPress={() => onSelectChild(child)} accessibilityRole="button">
              {({ pressed }) => (
                <View
                  className={`flex-row items-center gap-2 rounded-md border-bold px-3.5 py-3.5 ${
                    selected ? "border-strong bg-sunken" : "border-strong"
                  } ${pressed ? "bg-sunken" : selected ? "" : "bg-surface"}`}
                  style={shrinkStyle(pressed)}
                >
                  <AppText className="flex-1">{child.name}</AppText>
                  {selected ? (
                    <CheckIcon size={18} weight="bold" color={colors.textPrimary} />
                  ) : (
                    <CaretRightIcon size={18} weight="bold" color={colors.textPrimary} />
                  )}
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
