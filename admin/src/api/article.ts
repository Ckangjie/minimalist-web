import request from "@/utils/request";

export interface ArticleItem {
  id: number;
  title: string;
  summary: string | null;
  content: string;
  tags: string | null;
  status: "draft" | "published" | "hidden";
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

/** 文章管理列表（全部状态） */
export const listManageArticles = () => {
  return request<ArticleItem[]>(`/api/admin/articles`);
};

/** 新增文章 */
export const createArticle = (data: Partial<ArticleItem>) => {
  return request(`/api/admin/articles`, {
    method: "POST",
    body: data as any
  });
};

/** 编辑文章 */
export const updateArticle = (id: number, data: Partial<ArticleItem>) => {
  return request(`/api/admin/articles/${id}`, {
    method: "PUT",
    body: data as any
  });
};

/** 删除文章 */
export const deleteArticle = (id: number) => {
  return request(`/api/admin/articles/${id}`, {
    method: "DELETE"
  });
};
