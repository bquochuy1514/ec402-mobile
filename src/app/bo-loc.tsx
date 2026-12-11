import { router, useLocalSearchParams } from "expo-router";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BottomSheet } from "@/components/layout/bottom-sheet";
import { ListPickerSheet } from "@/components/listing-form/picker-sheet";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { SelectChip } from "@/components/ui/select-chip";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { useApi } from "@/hooks/use-api";
import { getUniversities } from "@/lib/auth";
import { categoryPath, getCategories } from "@/lib/categories";
import { formatShortPrice, shortProvinceName } from "@/lib/format";
import { getProvinces } from "@/lib/locations";
import { CONDITION_LABELS, getProducts, type ProductCondition } from "@/lib/products";
import { FILTER_KEYS, PRICE_PRESETS, SORT_OPTIONS, toProductQuery, type SearchParams } from "@/lib/search-filters";

// Bảng Bộ lọc (màn 03b): khung trượt từ dưới lên, đè lên màn kết quả. Mở dạng "transparentModal".
//
// Bộ lọc đang chỉnh nằm ngay trên tham số của màn này (router.setParams), không dùng useState.
// Nhờ vậy màn Chọn danh mục mở chồng lên được: chọn xong nó trả bộ lọc mới về đây qua tham số.
// Bấm "Xem N món": đưa bộ lọc về màn kết quả (dismissTo), màn kết quả tự tải lại.
export default function FilterScreen() {
  const params = useLocalSearchParams<SearchParams>();
  const query = toProductQuery(params);
  const insets = useSafeAreaInsets();
  const { data: categories } = useApi(getCategories);
  const count = useResultCount(params);
  // Danh sách tỉnh (kèm phường) và trường: tải một lần rồi nhớ tạm (xem lib/locations, lib/auth)
  const { data: provinces } = useApi(getProvinces);
  const { data: universities } = useApi(getUniversities);
  // Khung chọn đang mở (Modal trong màn này, như form Đăng tin)
  const [sheet, setSheet] = useState<"province" | "ward" | "university" | null>(null);

  const province = provinces?.find((p) => p.code === query.provinceCode);
  const ward = province?.wards.find((w) => w.code === query.wardCode);
  const university = universities?.find((u) => u.id === query.sellerUniversityId);

  const set = (patch: Partial<SearchParams>) => router.setParams(patch);
  const reset = () => set(Object.fromEntries(FILTER_KEYS.map((key) => [key, undefined])));
  const apply = () => router.dismissTo({ pathname: "/tim-kiem", params });

  const categoryLabel = query.categoryId && categories ? categoryPath(categories, query.categoryId)?.label : undefined;
  const priceInvalid = !!query.minPrice && !!query.maxPrice && query.minPrice > query.maxPrice;

  return (
    <BottomSheet onClose={() => router.back()} className="max-h-[90%]">
      {/* Thanh kéo nhỏ phía trên: chỉ để trang trí, cho biết đây là khung trượt */}
      <View className="items-center pb-2 pt-2.5">
        <View className="h-[5px] w-11 rounded-full" style={{ backgroundColor: colors.borderDefault }} />
      </View>

      <View className="flex-row items-center justify-between px-4 pb-2">
        <AppText variant="heading-l">Bộ lọc</AppText>
        <TextButton label="Đặt lại" onPress={reset} />
      </View>

      {/* flexShrink: nội dung dài hơn khung thì ScrollView co lại và cuộn, thanh nút dưới vẫn hiện */}
      <ScrollView style={{ flexShrink: 1 }} contentContainerClassName="gap-5 px-4 pb-5 pt-2" keyboardShouldPersistTaps="handled">
        <Section title="Sắp xếp">
          {SORT_OPTIONS.map((option) => (
            <SelectChip
              key={option.value}
              label={option.label}
              // Không có sort trên đường dẫn = "Phù hợp" (mặc định của backend)
              selected={(query.sort ?? "relevance") === option.value}
              onPress={() => set({ sort: option.value === "relevance" ? undefined : option.value })}
            />
          ))}
        </Section>

        <View className="gap-2.5">
          <AppText variant="title-s">Danh mục</AppText>
          <SelectRow
            caption="Đang chọn"
            value={categoryLabel}
            placeholder="Tất cả danh mục"
            // Màn chọn nhận nguyên bộ lọc đang chỉnh, chọn xong trả về kèm categoryId mới
            onPress={() => router.push({ pathname: "/chon-danh-muc", params })}
          />
        </View>

        <View className="gap-2.5">
          <AppText variant="title-s">Khoảng giá</AppText>
          <View className="flex-row items-center gap-2.5">
            <PriceField caption="Từ" value={params.minPrice} onChange={(minPrice) => set({ minPrice })} />
            <AppText className="text-secondary">–</AppText>
            <PriceField caption="Đến" value={params.maxPrice} onChange={(maxPrice) => set({ maxPrice })} />
          </View>
          {priceInvalid && (
            <AppText variant="body-s" className="text-danger">
              Giá &quot;Từ&quot; đang lớn hơn giá &quot;Đến&quot;.
            </AppText>
          )}
          <View className="flex-row flex-wrap gap-2">
            {PRICE_PRESETS.map((max) => {
              const selected = !query.minPrice && query.maxPrice === max;
              return (
                <SelectChip
                  key={max}
                  label={`Dưới ${formatShortPrice(max)}`}
                  selected={selected}
                  // Bấm lại mốc đang chọn thì bỏ
                  onPress={() => set({ minPrice: undefined, maxPrice: selected ? undefined : String(max) })}
                />
              );
            })}
          </View>
        </View>

        <Section title="Tình trạng">
          {(Object.keys(CONDITION_LABELS) as ProductCondition[]).map((condition) => (
            <SelectChip
              key={condition}
              label={CONDITION_LABELS[condition]}
              selected={query.condition === condition}
              onPress={() => set({ condition: query.condition === condition ? undefined : condition })}
            />
          ))}
        </Section>

        <View className="gap-2.5">
          <AppText variant="title-s">Khu vực</AppText>
          <SelectRow
            caption="Tỉnh / Thành phố"
            value={province && shortProvinceName(province.name)}
            placeholder="Tất cả tỉnh/thành"
            onPress={() => setSheet("province")}
          />
          {/* Phường chỉ chọn được sau khi có tỉnh */}
          <SelectRow
            caption="Phường / Xã"
            value={ward?.name}
            placeholder={province ? "Tất cả phường" : "Chọn tỉnh/thành trước"}
            disabled={!province}
            onPress={() => setSheet("ward")}
          />
        </View>

        <View className="gap-2.5">
          <AppText variant="title-s">Người bán học trường</AppText>
          <SelectRow
            caption="Trường"
            value={university?.name}
            placeholder="Tất cả trường"
            onPress={() => setSheet("university")}
          />
        </View>
      </ScrollView>

      <View className="border-t-bold border-strong bg-surface px-4 pt-3" style={{ paddingBottom: insets.bottom + 4 }}>
        <Button label={count === null ? "Xem kết quả" : `Xem ${count.toLocaleString("vi-VN")} món`} onPress={apply} />
      </View>

      {/* Khung chọn có ô tìm (dùng lại của form Đăng tin). Dòng đầu value 0 = "Tất cả" = bỏ lọc */}
      <ListPickerSheet
        visible={sheet === "province"}
        title="Chọn tỉnh/thành"
        searchLabel="Tìm tỉnh/thành"
        searchPlaceholder="VD: Hồ Chí Minh"
        options={[
          { value: 0, label: "Tất cả tỉnh/thành" },
          ...(provinces ?? []).map((p) => ({ value: p.code, label: p.name })),
        ]}
        selected={query.provinceCode ?? 0}
        onSelect={(code) => {
          // Đổi tỉnh thì bỏ phường cũ (phường thuộc tỉnh cũ)
          if (code !== query.provinceCode) set({ provinceCode: code ? String(code) : undefined, wardCode: undefined });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <ListPickerSheet
        visible={sheet === "ward"}
        title="Chọn phường/xã"
        searchLabel={province ? `Trong ${shortProvinceName(province.name)}` : "Tìm phường/xã"}
        searchPlaceholder="VD: Linh Trung"
        options={[
          { value: 0, label: "Tất cả phường" },
          ...(province?.wards ?? []).map((w) => ({ value: w.code, label: w.name })),
        ]}
        selected={query.wardCode ?? 0}
        onSelect={(code) => {
          set({ wardCode: code ? String(code) : undefined });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <ListPickerSheet
        visible={sheet === "university"}
        title="Chọn trường"
        searchLabel="Tìm trường"
        searchPlaceholder="VD: Công nghệ Thông tin"
        options={[
          { value: 0, label: "Tất cả trường" },
          ...(universities ?? []).map((u) => ({ value: u.id, label: u.name })),
        ]}
        selected={query.sellerUniversityId ?? 0}
        onSelect={(id) => {
          set({ universityId: id ? String(id) : undefined });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
    </BottomSheet>
  );
}

// Đếm trước số món khớp bộ lọc đang chỉnh (hiện trên nút "Xem N món").
// Chờ 400ms sau lần đổi cuối mới gọi API (debounce), tránh gọi liên tục khi đang gõ giá.
function useResultCount(params: SearchParams) {
  const key = JSON.stringify(toProductQuery(params));
  const [result, setResult] = useState<{ key: string; total: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      // limit=1: chỉ cần con số tổng, không cần danh sách tin
      getProducts({ ...(JSON.parse(key) as object), limit: 1 })
        .then((res) => {
          if (!cancelled) setResult({ key, total: res.total });
        })
        .catch(() => {});
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [key]);

  return result?.key === key ? result.total : null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2.5">
      <AppText variant="title-s">{title}</AppText>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}

// Ô bấm để mở màn chọn: nhãn nhỏ phía trên, giá trị đang chọn (hoặc chữ mờ khi chưa chọn), mũi tên phải
function SelectRow(props: {
  caption: string;
  value?: string;
  placeholder: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: props.disabled }}
    >
      {({ pressed }) => (
        <View
          className={`flex-row items-center gap-2.5 rounded-md border-thin border-default py-2.5 pl-3.5 pr-3 ${
            pressed ? "bg-sunken" : "bg-surface"
          }`}
          style={props.disabled ? { opacity: 0.5 } : undefined}
        >
          <View className="flex-1 gap-px">
            <AppText variant="body-s" className="text-secondary">
              {props.caption}
            </AppText>
            <AppText variant="label-m" className={props.value ? "text-primary" : "text-muted"}>
              {props.value ?? props.placeholder}
            </AppText>
          </View>
          <CaretRightIcon size={18} weight="bold" color={colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}

// Ô nhập giá: chỉ nhận số, hiện có dấu chấm ngăn hàng nghìn ("500.000")
function PriceField(props: { caption: string; value?: string; onChange: (value: string | undefined) => void }) {
  const [focused, setFocused] = useState(false);
  const display = props.value ? Number(props.value).toLocaleString("vi-VN") : "";

  return (
    <View
      className={`flex-1 gap-px rounded-md bg-surface px-3.5 py-2 ${
        focused ? "border-bold border-strong" : "border-thin border-default"
      }`}
    >
      <AppText variant="body-s" className="text-secondary">
        {props.caption}
      </AppText>
      <View className="flex-row items-center">
        <TextInput
          value={display}
          // Bỏ hết ký tự không phải số (dấu chấm vừa tự thêm), rỗng thì xóa bộ lọc giá
          onChangeText={(text) => props.onChange(text.replace(/\D/g, "") || undefined)}
          placeholder="0"
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="flex-1 py-0 font-vietnam-medium text-[15px] text-primary"
          accessibilityLabel={`Giá ${props.caption.toLowerCase()}`}
        />
        <AppText variant="label-m" className={display ? "text-primary" : "text-muted"}>
          đ
        </AppText>
      </View>
    </View>
  );
}
