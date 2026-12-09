import { api } from "@/lib/api";

export type Category = {
  id: number;
  name: string;
  slug: string;
  productCount: number;
};

// GET /categories: các danh mục gốc, backend đã xếp danh mục nhiều tin nhất lên trước
export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}
