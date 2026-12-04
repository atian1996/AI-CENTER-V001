import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModelItem } from '../../types';
import { ModelDetail } from './ModelDetail';
import {
  MODEL_TYPE_LABELS,
  MODEL_TYPE_OPTIONS,
  inferModelType,
  normalizeVendorDisplay,
  priceUnitLabel
} from '../admin/model/modelPricingUtils';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Search,
  Sparkles,
  Zap,
  RotateCcw,
  SlidersHorizontal,
  Cpu,
  ChevronRight
} from 'lucide-react';

const matchModalityLabel = (list: string[] | undefined, target: string): boolean => {
  if (!list || list.length === 0) return false;
  if (target === '图片') return list.includes('图片') || list.includes('图像');
  return list.includes(target);
};

export const ModelSquare: React.FC = () => {
  const { models } = useApp();

  // Active detail model for subpage
  const [activeDetailModel, setActiveDetailModel] = useState<ModelItem | null>(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // 1. 左侧多维筛选条件（与后台模型新增/编辑字段保持一致）
  const [selectedVendor, setSelectedVendor] = useState('all');
  const [selectedInputModality, setSelectedInputModality] = useState('all');
  const [selectedContextLength, setSelectedContextLength] = useState('all');
  const [selectedModelType, setSelectedModelType] = useState('all');

  const [showMoreVendors, setShowMoreVendors] = useState(false);

  // 2. 顶部分类 Tabs state
  const [topTabModality, setTopTabModality] = useState<string>('all');

  // 仅展示已启用且可见性为“公开”的模型，并按排序权重降序排列
  const publicModels = useMemo(() => {
    return models
      .filter(
        m =>
          (!m.status || m.status === '已上架') &&
          m.visibility !== 'hidden' &&
          m.visibility !== 'private'
      )
      .sort((a, b) => (b.sortWeight ?? 0) - (a.sortWeight ?? 0));
  }, [models]);

  // 动态提取当前公开模型中的供应商列表
  const vendorsList = useMemo(() => {
    const set = new Set<string>();
    publicModels.forEach(m => {
      const v = normalizeVendorDisplay(m.vendor || m.author);
      if (v) set.add(v);
    });
    return Array.from(set);
  }, [publicModels]);

  const handleResetFilters = () => {
    setSelectedVendor('all');
    setSelectedInputModality('all');
    setSelectedContextLength('all');
    setSelectedModelType('all');
    setTopTabModality('all');
    setSearchQuery('');
  };

  const activeFiltersCount =
    (selectedVendor !== 'all' ? 1 : 0) +
    (selectedInputModality !== 'all' ? 1 : 0) +
    (selectedContextLength !== 'all' ? 1 : 0) +
    (selectedModelType !== 'all' ? 1 : 0) +
    (topTabModality !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  // 过滤函数
  const filteredModels = useMemo(() => {
    return publicModels.filter(m => {
      const vendorDisplay = normalizeVendorDisplay(m.vendor || m.author);

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = (m.name || '').toLowerCase().includes(q);
        const matchId = (m.id || '').toLowerCase().includes(q);
        const matchVendor =
          vendorDisplay.toLowerCase().includes(q) || (m.vendor || '').toLowerCase().includes(q);
        const matchDesc = (m.description || '').toLowerCase().includes(q);
        const matchTags = (m.tags || []).some(t => t.toLowerCase().includes(q));
        if (!matchName && !matchId && !matchVendor && !matchDesc && !matchTags) return false;
      }

      if (selectedVendor !== 'all' && vendorDisplay !== selectedVendor) return false;

      if (selectedInputModality !== 'all') {
        const matchInput = matchModalityLabel(m.inputModalities, selectedInputModality);
        const matchTag =
          m.typeTag === selectedInputModality ||
          (selectedInputModality === '图片' && m.typeTag === '图像') ||
          (selectedInputModality === '向量' && m.typeTag === 'Embedding');
        if (!matchInput && !matchTag) return false;
      }

      if (selectedModelType !== 'all') {
        if (inferModelType(m) !== selectedModelType) return false;
      }

      if (selectedContextLength !== 'all') {
        const ctxLen = m.contextLength || '';
        if (selectedContextLength === '200K+') {
          const is200KPlus =
            ctxLen.includes('200K') ||
            ctxLen.includes('256K') ||
            ctxLen.includes('1.0M') ||
            ctxLen.includes('1M') ||
            ctxLen.includes('500K');
          if (!is200KPlus) return false;
        } else if (selectedContextLength === '128K+') {
          const is128KPlus =
            ctxLen.includes('128K') ||
            ctxLen.includes('200K') ||
            ctxLen.includes('256K') ||
            ctxLen.includes('1.0M') ||
            ctxLen.includes('1M');
          if (!is128KPlus) return false;
        } else if (selectedContextLength === '32K+') {
          const is32KPlus =
            ctxLen.includes('32K') ||
            ctxLen.includes('128K') ||
            ctxLen.includes('200K') ||
            ctxLen.includes('256K') ||
            ctxLen.includes('1.0M') ||
            ctxLen.includes('1M');
          if (!is32KPlus) return false;
        } else if (selectedContextLength === '8K+') {
          const is8KPlus =
            ctxLen.includes('8.0K') ||
            ctxLen.includes('8K') ||
            ctxLen.includes('32K') ||
            ctxLen.includes('128K') ||
            ctxLen.includes('200K') ||
            ctxLen.includes('256K') ||
            ctxLen.includes('1.0M') ||
            ctxLen.includes('1M');
          if (!is8KPlus) return false;
        }
      }

      if (topTabModality !== 'all') {
        if (topTabModality === '文本' && m.typeTag !== '文本') return false;
        if (topTabModality === '图片' && m.typeTag !== '图像') return false;
        if (topTabModality === '视频' && m.typeTag !== '视频') return false;
        if (topTabModality === '音频' && m.typeTag !== '音频') return false;
        if (topTabModality === '向量' && m.typeTag !== 'Embedding' && m.typeTag !== '向量')
          return false;
        if (
          topTabModality === '文件' &&
          !matchModalityLabel(m.inputModalities, '文件') &&
          !(m.modalities || []).includes('文件')
        )
          return false;
      }

      return true;
    });
  }, [
    publicModels,
    searchQuery,
    selectedVendor,
    selectedInputModality,
    selectedModelType,
    selectedContextLength,
    topTabModality
  ]);

  // 各分类统计数量（基于公开已启用模型）
  const textCount = publicModels.filter(m => m.typeTag === '文本').length;
  const imageCount = publicModels.filter(m => m.typeTag === '图像').length;
  const videoCount = publicModels.filter(m => m.typeTag === '视频').length;
  const audioCount = publicModels.filter(m => m.typeTag === '音频').length;
  const vectorCount = publicModels.filter(
    m => m.typeTag === 'Embedding' || m.typeTag === '向量'
  ).length;
  const fileCount = publicModels.filter(
    m => matchModalityLabel(m.inputModalities, '文件') || (m.modalities || []).includes('文件')
  ).length;

  // 提取展示单价
  const getCardPricing = (m: ModelItem) => {
    const enabledUnits = (m.pricingUnits || []).filter(u => u.enabled);
    if (enabledUnits.length > 0) {
      const inUnit = enabledUnits.find(u => u.direction === 'input');
      const outUnit = enabledUnits.find(u => u.direction === 'output');
      const reqUnit = enabledUnits.find(u => u.direction === 'request');
      if (reqUnit && !inUnit && !outUnit) {
        return {
          inLabel: '按次',
          inVal: `$${reqUnit.price ?? 0} ${priceUnitLabel(reqUnit.unit).replace('$ ', '')}`,
          outLabel: '',
          outVal: ''
        };
      }
      return {
        inLabel: '输入',
        inVal: inUnit
          ? `$${inUnit.price ?? 0} ${priceUnitLabel(inUnit.unit).replace('$ ', '')}`
          : m.priceInput,
        outLabel: '输出',
        outVal: outUnit
          ? `$${outUnit.price ?? 0} ${priceUnitLabel(outUnit.unit).replace('$ ', '')}`
          : m.priceOutput
      };
    }
    return {
      inLabel: '输入',
      inVal: m.priceInput,
      outLabel: '输出',
      outVal: m.priceOutput
    };
  };

  // 如果选中了具体模型，渲染二级详情页面
  if (activeDetailModel) {
    const freshModel = models.find(m => m.id === activeDetailModel.id) || activeDetailModel;
    return <ModelDetail model={freshModel} onBack={() => setActiveDetailModel(null)} />;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 select-none items-start">
      {/* 1. 左侧多维筛选侧边栏 */}
      <div className="w-full lg:w-64 bg-white rounded-2xl border border-slate-200/80 p-4.5 shrink-0 space-y-5 text-xs shadow-2xs font-medium">
        {/* 侧边栏顶部标题与重置 */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span>模型维度筛选</span>
          </div>
          {activeFiltersCount > 0 && (
            <button
              onClick={handleResetFilters}
              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 cursor-pointer transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>重置全部</span>
            </button>
          )}
        </div>

        {/* 输入模态 Input Modality Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-slate-900 font-extrabold text-xs">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span>输入模态</span>
            </div>
            {selectedInputModality !== 'all' && (
              <button
                onClick={() => setSelectedInputModality('all')}
                className="text-[10px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer"
              >
                重置
              </button>
            )}
          </div>
          <div className="space-y-1 text-slate-600">
            {['all', '文本', '图片', '音频', '视频', '向量', '文件'].map(mod => {
              const isActive = selectedInputModality === mod;
              const count =
                mod === 'all'
                  ? publicModels.length
                  : publicModels.filter(
                      m =>
                        matchModalityLabel(m.inputModalities, mod) ||
                        m.typeTag === mod ||
                        (mod === '图片' && m.typeTag === '图像') ||
                        (mod === '向量' && m.typeTag === 'Embedding')
                    ).length;

              return (
                <button
                  key={mod}
                  onClick={() => setSelectedInputModality(mod)}
                  className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-between text-xs ${
                    isActive
                      ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{mod === 'all' ? '全部模态' : mod}</span>
                  {isActive ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                  ) : (
                    <span className="text-[10px] text-slate-400 font-mono">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-slate-100" />

        {/* 上下文窗口 Context Window Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-slate-900 font-extrabold text-xs">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>上下文窗口</span>
            </div>
            {selectedContextLength !== 'all' && (
              <button
                onClick={() => setSelectedContextLength('all')}
                className="text-[10px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer"
              >
                重置
              </button>
            )}
          </div>
          <div className="space-y-1 text-slate-600">
            {['all', '8K+', '32K+', '128K+', '200K+'].map(ctx => {
              const isActive = selectedContextLength === ctx;
              return (
                <button
                  key={ctx}
                  onClick={() => setSelectedContextLength(ctx)}
                  className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-between text-xs ${
                    isActive
                      ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{ctx === 'all' ? '全部长度' : ctx}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-px bg-slate-100" />

        {/* 供应商 Supplier Filter（统一替代原开发机构/作者与部署服务商） */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-slate-900 font-extrabold text-xs">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-500" />
              <span>供应商</span>
            </div>
            {selectedVendor !== 'all' && (
              <button
                onClick={() => setSelectedVendor('all')}
                className="text-[10px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer"
              >
                重置
              </button>
            )}
          </div>

          <div className="space-y-1 text-slate-600 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            <button
              onClick={() => setSelectedVendor('all')}
              className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-between text-xs ${
                selectedVendor === 'all'
                  ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>全部供应商</span>
              {selectedVendor === 'all' && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
            </button>
            {(showMoreVendors ? vendorsList : vendorsList.slice(0, 6)).map(vendor => (
              <button
                key={vendor}
                onClick={() => setSelectedVendor(vendor)}
                className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer truncate flex items-center justify-between text-xs ${
                  selectedVendor === vendor
                    ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                    : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span className="truncate">{vendor}</span>
                {selectedVendor === vendor && (
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                )}
              </button>
            ))}

            {vendorsList.length > 6 && (
              <button
                onClick={() => setShowMoreVendors(!showMoreVendors)}
                className="text-[11px] text-slate-400 hover:text-slate-700 py-1 px-2.5 flex items-center gap-1 cursor-pointer font-bold transition"
              >
                {showMoreVendors ? (
                  <>
                    收起 <ChevronUp className="w-3 h-3" />
                  </>
                ) : (
                  <>
                    + 展开更多 <ChevronDown className="w-3 h-3" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="h-px bg-slate-100" />

        {/* 模型类型 Model Type Filter */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-slate-900 font-extrabold text-xs">
            <div className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              <span>模型类型</span>
            </div>
            {selectedModelType !== 'all' && (
              <button
                onClick={() => setSelectedModelType('all')}
                className="text-[10px] text-indigo-600 hover:text-indigo-700 font-bold cursor-pointer"
              >
                重置
              </button>
            )}
          </div>
          <div className="space-y-1 text-slate-600">
            <button
              onClick={() => setSelectedModelType('all')}
              className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-between text-xs ${
                selectedModelType === 'all'
                  ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                  : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <span>全部类型</span>
              {selectedModelType === 'all' ? (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
              ) : (
                <span className="text-[10px] text-slate-400 font-mono">{publicModels.length}</span>
              )}
            </button>
            {MODEL_TYPE_OPTIONS.map(opt => {
              const isActive = selectedModelType === opt.value;
              const count = publicModels.filter(m => inferModelType(m) === opt.value).length;
              return (
                <button
                  key={opt.value}
                  onClick={() => setSelectedModelType(isActive ? 'all' : opt.value)}
                  className={`w-full text-left py-1.5 px-2.5 rounded-xl transition cursor-pointer flex items-center justify-between text-xs ${
                    isActive
                      ? 'bg-indigo-50/90 text-indigo-700 font-extrabold'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isActive ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                  ) : (
                    <span className="text-[10px] text-slate-400 font-mono">{count}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. 右侧主内容展示区 */}
      <div className="flex-1 space-y-5 w-full min-w-0">
        {/* Top Control Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="搜索模型名称、模型ID、供应商或标签..."
              className="w-full pl-10 pr-14 py-2 bg-slate-50 hover:bg-slate-100/70 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100/50 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-indigo-600 transition cursor-pointer"
              >
                清空
              </button>
            )}
          </div>

          {/* Quick Modality Switcher */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100/90 p-1 rounded-xl shrink-0">
            {[
              { id: 'all', label: '全部', count: publicModels.length },
              { id: '文本', label: '文本', count: textCount },
              { id: '图片', label: '图片', count: imageCount },
              { id: '音频', label: '音频', count: audioCount },
              { id: '视频', label: '视频', count: videoCount },
              { id: '向量', label: '向量', count: vectorCount },
              { id: '文件', label: '文件', count: fileCount }
            ].map(tab => {
              const isActive = topTabModality === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTopTabModality(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-white text-indigo-600 shadow-3xs font-black'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      isActive ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="h-4 w-px bg-slate-200 hidden md:block" />

          <div className="text-xs text-slate-500 font-medium whitespace-nowrap px-1">
            符合条件：
            <span className="text-indigo-600 font-extrabold font-mono text-sm">
              {filteredModels.length}
            </span>{' '}
            款
          </div>
        </div>

        {/* Model Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4.5">
          {filteredModels.map(m => {
            const vendorDisplay = normalizeVendorDisplay(m.vendor || m.author);
            const modelTypeLabel = MODEL_TYPE_LABELS[inferModelType(m)] || '对话/补全';
            const pricing = getCardPricing(m);

            return (
              <div
                key={m.id}
                onClick={() => setActiveDetailModel(m)}
                className="group rounded-2xl bg-white border border-slate-200/80 hover:border-indigo-300 p-5 shadow-2xs hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 flex flex-col justify-between cursor-pointer relative"
              >
                <div>
                  {/* Card Header: Model Icon + Vendor: Name + Model Type Badge */}
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {m.logo ? (
                        <img
                          src={m.logo}
                          alt={m.name}
                          className="w-8 h-8 rounded-xl object-cover border border-slate-200 bg-slate-50 shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs">
                          {vendorDisplay.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                          {m.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium truncate">
                          {vendorDisplay}
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg shrink-0 border border-slate-200/60">
                      {modelTypeLabel}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 font-medium mb-3 h-9">
                    {m.description}
                  </p>

                  {/* Tags */}
                  {m.tags && m.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      {m.tags.slice(0, 3).map(tag => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-indigo-50/70 text-indigo-700 border border-indigo-100 text-[10px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Specs Pill Bar */}
                  <div
                    className={`p-2.5 rounded-xl bg-slate-50/80 border border-slate-100 flex items-center text-[11px] font-mono mb-4 gap-2 ${
                      m.contextLength ? 'justify-between' : 'justify-end'
                    }`}
                  >
                    {m.contextLength && (
                      <div className="text-slate-700 font-bold flex items-center gap-1 shrink-0">
                        <span className="text-indigo-600">{m.contextLength}</span>
                        <span className="text-slate-400 font-normal">上下文</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 min-w-0 truncate">
                      {pricing.inVal && (
                        <span className="text-slate-500 truncate">
                          {pricing.inLabel}{' '}
                          <strong className="text-emerald-600 font-bold">{pricing.inVal}</strong>
                        </span>
                      )}
                      {pricing.outVal && (
                        <span className="text-slate-500 truncate">
                          {pricing.outLabel}{' '}
                          <strong className="text-emerald-600 font-bold">{pricing.outVal}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-500 group-hover:text-indigo-600 transition">
                  <span>了解模型能力与 API 接入</span>
                  <div className="flex items-center gap-1 text-indigo-600 font-extrabold group-hover:translate-x-1 transition-transform">
                    <span>查看详情</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredModels.length === 0 && (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-2xs">
            <Cpu className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">没有找到符合条件的模型</h3>
            <p className="text-xs text-slate-400 mt-1">请尝试更换搜索词或筛选组合。</p>
            <button
              onClick={handleResetFilters}
              className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition cursor-pointer"
            >
              清空所有筛选条件
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
