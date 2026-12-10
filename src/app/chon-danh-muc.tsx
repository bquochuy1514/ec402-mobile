import { router, useLocalSearchParams } from "expo-router";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryBrowser } from "@/components/categories/category-browser";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { useApi } from "@/hooks/use-api";
import { categoryPath, getCategories } from "@/lib/categories";
import type { SearchParams } from "@/lib/search-filters";

// Màn Chọn danh mục, mở từ bảng Bộ lọc (dạng "modal", trượt từ dưới lên). Dùng lại giao diện màn 04.
// Nhận nguyên bộ lọc đang chỉnh qua tham số, chọn xong thì trả về bảng lọc kèm categoryId mới.
export default function PickCategoryScreen() {
  const params = useLocalSearchParams<SearchParams>();
  const { data: categories, error, reload } = useApi(getCategories);
  const insets = useSafeAreaInsets();
  const selectedId = params.categoryId ? Number(params.categoryId) : undefined;

  // dismissTo: lùi về bảng Bộ lọc đang mở bên dưới, thay tham số của nó bằng bộ lọc mới
  const pick = (categoryId?: number) =>
    router.dismissTo({
      pathname: "/bo-loc",
      params: { ...params, categoryId: categoryId ? String(categoryId) : undefined },
    });

  // Mở sẵn danh mục gốc chứa danh mục đang chọn
  const initialRootId = categories && selectedId ? categoryPath(categories, selectedId)?.root.id : undefined;

  return (
    <View className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 border-b-bold border-strong px-4 pb-3.5 pt-4">
        <IconButton icon={XIcon} label="Đóng" onPress={() => router.back()} />
        <AppText variant="heading-m" className="flex-1">
          Chọn danh mục
        </AppText>
        {selectedId && <TextButton label="Bỏ chọn" onPress={() => pick(undefined)} />}
      </View>

      {categories ? (
        <CategoryBrowser
          categories={categories}
          initialRootId={initialRootId}
          selectedId={selectedId}
          seeAllLabel={(root) => `Chọn cả ${root.name}`}
          onSelectRoot={(root) => pick(root.id)}
          onSelectChild={(child) => pick(child.id)}
          bottomInset={insets.bottom}
        />
      ) : (
        <View className="gap-3 px-4 pt-4">
          {error ? (
            <>
              <AppText className="text-danger">{error}</AppText>
              <View className="self-start">
                <TextButton label="Thử lại" onPress={reload} />
              </View>
            </>
          ) : (
            <AppText className="text-secondary">Đang tải…</AppText>
          )}
        </View>
      )}
    </View>
  );
}
