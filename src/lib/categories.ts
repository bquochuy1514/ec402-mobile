import { api } from "@/lib/api";

export type SubCategory = {
  id: number;
  name: string;
  slug: string;
  parentId: number;
};

// Danh mục gốc, kèm các danh mục con (tin chỉ gắn vào danh mục con)
export type Category = {
  id: number;
  name: string;
  slug: string;
  productCount: number; // số tin đang hiển thị, cộng từ các danh mục con
  children: SubCategory[];
};

// GET /categories: các danh mục gốc, backend đã xếp danh mục nhiều tin nhất lên trước
export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<Category[]>("/categories");
  return data;
}

// Tìm danh mục theo id (gốc hoặc con), trả về tên để hiện: "Sách & Tài liệu" hoặc "Sách & Tài liệu › Từ điển"
export function categoryPath(categories: Category[], id: number) {
  for (const root of categories) {
    if (root.id === id) return { root, child: undefined, label: root.name };
    const child = root.children.find((c) => c.id === id);
    if (child) return { root, child, label: `${root.name} › ${child.name}` };
  }
}
