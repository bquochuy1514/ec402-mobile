import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { MagnifyingGlassIcon } from "phosphor-react-native/src/icons/MagnifyingGlass";
import { SlidersHorizontalIcon } from "phosphor-react-native/src/icons/SlidersHorizontal";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useMemo, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ListingRow, toRows } from "@/components/listings/listing-row";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { SelectChip } from "@/components/ui/select-chip";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useProductSearch } from "@/hooks/use-product-search";
import { getUniversities } from "@/lib/auth";
import { categoryPath, getCategories } from "@/lib/categories";
import { getProvinces } from "@/lib/locations";
import { CONDITION_LABELS } from "@/lib/products";
import {
  areaLabel,
  priceLabel,
  shortLabel,
  SORT_OPTIONS,
  toProductQuery,
  type SearchParams,
} from "@/lib/search-filters";

// Màn Kết quả tìm kiếm (màn 03), nằm trong Stack của tab Khám phá.
// Bộ lọc nằm trên đường dẫn: /tim-kiem?keyword=…&categoryId=…&condition=…&minPrice=…&maxPrice=…&sort=…
// Đổi bộ lọc = đổi tham số (router.setParams) → useProductSearch thấy bộ lọc mới → tải lại từ trang 1.
// Tham số focus=1: mở bàn phím ngay (bấm ô tìm kiếm ở trang chủ).
export default function SearchScreen() {
  const { focus, ...params } = useLocalSearchParams<SearchParams & { focus?: string }>();
  const query = toProductQuery(params);
  const search = useProductSearch(query);
  const { data: categories } = useApi(getCategories);
  // Tên tỉnh/phường/trường cho chip: chỉ tải khi đang lọc theo chúng (danh sách tỉnh kèm phường khá nặng)
  const hasArea = !!query.provinceCode;
  const hasUniversity = !!query.sellerUniversityId;
  const { data: provinces } = useApi(useCallback(() => (hasArea ? getProvinces() : Promise.resolve(null)), [hasArea]));
  const { data: universities } = useApi(
    useCallback(() => (hasUniversity ? getUniversities() : Promise.resolve(null)), [hasUniversity]),
  );

  // Chữ trong ô tìm kiếm: gõ thì chỉ đổi ô, bấm "Tìm" trên bàn phím mới đưa lên đường dẫn và tải
  const [text, setText] = useState(params.keyword ?? "");
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = () => router.setParams({ keyword: text.trim() || undefined });
  const clear = () => {
    setText("");
    router.setParams({ keyword: undefined });
    inputRef.current?.focus();
  };

  // Chip bộ lọc đang bật; bấm ✕ thì bỏ đúng bộ lọc đó
  const chips: { label: string; remove: Partial<SearchParams> }[] = [];
  if (query.categoryId && categories) {
    const path = categoryPath(categories, query.categoryId);
    if (path) chips.push({ label: path.child?.name ?? path.root.name, remove: { categoryId: undefined } });
  }
  const price = priceLabel(query.minPrice, query.maxPrice);
  if (price) chips.push({ label: price, remove: { minPrice: undefined, maxPrice: undefined } });
  if (query.condition) chips.push({ label: CONDITION_LABELS[query.condition], remove: { condition: undefined } });
  // Khu vực: một chip cho cả tỉnh và phường, bấm ✕ bỏ cả hai
  const province = provinces?.find((p) => p.code === query.provinceCode);
  if (province) {
    const ward = province.wards.find((w) => w.code === query.wardCode);
    chips.push({ label: areaLabel(province.name, ward?.name), remove: { provinceCode: undefined, wardCode: undefined } });
  }
  const university = universities?.find((u) => u.id === query.sellerUniversityId);
  if (university) chips.push({ label: shortLabel(university.name), remove: { universityId: undefined } });

  // Câu dưới hàng chip: "128 món cho “giáo trình”, phù hợp nhất lên trước"
  const sortNote =
    SORT_OPTIONS.find((o) => o.value === query.sort)?.note ??
    (query.keyword ? "phù hợp nhất lên trước" : "mới đăng lên trước"); // backend mặc định khi không gửi sort
  const note = query.keyword ? `cho “${query.keyword}”, ${sortNote}` : sortNote;

  // useMemo: chỉ chia hàng lại khi danh sách tin đổi, không phải mỗi lần vẽ lại
  const rows = useMemo(() => toRows(search.items), [search.items]);

  const openFilters = () => router.push({ pathname: "/bo-loc", params });

  const header = (
    <View className="gap-3.5 pb-3.5">
      {/* Hàng chip: nút Bộ lọc + các bộ lọc đang bật, cuộn ngang */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4">
        <Pressable onPress={openFilters} hitSlop={6} accessibilityRole="button">
          {({ pressed }) => (
            <View
              className="flex-row items-center gap-1.5 rounded-full border-bold border-strong bg-inverse px-3 py-1.5"
              style={shrinkStyle(pressed)}
            >
              <SlidersHorizontalIcon size={16} weight="bold" color={colors.textOnPrimary} />
              <AppText variant="label-s" className="text-on-success">
                {chips.length > 0 ? `Bộ lọc · ${chips.length}` : "Bộ lọc"}
              </AppText>
            </View>
          )}
        </Pressable>
        {chips.map((chip) => (
          <SelectChip key={chip.label} label={chip.label} removable onPress={() => router.setParams(chip.remove)} />
        ))}
      </ScrollView>

      <View className="flex-row flex-wrap items-baseline gap-x-1 px-4">
        <AppText variant="title-s">
          {search.loading ? "Đang tìm…" : `${search.total.toLocaleString("vi-VN")} món`}
        </AppText>
        {!search.loading && (
          <AppText variant="body-s" className="text-secondary">
            {note}
          </AppText>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {/* Thanh trên: nút quay lại + ô tìm kiếm */}
      <View className="flex-row items-center gap-2.5 px-4 pb-3.5 pt-2">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
        <View className="h-12 flex-1 flex-row items-center gap-2.5 rounded-[12px] border-bold border-strong bg-surface pl-3.5 pr-3">
          <MagnifyingGlassIcon size={20} weight="bold" color={colors.textMuted} />
          <TextInput
            ref={inputRef}
            value={text}
            onChangeText={setText}
            onSubmitEditing={submit}
            placeholder="Tìm giáo trình, quạt, xe đạp…"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search" // phím Enter trên bàn phím thành chữ "Tìm"
            autoFocus={focus === "1"}
            className="h-full flex-1 font-vietnam text-[15px] text-primary"
          />
          {text.length > 0 && (
            <Pressable onPress={clear} hitSlop={11} accessibilityRole="button" accessibilityLabel="Xóa chữ">
              <View className="h-[22px] w-[22px] items-center justify-center rounded-full bg-sunken">
                <XIcon size={14} weight="bold" color={colors.textPrimary} />
              </View>
            </Pressable>
          )}
        </View>
      </View>

      {/* FlatList: chỉ vẽ những hàng đang thấy trên màn (khác ScrollView vẽ hết), hợp với danh sách dài.
          Cuộn gần hết (còn nửa màn) thì onEndReached gọi tải trang tiếp. */}
      <FlatList
        data={rows}
        keyExtractor={([left]) => String(left.id)}
        renderItem={({ item }) => (
          <View className="px-4">
            <ListingRow row={item} />
          </View>
        )}
        ListHeaderComponent={header}
        contentContainerClassName="gap-4 pb-6"
        onEndReached={search.loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" // cuộn thì ẩn bàn phím
        refreshControl={
          <RefreshControl refreshing={search.refreshing} onRefresh={search.reload} tintColor={colors.textSecondary} />
        }
        ListFooterComponent={search.loadingMore ? <ActivityIndicator color={colors.textSecondary} /> : undefined}
        ListEmptyComponent={
          search.loading ? undefined : search.error ? (
            <View className="items-start gap-2 px-4">
              <AppText className="text-danger">{search.error}</AppText>
              <TextButton label="Thử lại" onPress={search.reload} />
            </View>
          ) : (
            <View className="items-center gap-2 px-8 pt-8">
              <AppText variant="heading-m" className="text-center">
                Chưa thấy món nào
              </AppText>
              <AppText className="text-center text-secondary">
                Thử từ khóa khác, hoặc nới bộ lọc ra một chút nhé.
              </AppText>
              {chips.length > 0 && (
                <TextButton
                  label="Bỏ hết bộ lọc"
                  onPress={() =>
                    router.setParams({ categoryId: undefined, condition: undefined, minPrice: undefined, maxPrice: undefined })
                  }
                />
              )}
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
