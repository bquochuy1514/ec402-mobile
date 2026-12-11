import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { MapPinIcon } from "phosphor-react-native/src/icons/MapPin";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChatAvatar } from "@/components/chat/chat-avatar";
import { openProfileEditor } from "@/components/listing-form/profile-gate-dialog";
import { ListingRow, toRows } from "@/components/listings/listing-row";
import { ReviewCard } from "@/components/reviews/review-card";
import { Stars } from "@/components/reviews/stars";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useProductSearch } from "@/hooks/use-product-search";
import { useReloadOnFocus } from "@/hooks/use-reload-on-focus";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { parseApiError } from "@/lib/api";
import { startChat } from "@/lib/chat";
import { formatRating } from "@/lib/format";
import type { Product } from "@/lib/products";
import { getPublicProfile, getSellerReviews, type PublicProfile, type SellerReview } from "@/lib/reviews";

type Tab = "listings" | "reviews";

// Một dòng của danh sách: hàng 2 tin (tab Đang bán) hoặc một đánh giá (tab Đánh giá)
type Row =
  | { type: "listings"; key: string; row: [Product, Product | undefined] }
  | { type: "review"; key: string; review: SellerReview };

// Trang người bán (màn 05, tab Đánh giá: 05b). Đường dẫn /nguoi-dung/12 giống web.
// Nằm ngoài (tabs) như chi tiết tin: mở từ chi tiết tin, màn chat hay tab Tài khoản thì ← đều về đúng chỗ cũ.
export default function SellerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sellerId = Number(id);
  const { user } = useAuth();
  const requireAuth = useRequireAuth();
  const isMe = user?.id === sellerId;

  const fetchProfile = useCallback(() => getPublicProfile(sellerId), [sellerId]);
  const profile = useApi(fetchProfile);
  const listings = useProductSearch(useMemo(() => ({ sellerId, sort: "newest" as const }), [sellerId]));
  const reviews = useSellerReviews(sellerId);
  const [tab, setTab] = useState<Tab>("listings");
  const [openingChat, setOpeningChat] = useState(false);

  // Quay lại từ màn Viết đánh giá: tải lại điểm và danh sách đánh giá
  const { reload: reloadProfile } = profile;
  const { reloadSilent: reloadReviews } = reviews;
  useReloadOnFocus(
    useCallback(() => {
      reloadProfile({ silent: true });
      reloadReviews();
    }, [reloadProfile, reloadReviews]),
  );

  const rows = useMemo<Row[]>(
    () =>
      tab === "listings"
        ? toRows(listings.items).map((row) => ({ type: "listings", key: `p${row[0].id}`, row }))
        : reviews.items.map((review) => ({ type: "review", key: `r${review.id}`, review })),
    [tab, listings.items, reviews.items],
  );

  const backButton = <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />;

  if (!profile.data) {
    return (
      <SafeAreaView edges={["top"]} className="flex-1 bg-page">
        <View className="flex-row items-center gap-3 px-4 pb-3 pt-1">{backButton}</View>
        <View className="items-start gap-2 px-4">
          {profile.error ? (
            <>
              <AppText className="text-danger">{profile.error}</AppText>
              <TextButton label="Thử lại" onPress={() => profile.reload()} />
            </>
          ) : (
            <AppText className="text-secondary">Đang tải…</AppText>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const seller = profile.data;

  const chat = async () => {
    if (openingChat) return;
    setOpeningChat(true);
    try {
      await startChat(seller);
    } catch (err) {
      Alert.alert("Chưa mở được cuộc trò chuyện", parseApiError(err).message);
    } finally {
      setOpeningChat(false);
    }
  };

  const writeReview = () =>
    router.push({
      pathname: "/viet-danh-gia",
      params: { sellerId: String(seller.id), name: seller.fullName, avatar: seller.avatar ?? "" },
    });

  const header = (
    <View className="gap-4 pb-4">
      <ProfileCard
        seller={seller}
        listingCount={listings.total}
        actions={
          isMe ? (
            // Trang của chính mình: không tự nhắn hay tự đánh giá được, thay bằng lối sang Sửa hồ sơ
            <Button label="Sửa hồ sơ" variant="secondary" onPress={() => user && openProfileEditor(user)} />
          ) : (
            <View className="flex-row gap-2.5">
              <View className="flex-[1.4]">
                <Button
                  label={openingChat ? "Đang mở…" : "Nhắn người bán"}
                  onPress={() => requireAuth("chat", chat)}
                />
              </View>
              <View className="flex-1">
                <Button label="Đánh giá" variant="secondary" onPress={() => requireAuth("review", writeReview)} />
              </View>
            </View>
          )
        }
      />

      <TabSwitch
        tab={tab}
        onChange={setTab}
        listingCount={listings.total}
        reviewCount={seller.reviewCount}
      />

      {tab === "reviews" && seller.reviewCount > 0 && (
        // Điểm trung bình (05b)
        <View className="flex-row items-center gap-3">
          <AppText variant="display-xl">{formatRating(seller.avgRating)}</AppText>
          <View className="gap-1">
            <Stars rating={seller.avgRating} size={20} />
            <AppText variant="body-s" className="text-secondary">
              Trung bình từ {seller.reviewCount} lượt đánh giá
            </AppText>
          </View>
        </View>
      )}
    </View>
  );

  const active = tab === "listings" ? listings : reviews;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-3 pt-1">
        {backButton}
        <AppText variant="title-s">Trang người bán</AppText>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerClassName={`px-4 pb-8 ${tab === "listings" ? "gap-4" : "gap-3"}`}
        ListHeaderComponent={header}
        renderItem={({ item }) =>
          item.type === "listings" ? (
            <ListingRow row={item.row} />
          ) : (
            <ReviewCard
              person={item.review.reviewer}
              rating={item.review.rating}
              comment={item.review.comment}
              date={item.review.createdAt}
            />
          )
        }
        onEndReached={active.loadMore}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          active.loading ? (
            <ActivityIndicator color={colors.textPrimary} />
          ) : active.error ? (
            <View className="items-start gap-2">
              <AppText className="text-danger">{active.error}</AppText>
              <TextButton label="Thử lại" onPress={active.reload} />
            </View>
          ) : (
            <AppText variant="hand-m" className="pt-4 text-center text-secondary">
              {tab === "listings" ? "Chưa có món nào đang bán" : "Chưa có đánh giá nào"}
            </AppText>
          )
        }
        ListFooterComponent={active.loadingMore ? <ActivityIndicator color={colors.textPrimary} /> : undefined}
        refreshControl={
          <RefreshControl
            refreshing={profile.refreshing || active.refreshing}
            onRefresh={() => {
              profile.reload({ silent: true });
              active.reload();
            }}
          />
        }
      />
    </SafeAreaView>
  );
}

// Thẻ thông tin người bán: avatar, tên, khu vực, ngày tham gia, số sao, số món đang bán, hàng nút
function ProfileCard({
  seller,
  listingCount,
  actions,
}: {
  seller: PublicProfile;
  listingCount: number;
  actions: ReactNode;
}) {
  const location = [seller.wardName, seller.provinceName].filter(Boolean).join(", ");
  const joined = new Date(seller.createdAt);
  return (
    <View className="gap-4 rounded-[18px] border-bold border-strong bg-surface p-4" style={hardShadow}>
      <View className="flex-row items-center gap-3.5">
        <ChatAvatar name={seller.fullName} avatar={seller.avatar} size={64} />
        <View className="flex-1 gap-1">
          <AppText variant="heading-m" numberOfLines={2}>
            {seller.fullName}
          </AppText>
          {location !== "" && (
            <View className="flex-row items-center gap-1.5">
              <MapPinIcon size={15} weight="bold" color={colors.textSecondary} />
              <AppText variant="body-s" numberOfLines={1} className="flex-shrink text-secondary">
                {location}
              </AppText>
            </View>
          )}
          <View className="flex-row items-center gap-1.5">
            <ClockIcon size={15} weight="bold" color={colors.textSecondary} />
            <AppText variant="body-s" className="text-secondary">
              Tham gia từ {String(joined.getMonth() + 1).padStart(2, "0")}/{joined.getFullYear()}
            </AppText>
          </View>
        </View>
      </View>

      <View className="flex-row items-center gap-4">
        <View className="flex-row items-center gap-1.5">
          <StarIcon size={18} weight="fill" color={colors.textPrimary} />
          <AppText variant="label-m">
            {seller.reviewCount > 0
              ? `${formatRating(seller.avgRating)} · ${seller.reviewCount} đánh giá`
              : "Chưa có đánh giá"}
          </AppText>
        </View>
        <View className="flex-row items-center gap-1.5">
          <TagIcon size={15} weight="bold" color={colors.textSecondary} />
          <AppText variant="body-s" className="text-secondary">
            {listingCount} món đang bán
          </AppText>
        </View>
      </View>

      {actions}
    </View>
  );
}

// Hai tab "Đang bán · 8" / "Đánh giá · 12": tab đang chọn nền mực, chữ sáng
function TabSwitch({
  tab,
  onChange,
  listingCount,
  reviewCount,
}: {
  tab: Tab;
  onChange: (tab: Tab) => void;
  listingCount: number;
  reviewCount: number;
}) {
  const items: { value: Tab; label: string }[] = [
    { value: "listings", label: `Đang bán · ${listingCount}` },
    { value: "reviews", label: `Đánh giá · ${reviewCount}` },
  ];
  return (
    <View className="flex-row gap-1 rounded-[14px] border-bold border-strong bg-sunken p-1">
      {items.map((item) => {
        const selected = item.value === tab;
        return (
          <Pressable
            key={item.value}
            onPress={() => onChange(item.value)}
            className="flex-1"
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            {({ pressed }) => (
              <View
                className={`h-10 items-center justify-center rounded-[10px] ${selected ? "bg-inverse" : ""}`}
                style={!selected && pressed ? { opacity: 0.6 } : undefined}
              >
                <AppText variant="label-m" className={selected ? "text-on-primary" : "text-primary"}>
                  {item.label}
                </AppText>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

// Đánh giá của người bán, chia trang 20 bản (cùng kiểu trả về với useProductSearch)
function useSellerReviews(sellerId: number) {
  const [items, setItems] = useState<SellerReview[]>([]);
  const [page, setPage] = useState(0); // 0 = chưa tải xong trang nào
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Tải lại từ trang 1 (mở màn, kéo xuống, quay về sau khi viết đánh giá)
  const reload = useCallback(
    () =>
      getSellerReviews(sellerId, 1)
        .then((res) => {
          setItems(res.data);
          setPage(1);
          setTotalPages(res.totalPages);
          setError(null);
        })
        .catch((err) => setError(parseApiError(err).message ?? "Không tải được đánh giá.")),
    [sellerId],
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const loadMore = async () => {
    if (page === 0 || page >= totalPages || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await getSellerReviews(sellerId, page + 1);
      setItems((prev) => [...prev, ...res.data.filter((r) => !prev.some((p) => p.id === r.id))]);
      setPage(page + 1);
      setTotalPages(res.totalPages);
    } catch {
      // Lỗi khi tải thêm: cuộn xuống lần nữa sẽ thử lại
    } finally {
      setLoadingMore(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  return {
    items,
    loading: page === 0 && !error,
    error,
    loadingMore,
    refreshing,
    loadMore,
    reload: refresh, // kéo xuống: có vòng xoay
    reloadSilent: reload, // quay lại màn: tải lặng lẽ
  };
}
