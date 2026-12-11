import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ZoomableImage } from "@/components/listing-detail/zoomable-image";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { colors } from "@/constants/colors";
import { useApi } from "@/hooks/use-api";
import { getProduct, type ProductImage } from "@/lib/products";

const PHOTO_HEIGHT = 420;

// Màn xem ảnh (màn 06 trong Figma): nền tối, vuốt qua lại, bấm ảnh nhỏ để nhảy tới.
// Mở từ màn chi tiết: /san-pham/12/anh?index=2. Mỗi ảnh phóng to được (ZoomableImage).
export default function ImageViewerScreen() {
  const { id, index } = useLocalSearchParams<{ id: string; index?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Tải lại tin để lấy danh sách ảnh (tham số đường dẫn chỉ nên chứa id, không chứa cả mảng ảnh)
  const fetchProduct = useCallback(() => getProduct(Number(id)), [id]);
  const { data: product } = useApi(fetchProduct);
  const images = product?.images ?? [];

  const [current, setCurrent] = useState(Number(index ?? 0));
  const listRef = useRef<FlatList<ProductImage>>(null);
  // Ảnh đang xem đang phóng to: khóa vuốt ngang của danh sách để một ngón kéo ảnh, không chuyển ảnh
  const [zoomed, setZoomed] = useState(false);

  // Nút ‹ ›, ảnh nhỏ: cuộn danh sách ảnh tới ảnh thứ i
  const goTo = (i: number) => {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setCurrent(i);
    setZoomed(false); // ảnh cũ tự thu về (prop active), mở khóa vuốt
  };

  return (
    <View className="flex-1 bg-inverse" style={{ paddingTop: insets.top + 6, paddingBottom: insets.bottom + 16 }}>
      {/* Nền tối thì chữ giờ, pin trên cùng phải đổi sang màu sáng */}
      <StatusBar style="light" />

      <View className="flex-row items-center justify-between px-4">
        <IconButton icon={XIcon} label="Đóng" onPress={() => router.back()} />
        {images.length > 0 && (
          <View className="rounded-full border-bold border-strong bg-surface px-3.5 py-1.5">
            <AppText variant="hand-m">
              {current + 1} / {images.length}
            </AppText>
          </View>
        )}
        <View className="w-11" />
      </View>

      <View className="flex-1 justify-center">
        {images.length > 0 && (
          <FlatList
            ref={listRef}
            data={images}
            keyExtractor={(image) => String(image.id)}
            horizontal
            pagingEnabled
            scrollEnabled={!zoomed}
            showsHorizontalScrollIndicator={false}
            // Mở thẳng ở ảnh đã bấm; getItemLayout cho FlatList biết mỗi ảnh rộng bao nhiêu để nhảy tới ngay
            initialScrollIndex={Math.min(current, images.length - 1)}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onScroll={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
            scrollEventThrottle={16}
            style={{ flexGrow: 0 }}
            renderItem={({ item, index: i }) => (
              <ZoomableImage
                uri={item.url}
                width={width}
                height={PHOTO_HEIGHT}
                active={i === current}
                onZoomChange={setZoomed}
              />
            )}
          />
        )}

        {current > 0 && (
          <View className="absolute left-3">
            <IconButton icon={CaretLeftIcon} label="Ảnh trước" size={40} onPress={() => goTo(current - 1)} />
          </View>
        )}
        {current < images.length - 1 && (
          <View className="absolute right-3">
            <IconButton icon={CaretRightIcon} label="Ảnh sau" size={40} onPress={() => goTo(current + 1)} />
          </View>
        )}
      </View>

      {/* Hàng ảnh nhỏ: ảnh đang xem viền cam. Nhiều ảnh thì cuộn ngang được. */}
      {images.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="flex-grow-0"
          contentContainerClassName="flex-grow justify-center gap-2.5 px-4"
        >
          {images.map((image, i) => (
            <Pressable
              key={image.id}
              onPress={() => goTo(i)}
              accessibilityRole="button"
              accessibilityLabel={`Ảnh ${i + 1}`}
              className="h-14 w-14 overflow-hidden rounded-md bg-sunken"
              style={
                i === current
                  ? { borderWidth: 3, borderColor: colors.bgPrimary }
                  : { borderWidth: 2, borderColor: colors.textPrimary, opacity: 0.6 }
              }
            >
              <Image source={image.url} contentFit="cover" style={{ width: "100%", height: "100%" }} />
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
