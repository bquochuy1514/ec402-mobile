import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { MapPinIcon } from "phosphor-react-native/src/icons/MapPin";
import { ShareNetworkIcon } from "phosphor-react-native/src/icons/ShareNetwork";
import { ShieldCheckIcon } from "phosphor-react-native/src/icons/ShieldCheck";
import { Fragment, useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Share, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ListingGallery } from "@/components/listing-detail/listing-gallery";
import { SellerCard } from "@/components/listing-detail/seller-card";
import { AppText } from "@/components/ui/app-text";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { WEB_URL } from "@/constants/links";
import { shrinkStyle, sinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { parseApiError } from "@/lib/api";
import { startChat } from "@/lib/chat";
import { formatPrice, shortProvinceName, shortWardName, timeAgo } from "@/lib/format";
import { CONDITION_LABELS, getProduct, saveProduct, unsaveProduct, type ProductDetail } from "@/lib/products";

// Màn chi tiết tin (màn 02 trong Figma). Đường dẫn /san-pham/12, giống web Fleazo.
// [id] trong tên thư mục là tham số động, giống app/san-pham/[id]/page.tsx bên Next.js.
//
// key = người đang đăng nhập: vừa đăng nhập (hay đăng xuất) thì React dựng lại màn từ đầu và tải lại tin,
// để "đã lưu chưa" (isSaved) đúng với người đang dùng. Đổi key là cách React "reset" một component.
export default function ProductDetailScreen() {
  const { user } = useAuth();
  return <ProductDetailContent key={user?.id ?? "khach"} />;
}

function ProductDetailContent() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const requireAuth = useRequireAuth();
  const { user } = useAuth();
  const [openingChat, setOpeningChat] = useState(false);

  // Hàm tải phụ thuộc id nên bọc useCallback: id không đổi thì hàm không đổi, useApi không gọi lại
  const fetchProduct = useCallback(() => getProduct(Number(id)), [id]);
  const { data: product, error, loading, reload } = useApi(fetchProduct);

  // Trạng thái lưu do người dùng vừa bấm, đè lên số liệu tải về (null = chưa bấm lần nào).
  // Đổi ngay trên màn rồi mới gọi API ("cập nhật lạc quan"); API lỗi thì trả lại như cũ.
  const [savedOverride, setSavedOverride] = useState<boolean | null>(null);

  // Nút quay lại luôn hiện, kể cả khi đang tải hay bị lỗi
  const backButton = <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />;

  if (!product) {
    return (
      <View className="flex-1 bg-page" style={{ paddingTop: insets.top + 6 }}>
        <View className="px-4">{backButton}</View>
        <View className="mt-6 gap-3 px-4">
          {loading ? (
            <AppText className="text-secondary">Đang tải…</AppText>
          ) : (
            <>
              <AppText className="text-danger">{error}</AppText>
              <View className="self-start">
                <TextButton label="Thử lại" onPress={reload} />
              </View>
            </>
          )}
        </View>
      </View>
    );
  }

  // Mở bảng chia sẻ của máy (Zalo, Messenger, sao chép…) kèm link tin trên web
  const share = () =>
    Share.share({
      message: `${product.title} - ${formatPrice(product.price)}\n${WEB_URL}/san-pham/${product.id}`,
    });

  const saved = savedOverride ?? product.isSaved;
  // Số người lưu: cộng/trừ 1 nếu trạng thái vừa bấm khác với lúc tải về
  const saveCount = product.saveCount + (saved === product.isSaved ? 0 : saved ? 1 : -1);

  const toggleSave = async () => {
    const next = !saved;
    setSavedOverride(next);
    try {
      await (next ? saveProduct(product.id) : unsaveProduct(product.id));
    } catch {
      setSavedOverride(!next); // lỗi (mạng, hoặc tin của chính mình): trả tim về như cũ
    }
  };

  // "Nhắn người bán": tìm (hoặc tạo) cuộc trò chuyện với người bán rồi mở màn chat,
  // kèm id món đồ để tin nhắn đầu tiên gắn thẻ món này
  const chatWithSeller = async () => {
    if (product.seller.id === user?.id) {
      Alert.alert("Tin của bạn", "Đây là tin bạn đăng nên không nhắn cho chính mình được.");
      return;
    }
    if (openingChat) return;
    setOpeningChat(true);
    try {
      await startChat(product.seller, product.id);
    } catch (err) {
      Alert.alert("Chưa mở được cuộc trò chuyện", parseApiError(err).message);
    } finally {
      setOpeningChat(false);
    }
  };

  // Mở màn xem ảnh ở đúng ảnh vừa bấm
  const openImage = (index: number) =>
    router.push({ pathname: "/san-pham/[id]/anh", params: { id: product.id, index } });

  return (
    <View className="flex-1 bg-page">
      <ScrollView contentContainerClassName="gap-5 pb-6">
        {/* Ảnh tràn lên tận mép trên; nút quay lại và chia sẻ nổi phía trên ảnh, chừa Dynamic Island */}
        <View>
          <ListingGallery images={product.images} price={product.price} onOpenImage={openImage} />
          <View
            className="absolute left-4 right-4 flex-row justify-between"
            style={{ top: insets.top + 6 }}
            pointerEvents="box-none" // chỗ trống giữa 2 nút vẫn vuốt ảnh được
          >
            {backButton}
            <IconButton icon={ShareNetworkIcon} label="Chia sẻ tin" onPress={share} />
          </View>
        </View>

        {/* Chip, tiêu đề, thời gian và khu vực */}
        <View className="gap-2.5 px-4">
          <View className="flex-row flex-wrap gap-2">
            <Chip label={CONDITION_LABELS[product.condition]} tone="highlight" />
            <Chip label={product.category.name} />
          </View>
          <AppText variant="heading-l">{product.title}</AppText>
          <View className="flex-row items-center gap-1.5">
            <ClockIcon size={16} weight="bold" color={colors.textSecondary} />
            <AppText variant="body-s" className="text-secondary">
              Đăng {timeAgo(product.createdAt)} ·
            </AppText>
            <MapPinIcon size={16} weight="bold" color={colors.textSecondary} />
            <AppText variant="body-s" numberOfLines={1} className="flex-shrink text-secondary">
              {shortWardName(product.wardName)}, {shortProvinceName(product.provinceName)}
            </AppText>
          </View>
        </View>

        <DetailsTable product={product} saveCount={saveCount} />

        <View className="gap-2 px-4">
          <AppText variant="heading-m">Mô tả</AppText>
          <AppText>{product.description}</AppText>
        </View>

        <View className="px-4">
          {/* Bấm thẻ người bán: mở Trang người bán (màn 05) */}
          <Pressable
            onPress={() => router.push({ pathname: "/nguoi-dung/[id]", params: { id: String(product.seller.id) } })}
            accessibilityRole="button"
            accessibilityLabel={`Xem trang người bán ${product.seller.fullName}`}
          >
            {({ pressed }) => (
              <View style={shrinkStyle(pressed)}>
                <SellerCard seller={product.seller} />
              </View>
            )}
          </Pressable>
        </View>

        {/* Nhắc an toàn khi gặp mặt mua bán */}
        <View className="mx-4 flex-row gap-2.5 rounded-[12px] border-thin border-dashed border-strong px-3.5 py-3">
          <ShieldCheckIcon size={22} weight="bold" color={colors.textPrimary} />
          <AppText variant="body-s" className="flex-1">
            Hẹn gặp ở nơi đông người, xem kỹ đồ rồi mới trả tiền. Fleazo không giữ tiền giúp hai bên.
          </AppText>
        </View>
      </ScrollView>

      {/* Thanh dưới cố định. Hai nút cần tài khoản: là khách thì mở màn Mời đăng nhập */}
      <View
        className="flex-row items-center gap-3 border-t-bold border-strong bg-surface px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom - 4, 12) }}
      >
        <Pressable
          onPress={() => requireAuth("save", toggleSave)}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Bỏ lưu tin" : "Lưu tin"}
          accessibilityState={{ selected: saved }}
        >
          {({ pressed }) => (
            <View
              className={`h-12 w-12 items-center justify-center rounded-md border-bold border-strong ${
                pressed ? "bg-sunken" : "bg-surface"
              }`}
              style={shrinkStyle(pressed)}
            >
              {/* Đã lưu: tim tô kín màu cam */}
              <HeartIcon
                size={22}
                weight={saved ? "fill" : "bold"}
                color={saved ? colors.bgPrimary : colors.textPrimary}
              />
            </View>
          )}
        </Pressable>
        {/* Khách: mời đăng nhập (màn 28); đã đăng nhập: mở màn chat */}
        <Pressable
          onPress={() => requireAuth("chat", chatWithSeller)}
          accessibilityRole="button"
          className="flex-1"
        >
          {({ pressed }) => (
            <View
              className="h-[52px] items-center justify-center rounded-md border-bold border-strong bg-primary"
              style={sinkStyle(pressed)}
            >
              <AppText variant="label-m" className="text-on-primary">
                {openingChat ? "Đang mở…" : "Nhắn người bán"}
              </AppText>
            </View>
          )}
        </Pressable>
      </View>
    </View>
  );
}

// Bảng thông tin: mỗi dòng một nhãn và giá trị, ngăn bằng vạch đứt
function DetailsTable({ product, saveCount }: { product: ProductDetail; saveCount: number }) {
  const { category } = product;
  const rows = [
    { label: "Tình trạng", value: CONDITION_LABELS[product.condition] },
    { label: "Danh mục", value: category.parent ? `${category.parent.name} › ${category.name}` : category.name },
    { label: "Khu vực", value: `${product.wardName}, ${product.provinceName}` },
  ];
  // Chưa ai lưu thì bỏ dòng này
  if (saveCount > 0) {
    rows.push({ label: "Đã có", value: `${saveCount} người lưu tin này` });
  }

  return (
    <View className="mx-4 rounded-lg border-bold border-strong bg-surface px-4 py-1.5">
      {rows.map((row, i) => (
        <Fragment key={row.label}>
          {i > 0 && <DashedDivider />}
          <View className="flex-row gap-3 py-2.5">
            <AppText variant="body-s" className="w-[84px] text-secondary">
              {row.label}
            </AppText>
            <AppText variant="label-m" className="flex-1">
              {row.value}
            </AppText>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

// Vạch đứt nằm ngang. iOS không vẽ được viền đứt chỉ ở một cạnh,
// nên vẽ một khung viền đứt cao 4px rồi cắt, chỉ giữ cạnh trên.
function DashedDivider() {
  return (
    <View className="h-[1.5px] overflow-hidden">
      <View className="h-[4px] border-thin border-dashed border-subtle" />
    </View>
  );
}
