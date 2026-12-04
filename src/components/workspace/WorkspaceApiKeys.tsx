import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ApiKeyItem, ApiKeyStatus } from '../../types';
import { ApiKeyFormModal } from './ApiKeyFormModal';
import {
  Key,
  Plus,
  Copy,
  Check,
  Power,
  PowerOff,
  SquarePen,
  ChevronRight,
  Trash2,
  X,
  Search,
  ChevronsLeft,
  ChevronLeft,
  ChevronsRight,
  AlertTriangle
} from 'lucide-react';

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];

const maskSecret = (secret: string): string => {
  if (!secret) return '-';
  if (secret.length <= 14) return secret;
  const prefix = secret.slice(0, 7);
  const suffix = secret.slice(-4);
  return `${prefix}***********${suffix}`;
};

const parseDateMs = (str: string | null | undefined): number => {
  if (!str) return NaN;
  return new Date(str.replace(' ', 'T')).getTime();
};

const formatRelativeTime = (dateStr: string): string => {
  const ms = parseDateMs(dateStr);
  if (!Number.isFinite(ms)) return dateStr || '-';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return '刚刚';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分钟前`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}小时前`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}天前`;
  const diffMonth = Math.floor(diffDay / 30);
  if (diffMonth < 12) return `${diffMonth}个月前`;
  return `${Math.floor(diffMonth / 12)}年前`;
};

const getEffectiveStatus = (item: ApiKeyItem): ApiKeyStatus => {
  if (item.status === 'disabled') return 'disabled';
  if (item.expiredAt) {
    const expMs = parseDateMs(item.expiredAt);
    if (Number.isFinite(expMs) && expMs <= Date.now()) {
      return 'expired';
    }
  }
  if (!item.unlimitedQuota && item.remainQuota <= 0) {
    return 'exhausted';
  }
  return item.status;
};

const matchFilterQuery = (target: string, rawQuery: string, stripSkPrefix = false): boolean => {
  const q = rawQuery.trim();
  if (!q) return true;

  const normalize = (s: string) =>
    stripSkPrefix ? s.toLowerCase().replace(/^sk-/, '') : s.toLowerCase();

  const normalizedTarget = normalize(target);
  const percentCount = (q.match(/%/g) || []).length;

  if (percentCount === 0) {
    return normalizedTarget.includes(normalize(q));
  }

  if (percentCount > 2) return false;
  const coreRaw = q.replace(/%/g, '');
  if (coreRaw.length < 2) return false;

  const core = normalize(coreRaw);
  const startsWild = q.startsWith('%');
  const endsWild = q.endsWith('%');

  if (startsWild && endsWild) return normalizedTarget.includes(core);
  if (startsWild) return normalizedTarget.endsWith(core);
  if (endsWild) return normalizedTarget.startsWith(core);
  return normalizedTarget.includes(core);
};

export const WorkspaceApiKeys: React.FC = () => {
  const { apiKeys, setApiKeys, showToast } = useApp();

  // 筛选状态（仅按名称搜索）
  const [nameFilter, setNameFilter] = useState('');

  // 分页状态
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // 多选批量操作状态
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 行内交互状态
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 创建 / 编辑弹窗
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingKey, setEditingKey] = useState<ApiKeyItem | null>(null);

  // 查看完整密钥弹窗
  const [fullSecretKey, setFullSecretKey] = useState<ApiKeyItem | null>(null);

  // 删除确认弹窗
  const [deleteConfirmKeys, setDeleteConfirmKeys] = useState<ApiKeyItem[] | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !formModalOpen && !fullSecretKey && !deleteConfirmKeys) {
        if (selectedIds.length > 0) setSelectedIds([]);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [formModalOpen, fullSecretKey, deleteConfirmKeys, selectedIds.length]);

  const filteredKeys = useMemo(() => {
    return apiKeys.filter((item) => matchFilterQuery(item.name, nameFilter, false));
  }, [apiKeys, nameFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredKeys.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedKeys = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredKeys.slice(start, start + pageSize);
  }, [filteredKeys, safePage, pageSize]);

  const hasActiveFilter = Boolean(nameFilter.trim());

  const allCurrentPageSelected =
    paginatedKeys.length > 0 && paginatedKeys.every((k) => selectedIds.includes(k.id));

  const selectedKeyObjects = useMemo(() => {
    const idSet = new Set(selectedIds);
    return apiKeys.filter((k) => idSet.has(k.id));
  }, [apiKeys, selectedIds]);

  const handleCopyText = (text: string, toastMsg: string, indicatorId?: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    if (indicatorId) {
      setCopiedId(indicatorId);
      setTimeout(() => setCopiedId((prev) => (prev === indicatorId ? null : prev)), 1800);
    }
    showToast(toastMsg);
  };

  const handleToggleSelectAllPage = () => {
    const pageIds = paginatedKeys.map((k) => k.id);
    if (allCurrentPageSelected) {
      const pageSet = new Set(pageIds);
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const merged = [...prev];
        for (const id of pageIds) {
          if (!merged.includes(id)) merged.push(id);
        }
        return merged;
      });
    }
  };

  const handleToggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleResetFilters = () => {
    setNameFilter('');
    setCurrentPage(1);
  };

  const handleToggleKeyPower = (item: ApiKeyItem) => {
    const effective = getEffectiveStatus(item);
    if (effective === 'enabled') {
      setApiKeys((prev) =>
        prev.map((k) => (k.id === item.id ? { ...k, status: 'disabled' } : k))
      );
      showToast(`已禁用密钥「${item.name}」`);
      return;
    }

    if (effective === 'expired') {
      showToast('该密钥已过期，无法重新启用');
      return;
    }

    if (effective === 'exhausted') {
      showToast('该密钥可用额度已耗尽，无法启用');
      return;
    }

    setApiKeys((prev) => prev.map((k) => (k.id === item.id ? { ...k, status: 'enabled' } : k)));
    showToast(`已启用密钥「${item.name}」`);
  };

  const handleOpenCreateModal = () => {
    setFormMode('create');
    setEditingKey(null);
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (item: ApiKeyItem) => {
    setFormMode('edit');
    setEditingKey(item);
    setFormModalOpen(true);
  };

  const handleSaveCreate = (newKeys: ApiKeyItem[]) => {
    setApiKeys((prev) => [...newKeys, ...prev]);
    setFormModalOpen(false);
    setCurrentPage(1);
    showToast(`API 密钥「${newKeys[0].name}」创建成功`);
  };

  const handleSaveEdit = (updatedKey: ApiKeyItem) => {
    setApiKeys((prev) => prev.map((k) => (k.id === updatedKey.id ? updatedKey : k)));
    setFormModalOpen(false);
    showToast(`已更新 API 密钥「${updatedKey.name}」`);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmKeys || deleteConfirmKeys.length === 0) return;
    const delIds = new Set(deleteConfirmKeys.map((k) => k.id));
    setApiKeys((prev) => prev.filter((k) => !delIds.has(k.id)));
    setSelectedIds((prev) => prev.filter((id) => !delIds.has(id)));
    showToast(
      deleteConfirmKeys.length === 1
        ? `已永久删除密钥「${deleteConfirmKeys[0].name}」`
        : `已永久删除选中的 ${deleteConfirmKeys.length} 个 API 密钥`
    );
    setDeleteConfirmKeys(null);
  };

  const handleBatchCopy = () => {
    const selectedSet = new Set(selectedIds);
    const chosen = apiKeys.filter((k) => selectedSet.has(k.id));
    if (chosen.length === 0) return;
    const payload = chosen.map((k) => `${k.name}\t${k.keySecret}`).join('\n');
    handleCopyText(payload, `已复制 ${chosen.length} 个 API 密钥`);
  };

  const renderStatusBadge = (status: ApiKeyStatus) => {
    if (status === 'enabled') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[#166534] font-medium whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
          <span>已启用</span>
        </span>
      );
    }
    if (status === 'disabled') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[#888888] font-medium whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#CCCCCC]" />
          <span>已禁用</span>
        </span>
      );
    }
    if (status === 'expired') {
      return (
        <span className="inline-flex items-center gap-1.5 text-[#991B1B] font-medium whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-[#991B1B]" />
          <span>已过期</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-[#92400E] font-medium whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />
        <span>已耗尽</span>
      </span>
    );
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-[#1A1A1A]">
      {/* ================= 顶部标题与主操作栏 ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAEAEA]">
        <div>
          <h2 className="text-xl font-semibold text-[#1A1A1A] tracking-tight flex items-center gap-2.5">
            <Key className="w-5 h-5 text-[#333333]" />
            <span>API密钥</span>
          </h2>
          <p className="text-xs text-[#666666] mt-1">
            创建并管理用于程序或客户端调用平台大模型的 API 密钥凭证，支持一键复制与启停控制
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="px-4 py-2 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>创建 API 密钥</span>
        </button>
      </div>

      {/* ================= 搜索栏（仅保留按名称搜索） ================= */}
      <div className="bg-white border border-[#EAEAEA] rounded-md p-4 flex items-center">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={nameFilter}
            onChange={(e) => {
              setNameFilter(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="按名称搜索..."
            className="h-8 w-full pl-8 pr-3 rounded-md bg-white border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
          />
        </div>
      </div>

      {/* ================= 数据列表（黑白灰极简表格） ================= */}
      <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAEAEA] bg-[#F8F9FA] text-xs font-semibold text-[#333333]">
                <th className="py-3.5 pl-4 pr-2 w-10">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={allCurrentPageSelected}
                    aria-label="全选当前页密钥"
                    onClick={handleToggleSelectAllPage}
                    className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition cursor-pointer ${
                      allCurrentPageSelected
                        ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                        : 'border-[#CCCCCC] bg-white hover:border-[#666666]'
                    }`}
                  >
                    {allCurrentPageSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </button>
                </th>
                <th className="py-3.5 px-4 whitespace-nowrap">名称</th>
                <th className="py-3.5 px-4 whitespace-nowrap">状态</th>
                <th className="py-3.5 px-4 whitespace-nowrap">API 密钥</th>
                <th className="py-3.5 px-4 whitespace-nowrap">时间</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap w-[124px]">操作</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F2F2F2] text-xs text-[#333333]">
              {paginatedKeys.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 px-6 text-center">
                    <p className="text-sm font-medium text-[#333333]">
                      {hasActiveFilter ? '未找到符合筛选条件的 API 密钥' : '暂无 API 密钥'}
                    </p>
                    <p className="text-xs text-[#888888] mt-1.5">
                      {hasActiveFilter
                        ? '可尝试调整筛选关键词或点击下方按钮重置条件'
                        : '点击右上角「创建 API 密钥」生成程序或客户端调用所需的凭证'}
                    </p>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-4 px-3.5 py-1.5 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#333333] font-medium transition cursor-pointer"
                      >
                        清除筛选条件
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedKeys.map((item) => {
                  const effectiveStatus = getEffectiveStatus(item);
                  const isEnabled = effectiveStatus === 'enabled';
                  const isSelected = selectedIds.includes(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-[#F5F5F5]'
                          : isEnabled
                            ? 'hover:bg-[#FAFAFA]'
                            : 'bg-[#FAFAFA]/70 text-[#888888]'
                      }`}
                    >
                      {/* 复选框 */}
                      <td className="py-3.5 pl-4 pr-2 align-middle">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          aria-label={`选择 ${item.name}`}
                          onClick={() => handleToggleSelectRow(item.id)}
                          className={`w-4 h-4 rounded-[3px] border flex items-center justify-center transition cursor-pointer ${
                            isSelected
                              ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
                              : 'border-[#CCCCCC] bg-white hover:border-[#666666]'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </button>
                      </td>

                      {/* 名称 */}
                      <td className="py-3.5 px-4 align-middle">
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            isEnabled ? 'text-[#1A1A1A]' : 'text-[#888888]'
                          }`}
                        >
                          {item.name}
                        </span>
                      </td>

                      {/* 状态 */}
                      <td className="py-3.5 px-4 align-middle">
                        {renderStatusBadge(effectiveStatus)}
                      </td>

                      {/* API 密钥 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setFullSecretKey(item)}
                            title="点击查看完整 API 密钥"
                            className={`font-mono text-xs hover:underline cursor-pointer ${
                              isEnabled ? 'text-[#333333]' : 'text-[#888888]'
                            }`}
                          >
                            {maskSecret(item.keySecret)}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                item.keySecret,
                                `已复制「${item.name}」的完整 API 密钥`,
                                item.id
                              )
                            }
                            title="复制完整 API 密钥"
                            className="p-1 rounded-md text-[#666666] hover:text-[#1A1A1A] hover:bg-[#F0F0F0] transition cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-[#166534]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 时间 */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="text-[11px] text-[#888888] space-y-0.5 tabular-nums whitespace-nowrap">
                          <div title={`创建时间：${item.createdAt}`}>
                            <span>创建</span>
                            <span className="ml-2 text-[#555555]">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </div>
                          <div title={`最后使用：${item.lastUsedAt}`}>
                            <span>使用</span>
                            <span className="ml-2 text-[#555555]">
                              {formatRelativeTime(item.lastUsedAt)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 操作 */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {/* 电源图标：禁用 / 启用 */}
                          <button
                            type="button"
                            onClick={() => handleToggleKeyPower(item)}
                            title={isEnabled ? '禁用' : '启用'}
                            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                              isEnabled
                                ? 'text-[#991B1B] hover:bg-[#FEF2F2]'
                                : 'text-[#166534] hover:bg-[#F0FDF4]'
                            }`}
                          >
                            {isEnabled ? (
                              <PowerOff className="w-3.5 h-3.5" />
                            ) : (
                              <Power className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* 编辑名称 */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(item)}
                            title="编辑名称"
                            className="p-1.5 rounded-md text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F0F0F0] transition-colors cursor-pointer"
                          >
                            <SquarePen className="w-3.5 h-3.5" />
                          </button>

                          {/* 删除 */}
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmKeys([item])}
                            title="删除"
                            className="p-1.5 rounded-md text-[#991B1B] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏（内嵌于表格容器底部，与工作台其他列表一致） */}
        <div className="px-4 py-3 border-t border-[#EAEAEA] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#666666]">
          <span className="tabular-nums">共 {filteredKeys.length} 条记录</span>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>每页</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="每页行数"
                className="h-7 px-2 rounded-md bg-white border border-[#E0E0E0] text-xs font-mono tabular-nums text-[#1A1A1A] outline-none focus:border-[#1A1A1A] cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span>条</span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(1)}
                aria-label="第一页"
                className="w-7 h-7 rounded-md border border-[#EAEAEA] bg-white flex items-center justify-center text-[#555555] hover:bg-[#F5F5F5] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="上一页"
                className="w-7 h-7 rounded-md border border-[#EAEAEA] bg-white flex items-center justify-center text-[#555555] hover:bg-[#F5F5F5] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(Math.max(0, safePage - 3), Math.min(totalPages, safePage + 2))
                .map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded-md border text-xs font-mono tabular-nums font-medium transition cursor-pointer ${
                      pageNum === safePage
                        ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                        : 'bg-white text-[#555555] border-[#EAEAEA] hover:bg-[#F5F5F5]'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="下一页"
                className="w-7 h-7 rounded-md border border-[#EAEAEA] bg-white flex items-center justify-center text-[#555555] hover:bg-[#F5F5F5] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                aria-label="最后一页"
                className="w-7 h-7 rounded-md border border-[#EAEAEA] bg-white flex items-center justify-center text-[#555555] hover:bg-[#F5F5F5] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 底部悬浮批量操作栏 ================= */}
      {selectedKeyObjects.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-md bg-white border border-[#1A1A1A]/15 shadow-xl flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            title="清除选择 (Esc)"
            className="w-6 h-6 rounded-md hover:bg-[#F5F5F5] flex items-center justify-center text-[#666666] hover:text-[#1A1A1A] transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <span className="text-[#555555] font-medium tabular-nums whitespace-nowrap">
            已选 <strong className="text-[#1A1A1A]">{selectedKeyObjects.length}</strong> 项
          </span>
          <span className="w-px h-4 bg-[#EAEAEA]" />
          <button
            type="button"
            onClick={handleBatchCopy}
            className="h-7 px-3 rounded-md bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#1A1A1A] text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>复制所选密钥</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirmKeys(selectedKeyObjects)}
            className="h-7 px-3 rounded-md bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>删除所选密钥</span>
          </button>
        </div>
      )}

      {/* ================= 弹窗 1：创建 / 编辑 API 密钥 ================= */}
      <ApiKeyFormModal
        open={formModalOpen}
        mode={formMode}
        initialKey={editingKey}
        existingCount={apiKeys.length}
        onClose={() => setFormModalOpen(false)}
        onSaveCreate={handleSaveCreate}
        onSaveEdit={handleSaveEdit}
      />

      {/* ================= 弹窗 2：查看完整 API 密钥 ================= */}
      {fullSecretKey && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setFullSecretKey(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-md border border-[#EAEAEA] shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#1A1A1A]">完整 API 密钥</h3>
                <p className="text-xs text-[#666666] mt-0.5">密钥名称：{fullSecretKey.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setFullSecretKey(null)}
                className="p-1 rounded-md text-[#666666] hover:bg-[#F5F5F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] font-mono text-xs text-[#1A1A1A] break-all select-all">
                {fullSecretKey.keySecret}
              </div>
              <p className="text-xs text-[#666666] leading-relaxed">
                请妥善保管密钥，切勿将其发送至公开群聊或代码仓库。如怀疑泄露，请立即禁用或删除。
              </p>
            </div>

            <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFullSecretKey(null)}
                className="h-8 px-4 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#555555] font-medium cursor-pointer"
              >
                关闭
              </button>
              <button
                type="button"
                onClick={() => {
                  handleCopyText(fullSecretKey.keySecret, '已复制完整 API 密钥');
                  setFullSecretKey(null);
                }}
                className="h-8 px-4 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>复制密钥</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 弹窗 3：删除确认弹窗 ================= */}
      {deleteConfirmKeys && deleteConfirmKeys.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmKeys(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-md border border-[#EAEAEA] shadow-xl overflow-hidden"
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-md bg-[#FEF2F2] text-[#991B1B] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#1A1A1A]">
                    {deleteConfirmKeys.length === 1
                      ? '删除 API 密钥'
                      : `删除选定的 ${deleteConfirmKeys.length} 个 API 密钥`}
                  </h3>
                  <p className="text-xs text-[#666666] mt-1 leading-relaxed">
                    删除后无法恢复，正在使用该密钥的程序将立即无法调用。如需暂时停用，可使用行内的「禁用」操作。
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] max-h-32 overflow-y-auto space-y-1.5 text-xs">
                {deleteConfirmKeys.map((k) => (
                  <div key={k.id} className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#1A1A1A] truncate">{k.name}</span>
                    <span className="font-mono text-[11px] text-[#888888] shrink-0">
                      {maskSecret(k.keySecret)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmKeys(null)}
                className="h-8 px-4 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#555555] font-medium cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="h-8 px-4 rounded-md bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
