import React, { useState } from 'react';
import Markdown from 'react-markdown';
import { ModelItem, ModelBillingRule } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  CAPABILITY_LABELS,
  DIRECTION_LABELS,
  MODALITY_LABELS,
  MODEL_TYPE_LABELS,
  TTL_LABELS,
  UNIT_LABELS,
  fmtPrice,
  formatModelContextWindow,
  formatTokenCount,
  inferModelType,
  normalizeVendorDisplay,
  priceUnitLabel
} from '../admin/model/modelPricingUtils';
import {
  ArrowLeft,
  Copy,
  Check,
  Terminal,
  Cpu,
  Layers,
  FileText,
  CreditCard,
  Bot,
  ArrowRight,
  CheckCircle2,
  Tag
} from 'lucide-react';

interface ModelDetailProps {
  model: ModelItem;
  onBack: () => void;
  fromTitle?: string;
}

export const ModelDetail: React.FC<ModelDetailProps> = ({ model, onBack, fromTitle }) => {
  const effectiveFromTitle = fromTitle || '模型广场';
  const { showToast, agents, openAgentDetail } = useApp();

  // 匹配使用该模型的 Agent 列表
  const matchedAgents = agents.filter(
    ag =>
      (ag.baseModelId && ag.baseModelId === model.id) ||
      (ag.linkedModel &&
        (ag.linkedModel.toLowerCase().includes(model.name.toLowerCase()) ||
          model.name.toLowerCase().includes(ag.linkedModel.toLowerCase()))) ||
      (ag.baseModel &&
        (ag.baseModel.toLowerCase().includes(model.name.toLowerCase()) ||
          model.name.toLowerCase().includes(ag.baseModel.toLowerCase())))
  );
  const displayAgents = matchedAgents.length > 0 ? matchedAgents : agents.slice(0, 3);

  // Active Tab: 'overview' | 'capabilities' | 'pricing' | 'apiDocs'
  const [activeTab, setActiveTab] = useState<'overview' | 'capabilities' | 'pricing' | 'apiDocs'>(
    'overview'
  );

  const [copiedId, setCopiedId] = useState(false);
  const [copiedCodeLang, setCopiedCodeLang] = useState<string | null>(null);

  const modelId = model.id || model.modelCodeName || 'model-id';
  const vendorName = normalizeVendorDisplay(model.vendor || model.author);
  const modelTypeLabel = MODEL_TYPE_LABELS[inferModelType(model)] || '对话/补全';
  const endpointUrl = model.apiUrl || model.apiDocsUrl || 'https://api.example.com/v1';

  const handleCopyId = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(modelId).catch(() => {});
    }
    setCopiedId(true);
    showToast(`已复制模型 ID：${modelId}`);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // 新版含缓存计价单元列表
  const enabledPricingUnits = (model.pricingUnits || []).filter(u => u.enabled);

  // 兼容旧数据的计费规则回退
  const getLegacyBillingRules = (): ModelBillingRule[] => {
    if (model.billingRules && model.billingRules.length > 0) {
      return model.billingRules;
    }
    const modalName = model.typeTag === '图像' ? '图片' : model.typeTag || '文本';
    return [
      {
        id: 'r_in_1',
        modality: modalName,
        direction: '输入',
        unit: 'Token（按M tokens）',
        price: parseFloat((model.priceInput || '').replace(/[^0-9.]/g, '')) || 0
      },
      {
        id: 'r_out_1',
        modality: modalName,
        direction: '输出',
        unit: 'Token（按M tokens）',
        price: parseFloat((model.priceOutput || '').replace(/[^0-9.]/g, '')) || 0
      }
    ];
  };

  const getPythonSnippet = () => {
    if (model.codePython) return model.codePython;
    return `from openai import OpenAI

client = OpenAI(
    api_key="YOUR_API_KEY",
    base_url="${endpointUrl}"
)

response = client.chat.completions.create(
    model="${modelId}",
    messages=[{"role": "user", "content": "你好，请自我介绍"}],
    stream=True
)

for chunk in response:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")`;
  };

  const getCurlSnippet = () => {
    if (model.codeCurl) return model.codeCurl;
    return `curl ${endpointUrl.replace(/\/$/, '')}/chat/completions \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "${modelId}",
    "messages": [{"role": "user", "content": "你好，请自我介绍"}],
    "stream": true
  }'`;
  };

  const handleCopyCode = (type: 'python' | 'curl', codeStr: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(codeStr).catch(() => {});
    }
    setCopiedCodeLang(type);
    showToast(`已复制 ${type === 'python' ? 'Python' : 'cURL'} 代码示例到剪贴板！`);
    setTimeout(() => setCopiedCodeLang(null), 2000);
  };

  const introMarkdown =
    (model.introDocContent && model.introDocContent.trim()) ||
    model.description ||
    '暂无模型介绍文档。';

  return (
    <div className="w-full space-y-6 animate-fade-in pb-12 select-none">
      {/* 1. 顶部操作导航条 */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-600 text-xs font-bold transition shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>返回{effectiveFromTitle}</span>
        </button>
      </div>

      {/* 2. 顶部信息区 */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-xs relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-50/60 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          {/* 左侧：模型图标与核心元数据 */}
          <div className="flex items-start gap-5 flex-1 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 text-white border border-slate-200 flex items-center justify-center font-black text-2xl sm:text-3xl shrink-0 shadow-md overflow-hidden">
              {model.logo ? (
                <img src={model.logo} alt={model.name} className="w-full h-full object-cover" />
              ) : (
                vendorName.slice(0, 1)
              )}
            </div>

            <div className="space-y-2.5 min-w-0 flex-1">
              {/* 显示名称 + 模型类型 */}
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                  {model.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                  {modelTypeLabel}
                </span>
              </div>

              {/* 模型ID + 供应商 */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                <div className="flex items-center gap-1.5 font-mono text-slate-500">
                  <span>模型 ID：{modelId}</span>
                  <button
                    onClick={handleCopyId}
                    className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600 transition cursor-pointer"
                    title="复制模型 ID"
                  >
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <span className="text-slate-300 hidden sm:inline">|</span>
                <div className="font-semibold text-slate-700">
                  供应商：<span className="text-slate-900 font-bold">{vendorName}</span>
                </div>
              </div>

              {/* 模型描述 */}
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
                {model.description || model.brief || '暂无模型描述'}
              </p>

              {/* 标签与模态展示 */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {(model.tags || []).map((tag, idx) => (
                  <span
                    key={`tag-${idx}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50/70 text-indigo-700 border border-indigo-100"
                  >
                    <Tag className="w-3 h-3" />
                    <span>{tag}</span>
                  </span>
                ))}
                {(model.modalities || model.inputModalities || []).map((mod, idx) => (
                  <span
                    key={`mod-${idx}`}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200/80"
                  >
                    {mod === '图像' ? '图片' : mod}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧：快捷操作按钮 */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 min-w-[168px]">
            <button
              onClick={() => setActiveTab('apiDocs')}
              className="w-full px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-indigo-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Terminal className="w-4 h-4" />
              <span>API 接入文档</span>
            </button>
            <button
              onClick={handleCopyId}
              className="w-full px-5 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedId ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600">已复制模型 ID</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>复制模型 ID</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Tab 切换区 */}
      <div
        id="tab-contents-area"
        className="bg-white rounded-2xl p-1.5 border border-slate-200/80 shadow-2xs flex items-center gap-1"
      >
        {[
          { id: 'overview', label: '模型介绍', icon: <FileText className="w-4 h-4" /> },
          { id: 'capabilities', label: '模型能力', icon: <Cpu className="w-4 h-4" /> },
          { id: 'pricing', label: '定价说明', icon: <CreditCard className="w-4 h-4" /> },
          { id: 'apiDocs', label: 'API文档', icon: <Terminal className="w-4 h-4" /> }
        ].map(tab => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 font-black'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Tab 内容区域 */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs min-h-[360px]">
        {/* Tab 1: 模型介绍（对应后台「文档说明 -> 模型介绍」Markdown） */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <FileText className="w-5 h-5 text-indigo-600" />
              <span>模型介绍</span>
            </h3>

            <div className="prose prose-slate max-w-none text-xs sm:text-sm text-slate-700 leading-relaxed space-y-3 [&_h1]:text-lg [&_h1]:font-black [&_h2]:text-base [&_h2]:font-bold [&_h3]:text-sm [&_h3]:font-bold [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-indigo-700 [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:rounded-xl [&_pre]:p-4 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
              <Markdown>{introMarkdown}</Markdown>
            </div>

            {/* 推荐Agent：使用该模型的Agent */}
            <div className="mt-8 pt-6 border-t border-slate-100 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-sm font-black text-slate-900">
                    推荐 Agent（使用该模型的 Agent）
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">
                  共 {displayAgents.length} 个基座关联智能体
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayAgents.map(ag => (
                  <div
                    key={ag.id}
                    onClick={() => openAgentDetail(ag)}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/80 hover:border-indigo-200 transition-all cursor-pointer group space-y-3 shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shadow-2xs shrink-0 group-hover:scale-105 transition overflow-hidden">
                        {ag.avatar && ag.avatar.startsWith('http') ? (
                          <img
                            src={ag.avatar}
                            alt={ag.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{ag.avatar || '🤖'}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-black text-slate-900 truncate group-hover:text-indigo-600 transition">
                          {ag.name}
                        </h4>
                        <span className="text-[11px] text-slate-500 font-medium truncate block">
                          {ag.category || ag.techForm || '智能助手'}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed font-normal">
                      {ag.slogan ||
                        ag.description ||
                        '基于该底座模型能力深度微调构建的高效智能体。'}
                    </p>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-indigo-600 font-bold">
                      <span>体验此 Agent</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: 模型能力 */}
        {activeTab === 'capabilities' && (
          <div className="space-y-8">
            {/* 1) 输入 / 输出模态 */}
            <div className="space-y-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Layers className="w-5 h-5 text-indigo-600" />
                <span>输入 / 输出模态支持</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <span className="text-xs font-bold text-slate-500">输入模态</span>
                  <div className="flex flex-wrap gap-2">
                    {(model.inputModalities || ['文本']).map(m => (
                      <span
                        key={`in-${m}`}
                        className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-indigo-500" />
                        {m === '图像' ? '图片' : m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <span className="text-xs font-bold text-slate-500">输出模态</span>
                  <div className="flex flex-wrap gap-2">
                    {(model.outputModalities || ['文本']).map(m => (
                      <span
                        key={`out-${m}`}
                        className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5"
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        {m === '图像' ? '图片' : m}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 2) 关键能力参数 */}
            <div className="space-y-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Cpu className="w-5 h-5 text-indigo-600" />
                <span>模型规格与能力声明</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-xs font-bold text-slate-500">上下文窗口</span>
                  <div className="text-lg font-black font-mono text-indigo-600">
                    {model.contextLength ? formatModelContextWindow(model) : '—'}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-xs font-bold text-slate-500">最大输出长度</span>
                  <div className="text-lg font-black font-mono text-emerald-600">
                    {model.maxOutputTokens
                      ? formatTokenCount(model.maxOutputTokens)
                      : '未限制 / 见 API 文档'}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <span className="text-xs font-bold text-slate-500">模型类型</span>
                  <div className="text-lg font-black text-slate-900">{modelTypeLabel}</div>
                </div>
              </div>

              {/* 能力声明列表 */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <span className="text-xs font-bold text-slate-500">能力声明</span>
                {model.capabilities && model.capabilities.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {model.capabilities.map(cap => (
                      <span
                        key={cap}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{CAPABILITY_LABELS[cap] || cap}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">暂无额外声明能力</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: 定价说明（与后台含缓存定价计价单元一致） */}
        {activeTab === 'pricing' && (
          <div className="space-y-6">
            <h3 className="text-base font-black text-slate-900 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-600" />
                <span>计价单元明细（含缓存定价）</span>
              </div>
              <span className="text-xs font-normal text-slate-500">
                按实际调用量与缓存命中情况实时计费
              </span>
            </h3>

            {enabledPricingUnits.length > 0 ? (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">计费方向</th>
                      <th className="p-3.5">适用模态</th>
                      <th className="p-3.5">计价单位</th>
                      <th className="p-3.5">普通单价</th>
                      <th className="p-3.5">缓存读取单价</th>
                      <th className="p-3.5">缓存写入单价</th>
                      <th className="p-3.5">按时长写入定价</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {enabledPricingUnits.map(u => {
                      const unitSuffix = priceUnitLabel(u.unit).replace('$ ', '');
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/60 transition">
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                                u.direction === 'input'
                                  ? 'bg-sky-50 text-sky-700 border-sky-200/70'
                                  : u.direction === 'output'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                                  : 'bg-orange-50 text-orange-700 border-orange-200/70'
                              }`}
                            >
                              {DIRECTION_LABELS[u.direction]}
                            </span>
                          </td>
                          <td className="p-3.5 font-bold text-slate-900">
                            {u.direction === 'request' ? '—' : MODALITY_LABELS[u.modality]}
                          </td>
                          <td className="p-3.5 text-slate-600">{UNIT_LABELS[u.unit]}</td>
                          <td className="p-3.5 font-mono font-black text-emerald-600">
                            ${fmtPrice(u.price)}{' '}
                            <span className="text-[11px] font-normal text-slate-400">
                              {unitSuffix}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono text-indigo-600 font-bold">
                            {u.cache?.readPrice != null
                              ? `$${fmtPrice(u.cache.readPrice)} ${unitSuffix}`
                              : '—'}
                          </td>
                          <td className="p-3.5 font-mono text-slate-700">
                            {u.cache?.writePrice != null
                              ? `$${fmtPrice(u.cache.writePrice)} ${unitSuffix}`
                              : '同普通单价'}
                          </td>
                          <td className="p-3.5 text-[11px] text-slate-600">
                            {u.cache?.writeTtlPricing && u.cache.writeTtlPricing.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {u.cache.writeTtlPricing.map((row, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono"
                                  >
                                    {TTL_LABELS[row.ttl] || row.ttl}: ${fmtPrice(row.price)}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">计费方向</th>
                      <th className="p-3.5">适用模态</th>
                      <th className="p-3.5">计价单位</th>
                      <th className="p-3.5">普通单价</th>
                      <th className="p-3.5">缓存读取单价</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {getLegacyBillingRules().map((rule, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition">
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              rule.direction === '输入'
                                ? 'bg-sky-50 text-sky-700 border-sky-200/70'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                            }`}
                          >
                            {rule.direction}
                          </span>
                        </td>
                        <td className="p-3.5 font-bold text-slate-900">{rule.modality}</td>
                        <td className="p-3.5 text-slate-600">{rule.unit}</td>
                        <td className="p-3.5 font-black font-mono text-emerald-600">
                          {rule.direction === '输入' ? model.priceInput : model.priceOutput}
                        </td>
                        <td className="p-3.5 font-mono text-indigo-600 font-bold">
                          {rule.direction === '输入' && model.cachedPrice ? model.cachedPrice : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: API文档（对应后台「文档说明 -> API 文档」Markdown） */}
        {activeTab === 'apiDocs' && (
          <div className="space-y-6">
            <h3 className="text-base font-black text-slate-900 flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-indigo-600" />
                <span>API 调用文档与接入指南</span>
              </div>
              <span className="text-xs font-mono text-slate-500">HTTP REST / Streaming</span>
            </h3>

            {/* 接入概览 */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold text-slate-400">API Endpoint</span>
                <p
                  className="text-xs font-mono font-bold text-slate-800 truncate"
                  title={endpointUrl}
                >
                  {endpointUrl}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold text-slate-400">模型 ID (model)</span>
                <p className="text-xs font-mono font-bold text-indigo-600 truncate">{modelId}</p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[11px] font-bold text-slate-400">供应商</span>
                <p className="text-xs font-bold text-slate-800">{vendorName}</p>
              </div>
            </div>

            {/* 后台配置的 API Markdown 文档 */}
            {model.apiDocContent && model.apiDocContent.trim() && (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span>接口说明文档</span>
                </h4>
                <div className="prose prose-slate max-w-none text-xs sm:text-sm text-slate-700 leading-relaxed space-y-2.5 [&_h1]:text-base [&_h1]:font-black [&_h2]:text-sm [&_h2]:font-bold [&_h3]:text-xs [&_h3]:font-bold [&_code]:bg-slate-200/70 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-indigo-700 [&_pre]:bg-slate-950 [&_pre]:text-slate-100 [&_pre]:rounded-xl [&_pre]:p-4 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5">
                  <Markdown>{model.apiDocContent}</Markdown>
                </div>
              </div>
            )}

            {/* 代码示例 */}
            <div className="space-y-4 pt-2">
              {/* Python 示例 */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                      Python
                    </span>
                    <span>Python SDK 调用示例</span>
                  </span>
                  <button
                    onClick={() => handleCopyCode('python', getPythonSnippet())}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedCodeLang === 'python' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 Python 代码</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-400 font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800">
                  <code>{getPythonSnippet()}</code>
                </pre>
              </div>

              {/* cURL 示例 */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono text-[10px] font-bold">
                      cURL
                    </span>
                    <span>cURL 命令行请求示例</span>
                  </span>
                  <button
                    onClick={() => handleCopyCode('curl', getCurlSnippet())}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    {copiedCodeLang === 'curl' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-600">已复制</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>复制 cURL 代码</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 rounded-2xl bg-slate-950 text-indigo-300 font-mono text-xs overflow-x-auto leading-relaxed border border-slate-800">
                  <code>{getCurlSnippet()}</code>
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
