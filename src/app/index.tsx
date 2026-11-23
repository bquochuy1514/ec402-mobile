import { useEffect, useState } from "react";
import { View } from "react-native";

import { AppText } from "@/components/app-text";
import { hardShadow } from "@/constants/shadow";
import { api, parseApiError } from "@/lib/api";

type Category = { id: number; name: string };

// Màn thử theme và thử gọi API (sẽ thay bằng trang chủ)
export default function Index() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Gọi API công khai GET /categories khi màn vừa mở, giống useEffect bên web
  useEffect(() => {
    api
      .get<Category[]>("/categories")
      .then((res) => setCategories(res.data))
      .catch((err) => setError(parseApiError(err).message ?? null));
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-page p-6">
      <View
        className="w-full gap-2 rounded-lg border-bold border-strong bg-surface p-5"
        style={hardShadow}
      >
        <AppText variant="display-xl">Display XL</AppText>
        <AppText variant="heading-l" className="text-accent">
          Heading L · Lục theo sạp
        </AppText>
        <AppText variant="title-s">Danh mục từ API:</AppText>
        {error ? (
          <AppText variant="body-s" className="text-danger">
            {error}
          </AppText>
        ) : categories.length === 0 ? (
          <AppText variant="body-s" className="text-muted">
            Đang tải…
          </AppText>
        ) : (
          categories.map((c) => (
            <AppText key={c.id} variant="body-s" className="text-secondary">
              • {c.name}
            </AppText>
          ))
        )}
        <View
          className="mt-2 self-start rounded-md border-bold border-strong bg-primary px-4 py-3"
          style={hardShadow}
        >
          <AppText variant="label-m" className="text-on-primary">
            Nút chính
          </AppText>
        </View>
      </View>
    </View>
  );
}
