import { router } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { StorefrontIcon } from "phosphor-react-native/src/icons/Storefront";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Dialog } from "@/components/layout/dialog";
import { openProfileEditor } from "@/components/listing-form/profile-gate-dialog";
import { EmptyState } from "@/components/layout/empty-state";
import { MyListingCard, type MyListingAction } from "@/components/my-listings/my-listing-card";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useReloadOnFocus } from "@/hooks/use-reload-on-focus";
import { parseApiError } from "@/lib/api";
import { getMyMembership } from "@/lib/membership";
import { getMyProducts, STATUS_LABELS, updateProductStatus, type MyProduct, type ProductStatus } from "@/lib/products";

// Thứ tự chip trạng thái theo Figma. "Bị khóa" (admin khóa) chỉ hiện khi có tin.
const STATUS_TABS: ProductStatus[] = ["ACTIVE", "PENDING", "DRAFT", "REJECTED", "SOLD", "EXPIRED", "CANCELLED", "BANNED"];
type Filter = ProductStatus | "ALL";

// Hộp xác nhận đang mở: 29a (đã bán) hoặc 29b (hủy tin)
type Confirm = { kind: "sold" | "cancel"; product: MyProduct } | null;

// Màn Tin của tôi (20, trống: 30b). Tải một lần tối đa 100 tin rồi đếm, lọc theo trạng thái ngay trên máy.
export default function MyListingsScreen() {
  const { user } = useAuth();
  const products = useApi(getMyProducts);
  const membership = useApi(getMyMembership);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [busyId, setBusyId] = useState<number | null>(null); // tin đang gửi thao tác

  // Quay lại màn (vừa đăng tin mới, mua gói…) thì tải lại lặng lẽ
  const { reload: reloadProducts } = products;
  const { reload: reloadMembership } = membership;
  const reloadAll = useCallback(
    (options?: { silent?: boolean }) => {
      reloadProducts(options);
      reloadMembership(options);
    },
    [reloadProducts, reloadMembership],
  );
  useReloadOnFocus(useCallback(() => reloadAll({ silent: true }), [reloadAll]));

  // Đếm số tin mỗi trạng thái cho nhãn chip: { ACTIVE: 1, PENDING: 2, … }
  const counts = useMemo(() => {
    const result: Partial<Record<ProductStatus, number>> = {};
    for (const p of products.data ?? []) result[p.status] = (result[p.status] ?? 0) + 1;
    return result;
  }, [products.data]);
  const all = products.data ?? [];
  const shown = filter === "ALL" ? all : all.filter((p) => p.status === filter);
  const tabs = STATUS_TABS.filter((s) => s !== "BANNED" || counts.BANNED);

  // Đổi trạng thái rồi tải lại danh sách + gói (số chỗ đăng tin thay đổi)
  const changeStatus = async (product: MyProduct, status: "PENDING" | "SOLD" | "CANCELLED") => {
    setBusyId(product.id);
    try {
      await updateProductStatus(product.id, status);
      setConfirm(null);
      reloadAll({ silent: true });
    } catch (err) {
      setConfirm(null);
      const parsed = parseApiError(err);
      // Gửi duyệt bị chặn: hết chỗ đăng tin thì mời nâng gói, hồ sơ thiếu thì mời hoàn thiện
      if (parsed.errorCode === "LISTING_LIMIT_REACHED") {
        Alert.alert("Chưa gửi duyệt được", parsed.message, [
          { text: "Để sau", style: "cancel" },
          { text: "Nâng cấp gói", onPress: () => router.push({ pathname: "/goi-thanh-vien", params: { from: "tai-khoan" } }) },
        ]);
      } else if (parsed.errorCode === "INCOMPLETE_SELLER_PROFILE") {
        Alert.alert("Chưa gửi duyệt được", parsed.message, [
          { text: "Để sau", style: "cancel" },
          { text: "Hoàn thiện hồ sơ", onPress: () => user && openProfileEditor(user) },
        ]);
      } else {
        Alert.alert("Có lỗi xảy ra", parsed.message);
      }
    } finally {
      setBusyId(null);
    }
  };

  const onAction = (action: MyListingAction, product: MyProduct) => {
    if (action === "sold" || action === "cancel") setConfirm({ kind: action, product });
    else if (action === "submit") changeStatus(product, "PENDING");
    // Sửa tin: mở lại form Đăng tin ở chế độ sửa (màn 26)
    else if (action === "edit")
      router.push({ pathname: "/dang-tin", params: { id: String(product.id), from: "tin-cua-toi" } });
    else router.push({ pathname: "/dang-tin", params: { from: "tin-cua-toi" } }); // tin bị từ chối: đăng tin mới
  };

  const plan = membership.data?.plan;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {/* Header: nút quay lại, tiêu đề, dòng gói */}
      <View className="flex-row items-center gap-3 px-4 pb-3.5 pt-2">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
        <View className="flex-1">
          <AppText variant="heading-m">Tin của tôi</AppText>
          {plan && membership.data && (
            <AppText variant="body-s" className="text-secondary">
              Gói {plan.name} · đang dùng {membership.data.activeListingsCount}/{plan.maxActiveListings} chỗ đăng tin
            </AppText>
          )}
        </View>
      </View>

      {products.loading ? (
        <ActivityIndicator className="mt-10" color={colors.textPrimary} />
      ) : products.error ? (
        <View className="items-center gap-3 px-4 pt-10">
          <AppText className="text-center text-secondary">{products.error}</AppText>
          <Button label="Thử lại" variant="secondary" onPress={() => reloadAll()} />
        </View>
      ) : all.length === 0 ? (
        // Màn 30b: chưa đăng tin nào
        <View className="px-4">
          <EmptyState
            icon={StorefrontIcon}
            title="Bạn chưa đăng tin nào"
            message="Chụp vài tấm ảnh món đồ bạn không dùng nữa. AI có thể viết giúp tiêu đề và mô tả."
          >
            <Button label="Đăng tin đầu tiên" onPress={() => router.push({ pathname: "/dang-tin", params: { from: "tin-cua-toi" } })} />
          </EmptyState>
        </View>
      ) : (
        <>
          {/* Chip trạng thái kèm số tin, cuộn ngang */}
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 pb-3.5">
              <FilterChip label={`Tất cả · ${all.length}`} selected={filter === "ALL"} onPress={() => setFilter("ALL")} />
              {tabs.map((status) => (
                <FilterChip
                  key={status}
                  label={counts[status] ? `${STATUS_LABELS[status]} · ${counts[status]}` : STATUS_LABELS[status]}
                  selected={filter === status}
                  onPress={() => setFilter(status)}
                />
              ))}
            </ScrollView>
          </View>

          <FlatList
            data={shown}
            keyExtractor={(item) => String(item.id)}
            contentContainerClassName="gap-3 px-4 pb-10"
            renderItem={({ item }) => (
              <MyListingCard
                product={item}
                busy={busyId === item.id}
                onAction={onAction}
                onOpen={(p) => router.push({ pathname: "/san-pham/[id]", params: { id: String(p.id) } })}
              />
            )}
            ListEmptyComponent={
              <AppText className="pt-8 text-center text-secondary">Không có tin nào ở mục này.</AppText>
            }
            refreshControl={<RefreshControl refreshing={products.refreshing} onRefresh={() => reloadAll()} />}
          />
        </>
      )}

      {/* 29a: Đánh dấu đã bán */}
      <Dialog
        visible={confirm?.kind === "sold"}
        icon={TagIcon}
        rotate="-5deg"
        title="Đánh dấu đã bán?"
        message="Tin sẽ rời khỏi chợ và không mở bán lại được. Chỗ đăng tin của bạn được trả lại để đăng tin khác."
        onClose={() => setConfirm(null)}
      >
        <View className="gap-1">
          <Button
            label="Đánh dấu đã bán"
            loading={busyId !== null}
            onPress={() => confirm && changeStatus(confirm.product, "SOLD")}
          />
          <Button label="Chưa, để sau" variant="ghost" onPress={() => setConfirm(null)} />
        </View>
      </Dialog>

      {/* 29b: Hủy tin */}
      <Dialog
        visible={confirm?.kind === "cancel"}
        icon={XIcon}
        rotate="-5deg"
        title="Hủy tin này?"
        message="Tin sẽ gỡ khỏi chợ và không khôi phục được. Muốn bán lại thì đăng tin mới nhé."
        onClose={() => setConfirm(null)}
      >
        <View className="gap-1">
          <Button
            label="Hủy tin"
            variant="danger"
            loading={busyId !== null}
            onPress={() => confirm && changeStatus(confirm.product, "CANCELLED")}
          />
          <Button label="Giữ lại" variant="ghost" onPress={() => setConfirm(null)} />
        </View>
      </Dialog>
    </SafeAreaView>
  );
}

// Chip lọc trạng thái: đang chọn thì nền mực chữ sáng (giống Chip "selected")
function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 9, bottom: 9 }}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      {({ pressed }) => (
        <View
          className={`rounded-full border-thin border-strong px-3 py-1 ${selected ? "bg-inverse" : "bg-surface"}`}
          style={shrinkStyle(pressed)}
        >
          <AppText variant="label-s" className={selected ? "text-on-success" : "text-primary"}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}
