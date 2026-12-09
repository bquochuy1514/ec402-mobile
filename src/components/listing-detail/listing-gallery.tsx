import { Image } from "expo-image";
import { useState } from "react";
import { FlatList, Pressable, useWindowDimensions, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { PriceTag } from "@/components/ui/price-tag";
import type { ProductImage } from "@/lib/products";

const GALLERY_HEIGHT = 360;

type ListingGalleryProps = {
  images: ProductImage[];
  price: string;
  onOpenImage: (index: number) => void; // bấm vào ảnh: mở màn xem ảnh ở đúng ảnh đó
};

// Ảnh lớn ở đầu màn chi tiết: vuốt ngang qua từng ảnh, nhãn giá góc trái, số đếm "1 / 4" góc phải
export function ListingGallery({ images, price, onOpenImage }: ListingGalleryProps) {
  // Mỗi ảnh rộng đúng bề ngang máy để lật từng trang một
  const { width } = useWindowDimensions();
  const [current, setCurrent] = useState(0);

  return (
    <View className="border-b-bold border-strong bg-sunken" style={{ height: GALLERY_HEIGHT }}>
      <FlatList
        data={images}
        keyExtractor={(image) => String(image.id)}
        horizontal
        pagingEnabled // vuốt là lật trọn một ảnh, không dừng lửng giữa hai ảnh
        showsHorizontalScrollIndicator={false}
        // Đang cuộn tới đâu thì tính ra đang ở ảnh thứ mấy
        onScroll={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => onOpenImage(index)} accessibilityLabel={`Xem ảnh ${index + 1}`}>
            <Image source={item.url} contentFit="cover" style={{ width, height: GALLERY_HEIGHT }} />
          </Pressable>
        )}
      />

      <View className="absolute bottom-6 left-4" pointerEvents="none">
        <PriceTag price={price} size="large" />
      </View>
      {images.length > 1 && (
        <View className="absolute bottom-4 right-4 rounded-full bg-inverse px-2.5 py-1" pointerEvents="none">
          <AppText variant="label-s" className="text-on-success">
            {current + 1} / {images.length}
          </AppText>
        </View>
      )}
    </View>
  );
}
