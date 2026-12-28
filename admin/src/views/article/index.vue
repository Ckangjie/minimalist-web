<template>
  <div class="article-manage">
    <div class="toolbar">
      <el-button type="primary" @click="openCreate">新增文章</el-button>
      <el-button @click="loadList">刷新</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column prop="tags" label="标签" min-width="140" show-overflow-tooltip />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)">{{ statusText(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="viewCount" label="阅读" width="80" />
      <el-table-column label="创建时间" width="170">
        <template #default="{ row }">{{ formatDate(row.createdAt) }}</template>
      </el-table-column>
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? '编辑文章' : '新增文章'"
      width="720px"
      destroy-on-close
    >
      <el-form :model="form" label-width="80px">
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="文章标题" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="form.summary" placeholder="一句话摘要，可空" />
        </el-form-item>
        <el-form-item label="标签">
          <el-input v-model="form.tags" placeholder="逗号分隔，如 Agent,学习笔记" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 180px">
            <el-option label="已发布" value="published" />
            <el-option label="草稿" value="draft" />
            <el-option label="隐藏" value="hidden" />
          </el-select>
        </el-form-item>
        <el-form-item label="正文" required>
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="12"
            placeholder="正文，段落之间空一行"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  listManageArticles,
  createArticle,
  updateArticle,
  deleteArticle,
  type ArticleItem
} from "@/api/article";

const loading = ref(false);
const saving = ref(false);
const list = ref<ArticleItem[]>([]);
const dialogVisible = ref(false);

const form = reactive<{
  id: number | null;
  title: string;
  summary: string;
  tags: string;
  status: ArticleItem["status"];
  content: string;
}>({
  id: null,
  title: "",
  summary: "",
  tags: "",
  status: "published",
  content: ""
});

function statusText(status: string) {
  return { published: "已发布", draft: "草稿", hidden: "隐藏" }[status] ?? status;
}

function statusType(status: string) {
  return { published: "success", draft: "info", hidden: "warning" }[status] ?? "info";
}

function formatDate(value: string) {
  return value ? String(value).slice(0, 16) : "";
}

async function loadList() {
  loading.value = true;
  try {
    list.value = (await listManageArticles()) ?? [];
  } catch {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

function resetForm() {
  form.id = null;
  form.title = "";
  form.summary = "";
  form.tags = "";
  form.status = "published";
  form.content = "";
}

function openCreate() {
  resetForm();
  dialogVisible.value = true;
}

function openEdit(row: ArticleItem) {
  form.id = row.id;
  form.title = row.title;
  form.summary = row.summary ?? "";
  form.tags = row.tags ?? "";
  form.status = row.status;
  form.content = row.content;
  dialogVisible.value = true;
}

async function handleSave() {
  if (!form.title.trim() || !form.content.trim()) {
    ElMessage.warning("标题和正文不能为空");
    return;
  }
  saving.value = true;
  try {
    const payload = {
      title: form.title.trim(),
      summary: form.summary.trim() || null,
      tags: form.tags.trim() || null,
      status: form.status,
      content: form.content.trim()
    } as Partial<ArticleItem>;
    if (form.id) {
      await updateArticle(form.id, payload);
      ElMessage.success("文章更新成功");
    } else {
      await createArticle(payload);
      ElMessage.success("文章创建成功");
    }
    dialogVisible.value = false;
    await loadList();
  } catch {
    // request 封装已提示错误
  } finally {
    saving.value = false;
  }
}

async function handleDelete(row: ArticleItem) {
  try {
    await ElMessageBox.confirm(`确定删除文章「${row.title}」吗？`, "删除确认", {
      type: "warning"
    });
  } catch {
    return;
  }
  try {
    await deleteArticle(row.id);
    ElMessage.success("文章删除成功");
    await loadList();
  } catch {
    // request 封装已提示错误
  }
}

onMounted(loadList);
</script>

<style scoped>
.article-manage {
  padding: 16px;
}

.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}
</style>
