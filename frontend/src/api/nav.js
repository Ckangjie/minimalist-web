import request from "@/utils/request";

/**
 * 获取前台自研导航工具分类及条目列表
 * @returns {Promise<Array>} 导航工具分类数组
 */
export const getPublicTools = () => {
  return request("/api/nav/tools");
};
