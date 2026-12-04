import React, { useEffect, useState } from 'react';
import { X, Calendar, Clock, SlidersHorizontal, RotateCcw, AlertTriangle } from 'lucide-react';
import {
  CallChartMode,
  CostChartMode,
  DashboardPreferences,
  QuickRangeKey,
  TimeGranularity,
  computeRangeBounds,
  formatDatePart,
  formatTimePart,
  getDefaultGranularityForRange,
  getDefaultRangeForGranularity
} from '../../data/mockDashboardData';

export interface DashboardFilterState {
  quickRange: QuickRangeKey | null;
  startDate: string; // YYYY-MM-DD or ''
  startTime: string; // HH:mm:ss or ''
  endDate: string; // YYYY-MM-DD or ''
  endTime: string; // HH:mm:ss or ''
  granularity: TimeGranularity;
}

export const createFilterFromRange = (
  range: QuickRangeKey,
  granularityOverride?: TimeGranularity
): DashboardFilterState => {
  const { startMs, endMs } = computeRangeBounds(range);
  const start = new Date(startMs);
  const end = new Date(endMs);
  return {
    quickRange: range,
    startDate: formatDatePart(start),
    startTime: formatTimePart(start),
    endDate: formatDatePart(end),
    endTime: formatTimePart(end),
    granularity: granularityOverride ?? getDefaultGranularityForRange(range)
  };
};

export const resolveFilterBounds = (
  filter: DashboardFilterState
): { startMs: number; endMs: number; spanDays: number; isSpanExceeded: boolean } => {
  const nowMs = Date.now();
  const hasStart = Boolean(filter.startDate);
  const hasEnd = Boolean(filter.endDate);

  let startMs: number;
  let endMs: number;

  if (!hasStart && !hasEnd) {
    const fallbackRange = getDefaultRangeForGranularity(filter.granularity);
    const bounds = computeRangeBounds(fallbackRange, nowMs);
    startMs = bounds.startMs;
    endMs = bounds.endMs;
  } else {
    const parsedEnd = hasEnd
      ? new Date(`${filter.endDate}T${filter.endTime || '23:59:59'}`).getTime()
      : nowMs;
    endMs = Number.isFinite(parsedEnd) ? parsedEnd : nowMs;

    if (hasStart) {
      const parsedStart = new Date(`${filter.startDate}T${filter.startTime || '00:00:00'}`).getTime();
      startMs = Number.isFinite(parsedStart) ? parsedStart : endMs - 24 * 3600 * 1000;
    } else {
      const fallbackRange = getDefaultRangeForGranularity(filter.granularity);
      const bounds = computeRangeBounds(fallbackRange, endMs);
      startMs = bounds.startMs;
    }
  }

  if (startMs > endMs) {
    const temp = startMs;
    startMs = endMs;
    endMs = temp;
  }

  const spanDays = (endMs - startMs) / (24 * 3600 * 1000);
  return {
    startMs,
    endMs,
    spanDays,
    isSpanExceeded: spanDays > 365
  };
};

const QUICK_RANGE_OPTIONS: { key: QuickRangeKey; label: string }[] = [
  { key: '1d', label: '1 天' },
  { key: '7d', label: '7 天' },
  { key: '14d', label: '14 天' },
  { key: '29d', label: '29 天' }
];

const GRANULARITY_OPTIONS: { key: TimeGranularity; label: string }[] = [
  { key: 'hour', label: '小时' },
  { key: 'day', label: '天' },
  { key: 'week', label: '本周' }
];

interface DashboardFilterModalProps {
  open: boolean;
  title: string;
  currentFilter: DashboardFilterState;
  preferences: DashboardPreferences;
  onClose: () => void;
  onApply: (nextFilter: DashboardFilterState) => void;
}

export const DashboardFilterModal: React.FC<DashboardFilterModalProps> = ({
  open,
  title,
  currentFilter,
  preferences,
  onClose,
  onApply
}) => {
  const [draft, setDraft] = useState<DashboardFilterState>(currentFilter);

  useEffect(() => {
    if (open) {
      setDraft(currentFilter);
    }
  }, [open, currentFilter]);

  if (!open) return null;

  const { spanDays, isSpanExceeded } = resolveFilterBounds(draft);

  const handleQuickRangeClick = (key: QuickRangeKey) => {
    setDraft(createFilterFromRange(key));
  };

  const handleReset = () => {
    setDraft(createFilterFromRange(preferences.defaultRange, preferences.defaultGranularity));
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[500px] bg-white border border-[#EAEAEA] rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEAEA]">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#1A1A1A]" />
            <h3 className="text-sm font-semibold text-[#1A1A1A]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#888888] hover:text-[#1A1A1A] hover:bg-[#F5F5F5] rounded transition-colors cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Quick Range */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#333333]">快捷范围</label>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_RANGE_OPTIONS.map((opt) => {
                const active = draft.quickRange === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleQuickRangeClick(opt.key)}
                    className={`py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                        : 'bg-white text-[#555555] border-[#EAEAEA] hover:border-[#CCCCCC] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#333333]">开始时间</label>
              {(draft.startDate || draft.startTime) && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      startDate: '',
                      startTime: ''
                    }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-[#888888] hover:text-[#1A1A1A] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  清空
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={draft.startDate}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      startDate: e.target.value,
                      startTime: prev.startTime || '00:00:00'
                    }))
                  }
                  className="w-full pl-8 pr-2.5 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] tabular-nums"
                />
              </div>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  step={1}
                  value={draft.startTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      startTime: e.target.value
                    }))
                  }
                  className="w-full pl-8 pr-2.5 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* End Time */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#333333]">结束时间</label>
              {(draft.endDate || draft.endTime) && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      endDate: '',
                      endTime: ''
                    }))
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-[#888888] hover:text-[#1A1A1A] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  清空
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={draft.endDate}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      endDate: e.target.value,
                      endTime: prev.endTime || '23:59:59'
                    }))
                  }
                  className="w-full pl-8 pr-2.5 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] tabular-nums"
                />
              </div>
              <div className="relative">
                <Clock className="w-3.5 h-3.5 text-[#999999] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  step={1}
                  value={draft.endTime}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      quickRange: null,
                      endTime: e.target.value
                    }))
                  }
                  className="w-full pl-8 pr-2.5 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A] tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Granularity */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">时间粒度</label>
            <select
              value={draft.granularity}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  granularity: e.target.value as TimeGranularity
                }))
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              {GRANULARITY_OPTIONS.map((g) => (
                <option key={g.key} value={g.key}>
                  {g.label}
                </option>
              ))}
            </select>
            {!draft.startDate && !draft.endDate && (
              <p className="text-[11px] text-[#888888]">
                起止时间已清空，应用后将自动按当前时间粒度的默认范围查询。
              </p>
            )}
          </div>

          {/* 365-day span notice */}
          {isSpanExceeded && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                当前时间跨度约 {Math.round(spanDays)} 天，已超过 365 天上限；应用后模型调用分析将显示为空，分流图将提示加载失败。
              </span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA]">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#555555] bg-white border border-[#EAEAEA] rounded-md hover:bg-[#F5F5F5] hover:text-[#1A1A1A] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重置
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-[#555555] bg-white border border-[#EAEAEA] rounded-md hover:bg-[#F5F5F5] transition-colors cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1A1A1A] border border-[#1A1A1A] rounded-md hover:bg-[#333333] transition-colors cursor-pointer"
            >
              应用筛选器
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DashboardPreferenceModalProps {
  open: boolean;
  preferences: DashboardPreferences;
  onClose: () => void;
  onSave: (nextPrefs: DashboardPreferences) => void;
}

export const DashboardPreferenceModal: React.FC<DashboardPreferenceModalProps> = ({
  open,
  preferences,
  onClose,
  onSave
}) => {
  const [draft, setDraft] = useState<DashboardPreferences>(preferences);

  useEffect(() => {
    if (open) {
      setDraft(preferences);
    }
  }, [open, preferences]);

  if (!open) return null;

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] bg-white border border-[#EAEAEA] rounded-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#EAEAEA]">
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A1A]">模型分析默认设置</h3>
            <p className="text-[11px] text-[#888888] mt-0.5">
              设置保存在当前浏览器中，保存后将立即应用到看板。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[#888888] hover:text-[#1A1A1A] hover:bg-[#F5F5F5] rounded transition-colors cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">默认范围</label>
            <select
              value={draft.defaultRange}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultRange: e.target.value as QuickRangeKey
                }))
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              {QUICK_RANGE_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">默认时间粒度</label>
            <select
              value={draft.defaultGranularity}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultGranularity: e.target.value as TimeGranularity
                }))
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              {GRANULARITY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">默认消耗分布图</label>
            <select
              value={draft.defaultCostChart}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultCostChart: e.target.value as CostChartMode
                }))
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              <option value="bar">柱状图</option>
              <option value="area">面积图</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#333333]">默认模型调用图</label>
            <select
              value={draft.defaultCallChart}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultCallChart: e.target.value as CallChartMode
                }))
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#EAEAEA] rounded-md text-[#1A1A1A] focus:outline-none focus:border-[#1A1A1A]"
            >
              <option value="trend">调用趋势</option>
              <option value="distribution">调用次数分布</option>
              <option value="ranking">调用次数排行</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-[#555555] bg-white border border-[#EAEAEA] rounded-md hover:bg-[#F5F5F5] transition-colors cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-[#1A1A1A] border border-[#1A1A1A] rounded-md hover:bg-[#333333] transition-colors cursor-pointer"
          >
            保存偏好设置
          </button>
        </div>
      </div>
    </div>
  );
};
