import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart as RePieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { useApp } from '../../../context/AppContext';
import { ModelItem, ModelCallRecord, ModelUserConsumption } from '../../../types';
import { ModelEditorView } from './ModelEditorView';
import {
  DIRECTION_LABELS,
  MODALITY_LABELS,
  MODEL_TYPE_LABELS,
  MODEL_TYPE_OPTIONS,
  formatModelContextWindow,
  formatTokenCount,
  inferModelType,
  normalizeVendorDisplay,
  renderUnitPreview
} from './modelPricingUtils';
import {
  mock30DaysModelTrend,
  mockModalityDistribution,
  mockTop10ModelsRank
} from '../../../data/mockModelData';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  RefreshCw,
  Sparkles,
  DollarSign,
  TrendingUp,
  Activity,
  Layers,
  FileText,
  Code,
  Download,
  AlertCircle,
  Copy,
  ExternalLink,
  ShieldCheck,
  Zap,
  BarChart3,
  PieChart,
  UserCheck,
  Info,
  Check,
  X,
  Cpu,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  ArrowLeft,
  HelpCircle,
  Upload,
  Server,
  Key,
  Lock,
  Globe
} from 'lucide-react';

export interface DeploymentProviderConfig {
  id: string;
  name: string;
  desc: string;
  defaultUrl: string;
  authType: string;
  badgeColor: string;
}

export const DEPLOYMENT_PROVIDERS: DeploymentProviderConfig[] = [
  {
    id: '官方原生直连',
    name: '官方原生直连',
    desc: 'DeepSeek / OpenAI / 智谱 等官方开放平台直连',
    defaultUrl: 'https://api.deepseek.com/v1',
    authType: 'API Key',
    badgeColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30'
  },
  {
    id: '阿里云百炼',
    name: '阿里云百炼',
    desc: '阿里通义千问与百炼大模型托管网关',
    defaultUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    authType: 'API Key',
    badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30'
  },
  {
    id: '火山引擎',
    name: '火山引擎',
    desc: '字节跳动火山方舟大模型服务接入点',
    defaultUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    authType: 'API Key',
    badgeColor: 'text-sky-400 bg-sky-500/10 border-sky-500/30'
  },
  {
    id: '百度智能云千帆',
    name: '百度智能云千帆',
    desc: '百度文心大模型与第三方开源模型托管',
    defaultUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop',
    authType: 'AK/SK 动态鉴权',
    badgeColor: 'text-blue-400 bg-blue-500/10 border-blue-500/30'
  },
  {
    id: '腾讯云 TI-ONE',
    name: '腾讯云 TI-ONE',
    desc: '腾讯云混元大模型与 TI 算力平台',
    defaultUrl: 'https://hunyuan.tencentcloudapi.com',
    authType: 'SecretId/Key 签名鉴权',
    badgeColor: 'text-teal-400 bg-teal-500/10 border-teal-500/30'
  },
  {
    id: '华为云 ModelArts',
    name: '华为云 ModelArts',
    desc: '华为云昇腾云脑与大模型推理集群',
    defaultUrl: 'https://modelarts.cn-north-4.myhuaweicloud.com/v1/infers/v1',
    authType: 'AK/SK 昇腾凭证',
    badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30'
  },
  {
    id: '天翼云智算',
    name: '天翼云智算',
    desc: '中国电信天翼云智能算力与大模型开放网关',
    defaultUrl: 'https://ctyun-ai.ctyun.cn/v1',
    authType: '天翼云专属凭证',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
  },
  {
    id: '私有化部署 (vLLM / Ollama)',
    name: '私有化部署 (vLLM / Ollama)',
    desc: '企业内网私有集群自建推理网关',
    defaultUrl: 'http://10.20.0.18:8000/v1',
    authType: '自定义 Token / 免鉴权',
    badgeColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30'
  }
];

// ==========================================
// 1. 模型管理列表与新增/编辑组件
// ==========================================
export const ModelListAdminView: React.FC = () => {
  const { models, addModel, updateModel, deleteModel, toggleModelStatus, showToast } = useApp();

  // 搜索与过滤状态
  const [searchTerm, setSearchTerm] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('全部');
  const [modelTypeFilter, setModelTypeFilter] = useState<string>('全部');
  const [modalityFilter, setModalityFilter] = useState<string>('全部');

  // 弹窗与删除状态
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingModel, setEditingModel] = useState<ModelItem | null>(null);
  const [deletingModelId, setDeletingModelId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // 打开新增弹窗
  const handleOpenCreate = () => {
    setEditingModel(null);
    setIsFormOpen(true);
  };

  // 打开编辑弹窗
  const handleOpenEdit = (model: ModelItem) => {
    setEditingModel(model);
    setIsFormOpen(true);
  };

  // 复制模型ID
  const handleCopyId = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(id).catch(() => {});
    }
    setCopiedId(id);
    if (showToast) showToast(`已复制模型ID: ${id}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // 过滤模型列表
  const filteredModels = useMemo(() => {
    return models.filter(m => {
      const term = searchTerm.trim().toLowerCase();
      const vendorText = normalizeVendorDisplay(m.vendor || m.author).toLowerCase();
      const matchSearch =
        !term ||
        m.name.toLowerCase().includes(term) ||
        m.id.toLowerCase().includes(term) ||
        vendorText.includes(term) ||
        (m.vendor || '').toLowerCase().includes(term) ||
        (m.description || '').toLowerCase().includes(term) ||
        (m.tags || []).some(t => t.toLowerCase().includes(term));

      const isHidden = m.visibility === 'hidden' || m.visibility === 'private';
      const matchVisibility =
        visibilityFilter === '全部' ||
        (visibilityFilter === '公开' && !isHidden) ||
        (visibilityFilter === '隐藏' && isHidden);

      const resolvedType = inferModelType(m);
      const matchModelType = modelTypeFilter === '全部' || resolvedType === modelTypeFilter;

      const matchModality =
        modalityFilter === '全部' ||
        (m.modalities || []).some(mod => mod === modalityFilter || (modalityFilter === '图片' && mod === '图像')) ||
        (m.inputModalities || []).some(mod => mod === modalityFilter || (modalityFilter === '图片' && mod === '图像')) ||
        (m.outputModalities || []).some(mod => mod === modalityFilter || (modalityFilter === '图片' && mod === '图像'));

      return matchSearch && matchVisibility && matchModelType && matchModality;
    });
  }, [models, searchTerm, visibilityFilter, modelTypeFilter, modalityFilter]);

  if (isFormOpen) {
    return (
      <ModelEditorView
        editingModel={editingModel}
        existingModelIds={models.map(m => m.id)}
        onCancel={() => {
          setIsFormOpen(false);
          setEditingModel(null);
        }}
        onSaveSuccess={(payload, isEdit) => {
          if (isEdit) {
            updateModel(payload.id, payload);
            if (showToast) showToast(`已保存模型「${payload.name}」的修改`);
          } else {
            addModel(payload);
            if (showToast) showToast(`已新增并默认启用模型「${payload.name}」`);
          }
          setIsFormOpen(false);
          setEditingModel(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 顶部搜索与过滤工具栏 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
        {/* 搜索框 */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="搜索模型名称、模型ID、供应商、标签或描述..."
            className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 右侧筛选下拉与新建按钮 */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">可见性:</span>
            <select
              value={visibilityFilter}
              onChange={e => setVisibilityFilter(e.target.value)}
              className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="全部">全部</option>
              <option value="公开">公开</option>
              <option value="隐藏">隐藏</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">类型:</span>
            <select
              value={modelTypeFilter}
              onChange={e => setModelTypeFilter(e.target.value)}
              className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="全部">全部类型</option>
              {MODEL_TYPE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">模态:</span>
            <select
              value={modalityFilter}
              onChange={e => setModalityFilter(e.target.value)}
              className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="全部">全部模态</option>
              <option value="文本">文本</option>
              <option value="图片">图片</option>
              <option value="音频">音频</option>
              <option value="视频">视频</option>
              <option value="向量">向量</option>
              <option value="文件">文件</option>
            </select>
          </div>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/30 flex items-center gap-2 transition cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            添加新模型
          </button>
        </div>
      </div>

      {/* 模型列表表格 */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold text-[11px]">
                <th className="py-3.5 px-3">模型图标</th>
                <th className="py-3.5 px-3">显示名称</th>
                <th className="py-3.5 px-3">模型 ID</th>
                <th className="py-3.5 px-3">供应商</th>
                <th className="py-3.5 px-3">模型类型</th>
                <th className="py-3.5 px-3">输入 / 输出模态</th>
                <th className="py-3.5 px-3">上下文窗口</th>
                <th className="py-3.5 px-3">计价单元（含缓存）</th>
                <th className="py-3.5 px-3">可见性</th>
                <th className="py-3.5 px-3 text-center">排序权重</th>
                <th className="py-3.5 px-3">启停</th>
                <th className="py-3.5 px-4 text-center">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredModels.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500">
                    <Cpu className="w-8 h-8 mx-auto mb-2 text-slate-600 opacity-60" />
                    未找到匹配的大模型配置
                  </td>
                </tr>
              ) : (
                filteredModels.map(model => {
                  const vendorDisplay = normalizeVendorDisplay(model.vendor || model.author);
                  const modelTypeLabel = MODEL_TYPE_LABELS[inferModelType(model)] || '对话/补全';
                  const isHidden = model.visibility === 'hidden' || model.visibility === 'private';
                  const isEnabled = !model.status || model.status === '已上架';

                  return (
                    <tr key={model.id} className="hover:bg-slate-800/40 transition">
                      {/* 模型图标 */}
                      <td className="py-3.5 px-3">
                        {model.logo ? (
                          <img
                            src={model.logo}
                            alt={model.name}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-700/80 bg-slate-950 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700/80 text-indigo-300 font-black text-xs flex items-center justify-center shrink-0">
                            {vendorDisplay.slice(0, 1)}
                          </div>
                        )}
                      </td>

                      {/* 显示名称 + 标签 */}
                      <td className="py-3.5 px-3">
                        <div className="font-extrabold text-slate-100 whitespace-nowrap">
                          {model.name}
                        </div>
                        {model.tags && model.tags.length > 0 && (
                          <div className="flex items-center gap-1 mt-1 flex-wrap">
                            {model.tags.slice(0, 2).map(tag => (
                              <span
                                key={tag}
                                className="px-1.5 py-0.2 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px]"
                              >
                                {tag}
                              </span>
                            ))}
                            {model.tags.length > 2 && (
                              <span className="text-[10px] text-slate-500">+{model.tags.length - 2}</span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* 模型 ID */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 bg-slate-950/80 px-2 py-0.5 rounded border border-slate-800 w-fit whitespace-nowrap">
                          <span>{model.id}</span>
                          <button
                            onClick={e => handleCopyId(model.id, e)}
                            className="text-slate-500 hover:text-slate-300 transition cursor-pointer"
                            title="复制模型ID"
                          >
                            {copiedId === model.id ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 供应商 */}
                      <td className="py-3.5 px-3 text-slate-200 font-semibold whitespace-nowrap text-xs">
                        {vendorDisplay}
                      </td>

                      {/* 模型类型 */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700/70 text-slate-300 text-[11px]">
                          {modelTypeLabel}
                        </span>
                      </td>

                      {/* 输入 / 输出模态 */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-[10px] text-slate-500">入:</span>
                            {(model.inputModalities || ['文本']).map(m => (
                              <span
                                key={`in-${m}`}
                                className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700/60 text-slate-300 text-[10px]"
                              >
                                {m === '图像' ? '图片' : m}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-[10px] text-slate-500">出:</span>
                            {(model.outputModalities || ['文本']).map(m => (
                              <span
                                key={`out-${m}`}
                                className="px-1.5 py-0.2 rounded bg-slate-800 border border-slate-700/60 text-slate-300 text-[10px]"
                              >
                                {m === '图像' ? '图片' : m}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>

                      {/* 上下文窗口 */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-200 text-xs">
                          {formatModelContextWindow(model)}
                        </div>
                        {model.maxOutputTokens ? (
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                            最大输出 {formatTokenCount(model.maxOutputTokens)}
                          </div>
                        ) : null}
                      </td>

                      {/* 计价单元 */}
                      <td className="py-3.5 px-3">
                        <div className="space-y-1 max-w-[240px]">
                          {model.pricingUnits && model.pricingUnits.length > 0 ? (
                            <>
                              {model.pricingUnits
                                .filter(u => u.enabled)
                                .slice(0, 2)
                                .map(u => (
                                  <div
                                    key={u.id}
                                    className="text-[11px] flex items-center gap-1.5 text-slate-300"
                                    title={renderUnitPreview(u)}
                                  >
                                    <span className="px-1.5 py-0.2 bg-slate-800 text-slate-400 rounded text-[9px] border border-slate-700 shrink-0">
                                      {u.direction === 'request'
                                        ? '按次'
                                        : `${MODALITY_LABELS[u.modality]}-${DIRECTION_LABELS[u.direction]}`}
                                    </span>
                                    <span className="truncate font-mono text-[10px] text-slate-300">
                                      {renderUnitPreview(u)}
                                    </span>
                                  </div>
                                ))}
                              {model.pricingUnits.filter(u => u.enabled).length > 2 && (
                                <div className="text-[10px] text-slate-500">
                                  +{model.pricingUnits.filter(u => u.enabled).length - 2} 条计价单元
                                </div>
                              )}
                            </>
                          ) : model.billingRules && model.billingRules.length > 0 ? (
                            model.billingRules.slice(0, 2).map(r => (
                              <div key={r.id} className="text-[11px] flex items-center gap-1.5 text-slate-300">
                                <span className="px-1 py-0.2 bg-slate-800 text-slate-400 rounded text-[9px] border border-slate-700">
                                  {r.modality}-{r.direction}
                                </span>
                                <span className="font-bold text-amber-300">${(r.price ?? 0).toFixed(2)}</span>
                              </div>
                            ))
                          ) : (
                            <div className="text-[10px] font-mono text-slate-400 space-y-0.5">
                              <div>入: {model.priceInput || '—'}</div>
                              <div>出: {model.priceOutput || '—'}</div>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* 可见性 */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                            isHidden
                              ? 'bg-slate-800 text-slate-400 border-slate-700'
                              : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                          }`}
                        >
                          {isHidden ? '隐藏' : '公开'}
                        </span>
                      </td>

                      {/* 排序权重 */}
                      <td className="py-3.5 px-3 text-center font-mono text-xs text-slate-300">
                        {model.sortWeight ?? 0}
                      </td>

                      {/* 启停状态 */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <button
                          onClick={() => {
                            const nextStatus = isEnabled ? '已下架' : '已上架';
                            toggleModelStatus(model.id, nextStatus);
                            if (showToast) {
                              showToast(
                                `已将模型【${model.name}】切换为: ${nextStatus === '已上架' ? '已启用' : '已禁用'}`
                              );
                            }
                          }}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                            isEnabled
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isEnabled ? 'bg-emerald-400' : 'bg-slate-500'
                            }`}
                          />
                          {isEnabled ? '已启用' : '已禁用'}
                        </button>
                      </td>

                      {/* 操作列 */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEdit(model)}
                            className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition cursor-pointer"
                            title="编辑配置"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeletingModelId(model.id)}
                            className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-rose-950/80 text-rose-400 border border-rose-900/40 hover:border-rose-700 transition cursor-pointer"
                            title="删除模型"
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
      </div>

      {/* 删除确认弹窗 */}
      {deletingModelId && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-100 animate-fade-in">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-base">确认彻底删除大模型？</h3>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              您即将删除模型ID为 <code className="text-indigo-300 font-mono bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">{deletingModelId}</code> 的配置。此操作将同时清空关联计费项，且不可恢复。
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setDeletingModelId(null)}
                className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={() => {
                  deleteModel(deletingModelId);
                  setDeletingModelId(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-lg shadow-rose-600/30 transition cursor-pointer"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};


// ==========================================
// 2. 模型调用记录管理组件
// ==========================================
export const ModelCallsAdminView: React.FC = () => {
  const { modelCallRecords, models } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [timeRange, setTimeRange] = useState<'all' | 'today' | '7days' | 'month'>('all');
  const [selectedModelFilter, setSelectedModelFilter] = useState<string>('全部');
  const [statusFilter, setStatusFilter] = useState<string>('全部');

  // 排序控制
  const [sortField, setSortField] = useState<'callTime' | 'cost' | 'inputCount' | 'latencyMs'>('callTime');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // 详情 Modal
  const [selectedRecord, setSelectedRecord] = useState<ModelCallRecord | null>(null);

  // 过滤逻辑
  const filteredRecords = useMemo(() => {
    return modelCallRecords
      .filter(record => {
        const matchSearch =
          record.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          record.modelName.toLowerCase().includes(searchTerm.toLowerCase());

        const matchModel = selectedModelFilter === '全部' || record.modelName === selectedModelFilter;
        const matchStatus = statusFilter === '全部' || record.status === statusFilter;

        return matchSearch && matchModel && matchStatus;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (typeof valA === 'string') {
          return sortOrder === 'asc' ? valA.localeCompare(valB as string) : (valB as string).localeCompare(valA);
        }
        return sortOrder === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
      });
  }, [modelCallRecords, searchTerm, selectedModelFilter, statusFilter, sortField, sortOrder]);

  // 统计数据
  const stats = useMemo(() => {
    const totalCalls = filteredRecords.length;
    const totalCost = filteredRecords.reduce((acc, curr) => acc + curr.cost, 0);
    const successCalls = filteredRecords.filter(r => r.status === '成功').length;
    const successRate = totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(1) : '100.0';
    const avgLatency =
      totalCalls > 0 ? (filteredRecords.reduce((acc, curr) => acc + curr.latencyMs, 0) / totalCalls).toFixed(0) : '0';

    return { totalCalls, totalCost, successRate, avgLatency };
  }, [filteredRecords]);

  const handleToggleSort = (field: 'callTime' | 'cost' | 'inputCount' | 'latencyMs') => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 大核心指标卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">调用总频次</span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{stats.totalCalls.toLocaleString()} <span className="text-xs text-slate-500 font-normal">次</span></div>
          <p className="text-[10px] text-emerald-400 font-medium">包含文本、图像与多模态模型</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">算力扣费总额</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-indigo-400">¥{stats.totalCost.toFixed(4)}</div>
          <p className="text-[10px] text-slate-500">按精确计费规则扣除</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">成功率</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400">{stats.successRate}%</div>
          <p className="text-[10px] text-slate-500">异常调用自动进入重试诊断</p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">平均响应延时</span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">{stats.avgLatency} <span className="text-xs text-slate-500 font-normal">ms</span></div>
          <p className="text-[10px] text-slate-500">网关全程耗时监控</p>
        </div>
      </div>

      {/* 搜索与多维过滤条 */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜索调用ID、用户名、UID、模型名称..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">模型选择:</span>
              <select
                value={selectedModelFilter}
                onChange={e => setSelectedModelFilter(e.target.value)}
                className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="全部">全部模型</option>
                {models.map(m => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">状态:</span>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-slate-950/80 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="全部">全部状态</option>
                <option value="成功">成功</option>
                <option value="失败">失败</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 调用日志表格 */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold">
                <th className="py-3.5 px-4 cursor-pointer hover:text-slate-200" onClick={() => handleToggleSort('callTime')}>
                  <div className="flex items-center gap-1">
                    调用时间 / 单号
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4">调用用户 (UID)</th>
                <th className="py-3.5 px-4">请求大模型</th>
                <th className="py-3.5 px-4 cursor-pointer hover:text-slate-200" onClick={() => handleToggleSort('inputCount')}>
                  <div className="flex items-center gap-1">
                    使用量 / Token开销
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4 cursor-pointer hover:text-slate-200" onClick={() => handleToggleSort('cost')}>
                  <div className="flex items-center gap-1">
                    扣费金额
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4 cursor-pointer hover:text-slate-200" onClick={() => handleToggleSort('latencyMs')}>
                  <div className="flex items-center gap-1">
                    耗时 (ms)
                    <ArrowUpDown className="w-3 h-3" />
                  </div>
                </th>
                <th className="py-3.5 px-4">状态</th>
                <th className="py-3.5 px-4 text-right">日志</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    未查找到相关模型API调用日志
                  </td>
                </tr>
              ) : (
                filteredRecords.map(record => (
                  <tr key={record.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{record.callTime}</div>
                      <div className="font-mono text-[10px] text-slate-500">{record.id}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-200">{record.userName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{record.userId}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-indigo-400">{record.modelName}</div>
                      <div className="text-[10px] text-slate-500">{record.matchedBillingRule}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-slate-200 font-mono">
                        入: {record.inputCount} / 出: {record.outputCount}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-amber-300 font-mono">
                      ¥{record.cost.toFixed(4)}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-slate-300">
                      {record.latencyMs} ms
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          record.status === '成功'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedRecord(record)}
                        className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 rounded-lg text-xs font-medium transition flex items-center gap-1 ml-auto cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        详情
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 二级页面: 调用日志详情 */}
      {selectedRecord ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-6 text-slate-100">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>返回调用日志列表</span>
              </button>
              <div>
                <h3 className="font-bold text-sm text-slate-100">模型API调用明细日志档案</h3>
                <p className="text-xs text-slate-400">调用ID: {selectedRecord.id}</p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                selectedRecord.status === '成功'
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              {selectedRecord.status}
            </span>
          </div>

          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 p-4 bg-slate-950 rounded-xl border border-slate-800">
              <div><span className="text-slate-500 block">调用ID</span> <span className="font-mono font-semibold text-slate-200 mt-0.5 block">{selectedRecord.id}</span></div>
              <div><span className="text-slate-500 block">调用时间</span> <span className="text-slate-200 font-mono mt-0.5 block">{selectedRecord.callTime}</span></div>
              <div><span className="text-slate-500 block">调用用户</span> <span className="text-slate-200 font-bold mt-0.5 block">{selectedRecord.userName} ({selectedRecord.userId})</span></div>
              <div><span className="text-slate-500 block">请求模型</span> <span className="font-bold text-indigo-400 mt-0.5 block">{selectedRecord.modelName}</span></div>
              <div><span className="text-slate-500 block">命中计费规则</span> <span className="text-slate-200 mt-0.5 block">{selectedRecord.matchedBillingRule}</span></div>
              <div><span className="text-slate-500 block">计费结算金额</span> <span className="font-bold text-amber-300 font-mono text-sm mt-0.5 block">¥{selectedRecord.cost.toFixed(4)}</span></div>
            </div>

            {selectedRecord.status === '失败' && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-xs">
                  <AlertTriangle className="w-4 h-4" />
                  失败原因诊断:
                </div>
                <div className="text-xs">{selectedRecord.failReason || '未知错误'}</div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 font-semibold mb-1.5">请求体摘要（Request Summary）</label>
                <pre className="p-4 bg-slate-950 text-slate-300 border border-slate-800 rounded-xl font-mono text-[11px] overflow-x-auto whitespace-pre-wrap min-h-[140px]">
                  {selectedRecord.requestParamsSummary || '{}'}
                </pre>
              </div>

              <div>
                <label className="block text-slate-400 font-semibold mb-1.5">响应结果摘要（Response Summary）</label>
                <pre className="p-4 bg-slate-950 text-emerald-400 border border-slate-800 rounded-xl font-mono text-[11px] overflow-x-auto whitespace-pre-wrap min-h-[140px]">
                  {selectedRecord.responseSummary || '无响应'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};


// ==========================================
// 3. 模型使用统计组件
// ==========================================
export const ModelStatsAdminView: React.FC = () => {
  const { models, modelUserConsumptions } = useApp();

  // 状态管理：时间范围、指标过滤、搜索与图表视图模式
  const [timeRange, setTimeRange] = useState<'7d' | '14d' | '30d'>('30d');
  const [metricView, setMetricView] = useState<'all' | 'calls' | 'revenue'>('all');
  const [userSearchTerm, setUserSearchTerm] = useState('');

  // 自定义 Recharts 悬浮提示 Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-950/95 border border-slate-700/80 p-3 rounded-xl shadow-2xl text-xs space-y-1.5 backdrop-blur-md z-50">
          <p className="font-bold text-slate-200 border-b border-slate-800/80 pb-1 flex items-center justify-between gap-4">
            <span>日期: {label}</span>
            <span className="text-[10px] text-slate-400 font-normal">SLA 正常</span>
          </p>
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <span className="font-medium flex items-center gap-1.5 text-slate-300">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                {entry.name}:
              </span>
              <span className="font-bold font-mono text-slate-100">
                {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
                {entry.unit || ''}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  // 根据选中的 timeRange 过滤并转换 30 天趋势数据
  const chartTrendData = useMemo(() => {
    const limit = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;
    return mock30DaysModelTrend.slice(-limit).map((item, i) => {
      // 附加计算 token 消耗量（以 M 为单位）与平均响应时延/TPS
      const inputTokensM = Number(((item.calls * 0.008) + (i % 3) * 0.2).toFixed(2));
      const outputTokensM = Number(((item.calls * 0.004) + (i % 2) * 0.1).toFixed(2));
      const avgLatencyMs = Math.round(180 + Math.sin(i) * 35 + (item.revenue % 40));
      const tps = Math.round(85 + Math.cos(i) * 20 + (item.calls % 30));

      return {
        ...item,
        inputTokensM,
        outputTokensM,
        totalTokensM: Number((inputTokensM + outputTokensM).toFixed(2)),
        avgLatencyMs,
        tps
      };
    });
  }, [timeRange]);

  // 计算动态指标汇总
  const totalCallsCalc = useMemo(() => chartTrendData.reduce((acc, curr) => acc + curr.calls, 0), [chartTrendData]);
  const totalRevenueCalc = useMemo(() => chartTrendData.reduce((acc, curr) => acc + curr.revenue, 0), [chartTrendData]);
  const avgLatencyCalc = useMemo(() => Math.round(chartTrendData.reduce((acc, curr) => acc + curr.avgLatencyMs, 0) / chartTrendData.length), [chartTrendData]);

  // 过滤头部消费用户
  const filteredUserConsumptions = useMemo(() => {
    if (!userSearchTerm.trim()) return modelUserConsumptions;
    const term = userSearchTerm.toLowerCase();
    return modelUserConsumptions.filter(
      u => u.userName.toLowerCase().includes(term) || u.userId.toLowerCase().includes(term) || u.favoriteModel.toLowerCase().includes(term)
    );
  }, [modelUserConsumptions, userSearchTerm]);

  // 饼图颜色定义
  const MODALITY_COLORS = ['#6366f1', '#ec4899', '#38bdf8', '#f59e0b', '#10b981'];

  return (
    <div className="space-y-6">
      {/* 顶部工具栏：时间粒度与多维过滤 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-400" />
            全站大模型使用统计与算力分析看板
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            实时监控全站 API 调用频次、Token 消耗、响应时延与算力收益
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 指标维度控制 */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setMetricView('all')}
              className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                metricView === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              全部维度
            </button>
            <button
              type="button"
              onClick={() => setMetricView('calls')}
              className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                metricView === 'calls' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              仅调用频次
            </button>
            <button
              type="button"
              onClick={() => setMetricView('revenue')}
              className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                metricView === 'revenue' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              仅算力营收
            </button>
          </div>

          {/* 时间范围选择 */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {(['7d', '14d', '30d'] as const).map(range => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                  timeRange === range ? 'bg-slate-800 text-slate-100 shadow-sm border border-slate-700' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {range === '7d' ? '近 7 天' : range === '14d' ? '近 14 天' : '近 30 天'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 大核心指标牌 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">已上架大模型</span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Cpu className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100">
            {models.filter(m => m.status === '已上架').length} <span className="text-xs text-slate-500 font-normal">款</span>
          </div>
          <div className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            包含 1.0M 极长上下文旗舰模型
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">周期累计调用次数</span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-100 font-mono">
            {totalCallsCalc.toLocaleString()} <span className="text-xs text-slate-500 font-normal">次</span>
          </div>
          <div className="text-[10px] text-emerald-400 font-medium">↑ 18.5% 较上周期稳步增长</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">周期 API 算力营收</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">
            ¥{totalRevenueCalc.toLocaleString()}
          </div>
          <div className="text-[10px] text-indigo-300 font-medium">平均单次调用: ¥{(totalRevenueCalc / (totalCallsCalc || 1)).toFixed(3)}</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-2 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">平均响应延时 (SLA)</span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono">
            {avgLatencyCalc} <span className="text-xs text-slate-500 font-normal">ms</span>
          </div>
          <div className="text-[10px] text-slate-500">网关高并发流式响应监控</div>
        </div>
      </div>

      {/* 主图表 1：调用量与营收变化趋势 AreaChart */}
      <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              模型 API 调用量与营收变化走势曲线
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              跨日期维度精准洞察多模态大模型的并发吞吐量与算力计费趋势
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block" />
              <span className="text-slate-300">调用次数 (次)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
              <span className="text-slate-300">算力营收 (元)</span>
            </div>
          </div>
        </div>

        <div className="w-full h-72 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartTrendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCallsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorRevenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis yAxisId="leftCalls" stroke="#818cf8" fontSize={11} tickLine={false} />
              <YAxis yAxisId="rightRev" orientation="right" stroke="#fbbf24" fontSize={11} tickLine={false} />
              <ReTooltip content={<CustomTooltip />} />
              {(metricView === 'all' || metricView === 'calls') && (
                <Area
                  yAxisId="leftCalls"
                  type="monotone"
                  dataKey="calls"
                  name="调用次数"
                  unit=" 次"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorCallsGrad)"
                />
              )}
              {(metricView === 'all' || metricView === 'revenue') && (
                <Area
                  yAxisId="rightRev"
                  type="monotone"
                  dataKey="revenue"
                  name="算力营收"
                  unit=" 元"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorRevenueGrad)"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 核心双栏：多模态调用占比 (PieChart) + 网关 SLA 与 TPS 走势 (LineChart) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 多模态模型调用分布比 PieChart */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <PieChart className="w-4 h-4 text-indigo-400" />
              多模态模型类型调用占比
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">文本/图像/音频/视频/向量模型分布</p>
          </div>

          <div className="w-full h-52 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={mockModalityDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {mockModalityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color || MODALITY_COLORS[index % MODALITY_COLORS.length]} />
                  ))}
                </Pie>
                <ReTooltip content={<CustomTooltip />} />
              </RePieChart>
            </ResponsiveContainer>
            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
              <span className="text-lg font-black text-slate-100">100%</span>
              <span className="text-[10px] text-slate-400">模态总分布</span>
            </div>
          </div>

          <div className="space-y-2 pt-1 border-t border-slate-800/80 text-xs">
            {mockModalityDistribution.map(item => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-300">{item.name}</span>
                </div>
                <div className="font-mono font-semibold text-slate-200">
                  {item.value}% <span className="text-slate-500 font-normal">({item.calls})</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 网关延迟与 TPS 性能 LineChart */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-400" />
                网关平均响应延时与 TPS 吞吐走势
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">SLA 稳定性监控与高并发算力集群负载表现</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="text-emerald-400 flex items-center gap-1">● 延时 (ms)</span>
              <span className="text-sky-400 flex items-center gap-1">● 吞吐 (TPS)</span>
            </div>
          </div>

          <div className="w-full h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartTrendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis yAxisId="lat" stroke="#10b981" fontSize={11} tickLine={false} />
                <YAxis yAxisId="tps" orientation="right" stroke="#38bdf8" fontSize={11} tickLine={false} />
                <ReTooltip content={<CustomTooltip />} />
                <Line
                  yAxisId="lat"
                  type="monotone"
                  dataKey="avgLatencyMs"
                  name="平均响应延时"
                  unit=" ms"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  yAxisId="tps"
                  type="monotone"
                  dataKey="tps"
                  name="TPS 吞吐"
                  unit=" Tokens/s"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 排行榜区域：Top 10 热门模型 BarChart + 高频消费用户表格 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 模型排行榜 BarChart */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-400" />
              模型调用量 TOP 10 榜单柱状图
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">全站最受欢迎的底层大模型调用对比</p>
          </div>

          <div className="w-full h-60 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockTop10ModelsRank} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#64748b"
                  fontSize={10}
                  tickLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <ReTooltip content={<CustomTooltip />} />
                <Bar dataKey="calls" name="调用次数" unit=" 次" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-3 max-h-56 overflow-y-auto custom-scrollbar">
            {mockTop10ModelsRank.map((m, idx) => (
              <div key={m.name} className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl text-xs">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                      idx === 0
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : idx === 1
                        ? 'bg-slate-700/40 text-slate-200 border border-slate-600/30'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-200">{m.name}</span>
                </div>
                <div className="flex items-center gap-4 text-right font-mono">
                  <div>
                    <span className="text-slate-100 font-bold">{m.calls.toLocaleString()} 次</span>
                    <span className="text-[10px] text-amber-400 ml-3">¥{m.revenue}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 头部高频/高消费用户分析 */}
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-slate-100 text-sm flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-indigo-400" />
                头部高频/高消费用户透视
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">企业级账号与核心用户的算力消费全貌</p>
            </div>
            <div className="relative max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="搜索用户或模型..."
                value={userSearchTerm}
                onChange={e => setUserSearchTerm(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-8 pr-3 py-1 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-[420px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 text-slate-400 z-10">
                <tr>
                  <th className="py-2.5 px-3">用户信息</th>
                  <th className="py-2.5 px-3">累计调用</th>
                  <th className="py-2.5 px-3">总消费 (元)</th>
                  <th className="py-2.5 px-3">偏好模型</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {filteredUserConsumptions.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-500">
                      未找到相关高消费用户数据
                    </td>
                  </tr>
                ) : (
                  filteredUserConsumptions.map(u => (
                    <tr key={u.userId} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          {u.userAvatar ? (
                            <img src={u.userAvatar} alt={u.userName} className="w-7 h-7 rounded-full object-cover border border-slate-700" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-indigo-600/30 text-indigo-300 flex items-center justify-center font-bold text-xs border border-indigo-500/30">
                              {u.userName.slice(0, 1)}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-200">{u.userName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">{u.userId}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-200 font-mono">
                        {u.totalCalls.toLocaleString()} 次
                      </td>
                      <td className="py-3 px-3 font-bold text-amber-300 font-mono">
                        ¥{u.totalCost.toFixed(2)}
                      </td>
                      <td className="py-3 px-3 font-medium text-indigo-400">
                        {u.favoriteModel}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
