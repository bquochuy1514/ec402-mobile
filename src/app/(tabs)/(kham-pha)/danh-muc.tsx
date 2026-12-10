import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CategoryBrowser } from "@/components/categories/category-browser";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { useApi } from "@/hooks/use-api";
import { getCategories } from "@/lib/categories";

// Màn Danh mục (màn 04), nằm trong Stack của tab Khám phá nên thanh tab vẫn hiện.
// Bấm "Xem tất cả" hay một danh mục con thì mở màn kết quả, lọc theo danh mục đó.
// Tham số categoryId (tùy chọn): danh mục gốc mở sẵn.
export default function CategoriesScreen() {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const { data: categories, error, reload } = useApi(getCategories);

  const openResults = (categoryId: number) =>
    router.push({ pathname: "/tim-kiem", params: { categoryId: String(categoryId) } });

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 border-b-bold border-strong px-4 pb-3.5 pt-2">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
        <AppText variant="heading-l">Danh mục</AppText>
      </View>

      {categories ? (
        <CategoryBrowser
          categories={categories}
          initialRootId={params.categoryId ? Number(params.categoryId) : undefined}
          seeAllLabel={(root) => `Xem tất cả · ${root.productCount.toLocaleString("vi-VN")} món`}
          onSelectRoot={(root) => openResults(root.id)}
          onSelectChild={(child) => openResults(child.id)}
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
    </SafeAreaView>
  );
}
