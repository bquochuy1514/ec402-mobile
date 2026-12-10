import { router, useFocusEffect } from "expo-router";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EmptyState } from "@/components/layout/empty-state";
import { ListingRow, toRows } from "@/components/listings/listing-row";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { getSavedProducts, unsaveProduct, type Product } from "@/lib/products";

// Tab Đã lưu (màn 21, trống: 21b). Khách thì mời đăng nhập; đã đăng nhập thì hiện lưới tin đã lưu.
export default function SavedScreen() {
  const { user, isLoading } = useAuth();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {isLoading ? null : user ? (
        // key: đổi tài khoản thì dựng lại danh sách từ đầu, không lẫn tin của người trước
        <SavedList key={user.id} />
      ) : (
        <View className="px-4">
          <Header />
          <EmptyState
            icon={HeartIcon}
            title="Đăng nhập để xem tin đã lưu"
            message="Thấy món ưng thì bấm tim để lưu lại. Cần tài khoản Fleazo để giữ danh sách này nha."
          >
            <Button label="Đăng nhập" onPress={() => router.push("/dang-nhap")} />
            <Button label="Tạo tài khoản mới" variant="secondary" onPress={() => router.push("/dang-ky")} />
          </EmptyState>
        </View>
      )}
    </SafeAreaView>
  );
}

function Header() {
  return (
    <View className="gap-0.5 pb-3.5 pt-2">
      <AppText variant="heading-l">Đã lưu</AppText>
      <AppText variant="hand-m" className="text-secondary">
        Lưu lại đó, lát quay lại xem
      </AppText>
    </View>
  );
}

function SavedList() {
  const saved = useApi(getSavedProducts);
  const { reload } = saved;

  // Mỗi lần quay lại tab (vừa bấm ♥ ở màn chi tiết chẳng hạn): tải lại lặng lẽ.
  // useFocusEffect giống useEffect nhưng chạy mỗi khi màn được hiện ra, không chỉ lần đầu.
  // Lần hiện đầu tiên bỏ qua vì useApi đã tự tải.
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload({ silent: true });
    }, [reload]),
  );

  // Tin vừa bấm bỏ lưu: ẩn ngay khỏi lưới (cập nhật lạc quan), API lỗi thì hiện lại
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const unsave = async (product: Product) => {
    setRemovedIds((ids) => [...ids, product.id]);
    try {
      await unsaveProduct(product.id);
    } catch {
      setRemovedIds((ids) => ids.filter((id) => id !== product.id));
    }
  };

  const products = useMemo(
    () => (saved.data?.data ?? []).map((item) => item.product).filter((p) => !removedIds.includes(p.id)),
    [saved.data, removedIds],
  );
  const rows = useMemo(() => toRows(products), [products]);

  if (!saved.data) {
    return (
      <View className="px-4">
        <Header />
        {saved.error ? (
          <View className="items-start gap-2">
            <AppText className="text-danger">{saved.error}</AppText>
            <TextButton label="Thử lại" onPress={saved.reload} />
          </View>
        ) : (
          <AppText className="text-secondary">Đang tải…</AppText>
        )}
      </View>
    );
  }

  return (
    <FlatList
      data={rows}
      keyExtractor={([left]) => String(left.id)}
      renderItem={({ item }) => <ListingRow row={item} onUnsave={unsave} />}
      contentContainerClassName="gap-4 px-4 pb-6"
      ListHeaderComponent={
        <View className="gap-3.5">
          <Header />
          {products.length > 0 && (
            <View className="flex-row items-center gap-2 rounded-md bg-sunken px-3 py-2">
              <ClockIcon size={16} weight="bold" color={colors.textPrimary} />
              <AppText variant="body-s" className="flex-1">
                {products.length} món còn bán. Món đã bán hay hết hạn sẽ tự rời khỏi đây.
              </AppText>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <EmptyState
          icon={HeartIcon}
          title="Chưa lưu tin nào"
          message="Thấy món ưng thì bấm tim để lưu lại, lúc nào rảnh quay lại xem."
        >
          <Button
            label="Xem tin mới"
            onPress={() => router.push({ pathname: "/tim-kiem", params: { sort: "newest" } })}
          />
        </EmptyState>
      }
      refreshControl={
        <RefreshControl refreshing={saved.refreshing} onRefresh={saved.reload} tintColor={colors.textSecondary} />
      }
    />
  );
}
