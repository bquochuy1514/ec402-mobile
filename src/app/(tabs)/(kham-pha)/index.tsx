import { router } from "expo-router";
import { CameraIcon } from "phosphor-react-native/src/icons/Camera";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { MagnifyingGlassIcon } from "phosphor-react-native/src/icons/MagnifyingGlass";
import { MapPinIcon } from "phosphor-react-native/src/icons/MapPin";
import { SlidersHorizontalIcon } from "phosphor-react-native/src/icons/SlidersHorizontal";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ListPickerSheet } from "@/components/listing-form/picker-sheet";
import { AppText } from "@/components/ui/app-text";
import { TextButton } from "@/components/ui/text-button";
import { ListingRow, toRows } from "@/components/listings/listing-row";
import { categoryDisplay } from "@/constants/categories";
import { colors } from "@/constants/colors";
import { shrinkStyle, sinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { getCategories } from "@/lib/categories";
import { shortProvinceName } from "@/lib/format";
import { getProvinces } from "@/lib/locations";
import { getProducts } from "@/lib/products";

// Tỉnh người dùng tự chọn ở dòng "Đang xem quanh": undefined = chưa chọn (theo hồ sơ), null = toàn quốc
type PickedArea = { code: number; name: string } | null | undefined;

// Tab Khám phá (màn 01 trong Figma).
export default function HomeScreen() {
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const categories = useApi(getCategories);

  // Khu vực đang xem: chưa tự chọn thì lấy tỉnh trong hồ sơ (khách / hồ sơ chưa có tỉnh = toàn quốc).
  // Chỉ là state của màn này: tab Khám phá luôn được giữ, nên lựa chọn còn tới khi tắt hẳn app (chốt 2026-12-11).
  // Đăng nhập / đăng xuất mà chưa tự chọn thì tự đổi theo hồ sơ, không cần useEffect.
  const [picked, setPicked] = useState<PickedArea>(undefined);
  const area =
    picked !== undefined
      ? picked
      : user?.provinceCode && user.provinceName
        ? { code: user.provinceCode, name: user.provinceName }
        : null;
  const provinceCode = area?.code;
  // Tham số mang sang màn kết quả: có tỉnh thì kèm provinceCode (hiện thành chip có ✕ ở đó)
  const areaParams = provinceCode ? { provinceCode: String(provinceCode) } : {};

  // Tin mới đăng theo khu vực: đổi tỉnh → hàm fetch mới → useApi tự tải lại
  const fetchLatest = useCallback(
    () => getProducts({ sort: "newest", limit: 10, provinceCode }),
    [provinceCode],
  );
  const listings = useApi(fetchLatest);

  // Khung chọn tỉnh: chỉ tải danh sách tỉnh (kèm phường, khá nặng) khi mở lần đầu
  const [sheetOpen, setSheetOpen] = useState(false);
  const [provincesWanted, setProvincesWanted] = useState(false);
  const fetchProvinces = useCallback(
    () => (provincesWanted ? getProvinces() : Promise.resolve(null)),
    [provincesWanted],
  );
  const provinces = useApi(fetchProvinces);
  const openAreaPicker = () => {
    setProvincesWanted(true);
    setSheetOpen(true);
  };

  // Kéo xuống để tải lại cả danh mục và tin
  const refresh = async () => {
    await Promise.all([categories.reload(), listings.reload()]);
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <ScrollView
        contentContainerClassName="gap-5 pb-6"
        refreshControl={
          <RefreshControl refreshing={listings.refreshing} onRefresh={refresh} tintColor={colors.textSecondary} />
        }
      >
        {/* Logo và nút Hỏi AI */}
        <View className="flex-row items-center justify-between px-4">
          <View>
            <AppText variant="display-xl">fleazo</AppText>
            <AppText variant="hand-m" className="text-accent">
              chợ đồ cũ của sinh viên
            </AppText>
          </View>
          {/* Hỏi AI: mở màn Trợ lý AI (16), khách cũng dùng được */}
          <Pressable onPress={() => router.push("/tro-ly-ai")} accessibilityRole="button" accessibilityLabel="Hỏi AI">
            {({ pressed }) => (
              <View
                className={`flex-row items-center gap-1.5 rounded-full border-bold border-strong py-2 pl-3 pr-3.5 ${
                  pressed ? "bg-sunken" : "bg-surface"
                }`}
                style={shrinkStyle(pressed)}
              >
                <SparkleIcon size={20} weight="bold" color={colors.textPrimary} />
                <AppText variant="label-m">Hỏi AI</AppText>
              </View>
            )}
          </Pressable>
        </View>

        {/* Ô tìm kiếm (chỉ là hình, bấm thì sang màn Tìm kiếm và mở bàn phím) và nút lọc */}
        <View className="flex-row gap-2.5 px-4">
          <Pressable
            className="flex-1"
            onPress={() => router.push({ pathname: "/tim-kiem", params: { focus: "1", ...areaParams } })}
            accessibilityRole="search"
          >
            {({ pressed }) => (
              <View
                className={`h-[52px] flex-row items-center gap-2.5 rounded-[12px] border-bold border-strong px-3.5 ${
                  pressed ? "bg-sunken" : "bg-surface"
                }`}
              >
                <MagnifyingGlassIcon size={20} weight="bold" color={colors.textMuted} />
                <AppText className="text-muted">Tìm giáo trình, quạt, xe đạp…</AppText>
              </View>
            )}
          </Pressable>
          {/* Nút lọc: mở màn kết quả rồi mở luôn bảng Bộ lọc đè lên */}
          <Pressable
            onPress={() => {
              router.push({ pathname: "/tim-kiem", params: areaParams });
              router.push({ pathname: "/bo-loc", params: areaParams });
            }}
            accessibilityRole="button"
            accessibilityLabel="Bộ lọc"
          >
            {({ pressed }) => (
              <View
                className="h-[50px] w-[50px] items-center justify-center rounded-[12px] border-bold border-strong bg-primary"
                style={sinkStyle(pressed)}
              >
                <SlidersHorizontalIcon size={22} weight="bold" color={colors.textOnPrimary} />
              </View>
            )}
          </Pressable>
        </View>

        {/* Đang xem quanh <tỉnh> ›: bấm để đổi tỉnh hoặc xem toàn quốc */}
        <Pressable
          onPress={openAreaPicker}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={area ? `Đang xem quanh ${area.name}, đổi khu vực` : "Đang xem toàn quốc, chọn khu vực"}
          className="-mt-2 self-start px-4"
        >
          {({ pressed }) => (
            <View className="flex-row items-center gap-1.5" style={pressed ? { opacity: 0.6 } : undefined}>
              <MapPinIcon size={16} weight="bold" color={colors.textAccent} />
              <AppText variant="body-s" className="text-secondary">
                {area ? "Đang xem quanh" : "Đang xem"}
              </AppText>
              <AppText variant="label-s">{area ? shortProvinceName(area.name) : "toàn quốc"}</AppText>
              <CaretRightIcon size={14} weight="bold" color={colors.textPrimary} />
            </View>
          )}
        </Pressable>

        {/* Danh mục: hàng ngang cuộn được */}
        <View className="gap-3">
          <SectionHeader title="Danh mục" action="Tất cả" onPress={() => router.push("/danh-muc")} />
          {categories.data ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-4">
              {categories.data.map((category) => {
                const { label, Icon } = categoryDisplay(category.slug, category.name);
                return (
                  // Bấm danh mục: xem tin của danh mục đó
                  <Pressable
                    key={category.id}
                    onPress={() =>
                      router.push({ pathname: "/tim-kiem", params: { categoryId: String(category.id), ...areaParams } })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={category.name}
                  >
                    {({ pressed }) => (
                      <View className="w-[68px] items-center gap-1.5" style={shrinkStyle(pressed)}>
                        <View
                          className={`h-16 w-16 items-center justify-center rounded-lg border-bold border-strong ${
                            pressed ? "bg-sunken" : "bg-surface"
                          }`}
                        >
                          <Icon size={28} weight="bold" color={colors.textPrimary} />
                        </View>
                        <AppText variant="label-s" className="text-center">
                          {label}
                        </AppText>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <LoadState loading={categories.loading} error={categories.error} onRetry={categories.reload} />
          )}
        </View>

        {/* Thẻ giới thiệu trợ lý AI: mở Đăng tin (đầu form có sẵn thẻ trợ lý AI); khách thì mời đăng nhập như nút + */}
        <Pressable
          onPress={() => requireAuth("post", () => router.push("/dang-tin"))}
          accessibilityRole="button"
          accessibilityLabel="Đăng tin với trợ lý AI"
          className="mx-4"
        >
          {({ pressed }) => (
            <View className="flex-row items-center gap-3 rounded-lg border-bold border-strong bg-warning px-4 py-3.5" style={sinkStyle(pressed)}>
              <View className="flex-1 gap-0.5">
                <AppText variant="hand-l" className="text-on-warning">
                  Dọn phòng cuối kỳ?
                </AppText>
                <AppText variant="body-s" className="text-on-warning">
                  Chụp ảnh món đồ, trợ lý AI viết sẵn tiêu đề và mô tả cho bạn.
                </AppText>
              </View>
              <View className="h-[52px] w-[52px] items-center justify-center rounded-full border-bold border-strong bg-surface">
                <CameraIcon size={26} weight="bold" color={colors.textPrimary} />
              </View>
            </View>
          )}
        </Pressable>

        {/* Tin mới đăng: lưới 2 cột */}
        <View className="gap-3">
          <SectionHeader
            title="Tin mới đăng"
            action="Xem tất cả"
            onPress={() => router.push({ pathname: "/tim-kiem", params: { sort: "newest", ...areaParams } })}
          />
          {listings.data ? (
            listings.data.data.length > 0 ? (
              <View className="gap-4 px-4">
                {toRows(listings.data.data).map((row) => (
                  <ListingRow key={row[0].id} row={row} />
                ))}
              </View>
            ) : area ? (
              // Tỉnh này chưa có tin: mời xem toàn quốc
              <View className="flex-row items-center gap-3 px-4">
                <AppText className="flex-1 text-secondary">
                  Quanh {shortProvinceName(area.name)} chưa có tin nào.
                </AppText>
                <TextButton label="Xem toàn quốc" onPress={() => setPicked(null)} />
              </View>
            ) : (
              <AppText className="px-4 text-secondary">Chưa có tin nào. Đăng món đầu tiên nhé!</AppText>
            )
          ) : (
            <LoadState loading={listings.loading} error={listings.error} onRetry={listings.reload} />
          )}
        </View>
      </ScrollView>

      {/* Chọn khu vực: dòng đầu value 0 = toàn quốc */}
      <ListPickerSheet
        visible={sheetOpen}
        title="Chọn khu vực"
        searchLabel="Tìm tỉnh/thành"
        searchPlaceholder="VD: Hồ Chí Minh"
        options={[
          { value: 0, label: "Toàn quốc" },
          ...(provinces.data ?? []).map((p) => ({ value: p.code, label: p.name })),
        ]}
        selected={provinceCode ?? 0}
        onSelect={(code) => {
          const province = provinces.data?.find((p) => p.code === code);
          setPicked(province ? { code: province.code, name: province.name } : null);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

// Tiêu đề mục kèm chữ cam bên phải ("Tất cả", "Xem tất cả")
function SectionHeader({ title, action, onPress }: { title: string; action: string; onPress: () => void }) {
  return (
    <View className="flex-row items-center justify-between px-4">
      <AppText variant="heading-m">{title}</AppText>
      <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button">
        {({ pressed }) => (
          <AppText variant="label-s" className="text-accent" style={pressed ? { opacity: 0.5 } : undefined}>
            {action}
          </AppText>
        )}
      </Pressable>
    </View>
  );
}

// Đang tải thì hiện chữ chờ; lỗi thì hiện lỗi và nút Thử lại
function LoadState({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  if (loading) {
    return <AppText className="px-4 text-secondary">Đang tải…</AppText>;
  }
  return (
    <View className="flex-row items-center gap-3 px-4">
      <AppText className="flex-1 text-danger">{error}</AppText>
      <TextButton label="Thử lại" onPress={onRetry} />
    </View>
  );
}
