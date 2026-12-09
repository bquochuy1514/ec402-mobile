import { CameraIcon } from "phosphor-react-native/src/icons/Camera";
import { MagnifyingGlassIcon } from "phosphor-react-native/src/icons/MagnifyingGlass";
import { SlidersHorizontalIcon } from "phosphor-react-native/src/icons/SlidersHorizontal";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { ListingCard } from "@/components/listings/listing-card";
import { categoryDisplay } from "@/constants/categories";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import { useApi } from "@/hooks/use-api";
import { getCategories } from "@/lib/categories";
import { getProducts } from "@/lib/products";

// Khai báo ngoài component để hàm cố định (useApi yêu cầu)
const fetchLatest = () => getProducts({ sort: "newest", limit: 10 });


// Tab Khám phá (màn 01 trong Figma). Các nút chưa có màn để mở thì tạm chưa bấm được.
export default function HomeScreen() {
  const categories = useApi(getCategories);
  const listings = useApi(fetchLatest);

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
          <View className="flex-row items-center gap-1.5 rounded-full border-bold border-strong bg-surface py-2 pl-3 pr-3.5">
            <SparkleIcon size={20} weight="bold" color={colors.textPrimary} />
            <AppText variant="label-m">Hỏi AI</AppText>
          </View>
        </View>

        {/* Ô tìm kiếm (chỉ là hình, chưa gõ được) và nút lọc */}
        <View className="flex-row gap-2.5 px-4">
          <View className="h-[52px] flex-1 flex-row items-center gap-2.5 rounded-[12px] border-bold border-strong bg-surface px-3.5">
            <MagnifyingGlassIcon size={20} weight="bold" color={colors.textMuted} />
            <AppText className="text-muted">Tìm giáo trình, quạt, xe đạp…</AppText>
          </View>
          <View
            className="h-[50px] w-[50px] items-center justify-center rounded-[12px] border-bold border-strong bg-primary"
            style={hardShadow}
          >
            <SlidersHorizontalIcon size={22} weight="bold" color={colors.textOnPrimary} />
          </View>
        </View>

        {/* Danh mục: hàng ngang cuộn được */}
        <View className="gap-3">
          <SectionHeader title="Danh mục" action="Tất cả" />
          {categories.data ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-4">
              {categories.data.map((category) => {
                const { label, Icon } = categoryDisplay(category.slug, category.name);
                return (
                  <View key={category.id} className="w-[68px] items-center gap-1.5">
                    <View className="h-16 w-16 items-center justify-center rounded-lg border-bold border-strong bg-surface">
                      <Icon size={28} weight="bold" color={colors.textPrimary} />
                    </View>
                    <AppText variant="label-s" className="text-center">
                      {label}
                    </AppText>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <LoadState loading={categories.loading} error={categories.error} onRetry={categories.reload} />
          )}
        </View>

        {/* Thẻ giới thiệu trợ lý AI */}
        <View className="mx-4 flex-row items-center gap-3 rounded-lg border-bold border-strong bg-warning px-4 py-3.5" style={hardShadow}>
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

        {/* Tin mới đăng: lưới 2 cột */}
        <View className="gap-3">
          <SectionHeader title="Tin mới đăng" action="Xem tất cả" />
          {listings.data ? (
            listings.data.data.length > 0 ? (
              <View className="gap-4 px-4">
                {toRows(listings.data.data).map(([left, right]) => (
                  <View key={left.id} className="flex-row gap-[13px]">
                    <ListingCard product={left} />
                    {/* Số tin lẻ: ô trống giữ thẻ cuối ở nửa trái */}
                    {right ? <ListingCard product={right} /> : <View className="flex-1" />}
                  </View>
                ))}
              </View>
            ) : (
              <AppText className="px-4 text-secondary">Chưa có tin nào. Đăng món đầu tiên nhé!</AppText>
            )
          ) : (
            <LoadState loading={listings.loading} error={listings.error} onRetry={listings.reload} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Chia danh sách thành từng hàng 2 thẻ: [a, b, c] → [[a, b], [c]]
function toRows<T>(items: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push([items[i], items[i + 1]]);
  return rows;
}

// Tiêu đề mục kèm chữ cam bên phải ("Tất cả", "Xem tất cả")
function SectionHeader({ title, action }: { title: string; action: string }) {
  return (
    <View className="flex-row items-center justify-between px-4">
      <AppText variant="heading-m">{title}</AppText>
      <AppText variant="label-s" className="text-accent">
        {action}
      </AppText>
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
      <Pressable onPress={onRetry} hitSlop={12} accessibilityRole="button">
        <AppText variant="label-m" className="text-accent">
          Thử lại
        </AppText>
      </Pressable>
    </View>
  );
}
