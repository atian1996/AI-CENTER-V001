import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  createInitialUsageLogs,
  UsageLogItem
} from '../../data/mockUsageLogs';
import {
  ExportLogsModal,
  formatUsdCost,
  LogDetailModal
} from './UsageLogModals';
import {
  FileText,
  Calendar,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Check,
  KeyRound,
  GitBranch,
  AlertCircle,
  Crown,
  Wallet,
  Wrench,
  Copy,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  Download,
  Search,
  RotateCcw,
  SlidersHorizontal
} from 'lucide-react';

type LogColumnKey = 'token' | 'model' | 'stream' | 'tokens' | 'cost' | 'latency' | 'detail';

const LOG_COLUMNS: { key: LogColumnKey; label: string }[] = [
  { key: 'token', label: '令牌' },
  { key: 'model', label: '模型' },
  { key: 'stream', label: '流' },
  { key: 'tokens', label: 'Token' },
  { key: 'cost', label: '费用' },
  { key: 'latency', label: '耗时' },
  { key: 'detail', label: '详情' }
];

const DEFAULT_VISIBLE_COLS: Record<LogColumnKey, boolean> = {
  token: true,
  model: true,
  stream: true,
  tokens: true,
  cost: true,
  latency: true,
  detail: true
};

const VISIBLE_COLS_KEY = 'xctf_usage_log_visible_cols_v1';

const GROUP_SUGGESTIONS = ['default', 'vip', 'svip', 'auto'];
const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];
const MAX_QUERY_SPAN_DAYS = 365;

const pad2 = (n: number) => String(n).padStart(2, '0');

const toDateTimeLocal = (d: Date): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(
    d.getHours()
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

const formatDisplayRange = (startLocal: string, endLocal: string): string => {
  const fmt = (val: string) => (val ? val.replace('T', ' ').slice(0, 16) : '');
  return `${fmt(startLocal)} ~ ${fmt(endLocal)}`;
};

const getDefaultTodayRange = (): { start: string; end: string } => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const end = new Date(now.getTime() + 60 * 60 * 1000);
  return { start: toDateTimeLocal(start), end: toDateTimeLocal(end) };
};

const validatePercentWildcard = (raw: string): string | null => {
  const q = raw.trim();
  if (!q || !q.includes('%')) return null;
  if (q.includes('%%')) {
    return '搜索模式中不允许包含连续的 % 通配符';
  }
  const count = (q.match(/%/g) || []).length;
  if (count > 2) {
    return '搜索模式中最多允许包含 2 个 % 通配符';
  }
  const core = q.replace(/%/g, '');
  if (core.length < 2) {
    return '使用模糊搜索时，关键词长度至少为 2 个字符';
  }
  return null;
};

const matchModelQuery = (target: string | undefined, rawQuery: string): boolean => {
  const q = rawQuery.trim();
  if (!q) return true;
  if (!target) return false;
  const t = target.toLowerCase();
  if (!q.includes('%')) {
    return t.includes(q.toLowerCase());
  }
  const core = q.replace(/%/g, '').toLowerCase();
  const startsWild = q.startsWith('%');
  const endsWild = q.endsWith('%');
  if (startsWild && endsWild) return t.includes(core);
  if (startsWild) return t.endsWith(core);
  if (endsWild) return t.startsWith(core);
  return t.includes(core);
};

interface FilterSnapshot {
  start: string;
  end: string;
  model: string;
  group: string;
  tokenName: string;
  requestId: string;
  upstreamRequestId: string;
}

const renderModelIcon = (model: string) => {
  const lower = model.toLowerCase();
  if (lower.includes('deepseek')) {
    return (
      <span className="w-4 h-4 rounded-sm bg-[#F5F5F5] border border-[#EAEAEA] text-[#333333] inline-flex items-center justify-center shrink-0">
        <svg className="w-3 h-3" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M2.5 9.2c1.2-2.8 4.4-4.7 7.8-4.2 1.2.2 2.2.7 3.2 1.4-.9 2.6-3.4 4.9-6.6 5.2-1.8.2-3.4-.6-4.4-2.4zm7.4-2.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8z" />
        </svg>
      </span>
    );
  }
  if (lower.includes('claude')) {
    return (
      <span className="w-4 h-4 rounded-sm bg-[#F5F5F5] border border-[#EAEAEA] text-[#333333] inline-flex items-center justify-center shrink-0">
        <svg
          className="w-3 h-3"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M8 2v12M2 8h12M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (lower.includes('qwen')) {
    return (
      <span className="w-4 h-4 rounded-sm bg-[#F5F5F5] border border-[#EAEAEA] text-[#333333] inline-flex items-center justify-center shrink-0">
        <svg
          className="w-3 h-3"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          aria-hidden="true"
        >
          <polygon points="8,2 13.5,5.2 13.5,10.8 8,14 2.5,10.8 2.5,5.2" />
        </svg>
      </span>
    );
  }
  return (
    <span className="w-4 h-4 rounded-sm bg-[#F5F5F5] border border-[#EAEAEA] text-[#333333] inline-flex items-center justify-center shrink-0">
      <svg
        className="w-3 h-3"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden="true"
      >
        <circle cx="8" cy="8" r="5" />
        <path d="M8 3v10M3.7 5.5l8.6 5M12.3 5.5l-8.6 5" />
      </svg>
    </span>
  );
};

const getLatencyColor = (sec: number) => {
  if (sec <= 3) return { bar: 'bg-[#15803D]', text: 'text-[#166534]' };
  if (sec <= 8) return { bar: 'bg-[#B45309]', text: 'text-[#92400E]' };
  return { bar: 'bg-[#991B1B]', text: 'text-[#991B1B]' };
};

export const WorkspaceCalls: React.FC = () => {
  const { showToast } = useApp();

  const [logs] = useState<UsageLogItem[]>(() => createInitialUsageLogs());

  // 前台使用日志默认仅展示消耗与错误类型的记录
  const scopedLogs = useMemo(
    () => logs.filter((log) => log.type === 'consume' || log.type === 'error'),
    [logs]
  );

  const [draft, setDraft] = useState<FilterSnapshot>(() => {
    const def = getDefaultTodayRange();
    return {
      start: def.start,
      end: def.end,
      model: '',
      group: '',
      tokenName: '',
      requestId: '',
      upstreamRequestId: ''
    };
  });

  const [applied, setApplied] = useState<FilterSnapshot>(() => {
    const def = getDefaultTodayRange();
    return {
      start: def.start,
      end: def.end,
      model: '',
      group: '',
      tokenName: '',
      requestId: '',
      upstreamRequestId: ''
    };
  });

  const [expandedRow2, setExpandedRow2] = useState(false);
  const [privacyHidden, setPrivacyHidden] = useState(false);

  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [tempStart, setTempStart] = useState(draft.start);
  const [tempEnd, setTempEnd] = useState(draft.end);
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [modelInfoPopoverId, setModelInfoPopoverId] = useState<string | null>(null);

  const [visibleCols, setVisibleCols] = useState<Record<LogColumnKey, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(VISIBLE_COLS_KEY);
      if (saved) return { ...DEFAULT_VISIBLE_COLS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_VISIBLE_COLS };
  });

  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [detailLog, setDetailLog] = useState<UsageLogItem | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const dateRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(VISIBLE_COLS_KEY, JSON.stringify(visibleCols));
    } catch {
      // ignore
    }
  }, [visibleCols]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (dateRef.current && !dateRef.current.contains(t)) setDatePopoverOpen(false);
      if (groupRef.current && !groupRef.current.contains(t)) setGroupMenuOpen(false);
      if (viewRef.current && !viewRef.current.contains(t)) setViewMenuOpen(false);
      if (!t.closest('[data-model-popover]')) setModelInfoPopoverId(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, []);

  const handleCopy = (text: string, msg: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    showToast(msg);
  };

  const row2FilledCount = useMemo(() => {
    let cnt = 0;
    if (draft.tokenName.trim()) cnt++;
    if (draft.requestId.trim()) cnt++;
    if (draft.upstreamRequestId.trim()) cnt++;
    return cnt;
  }, [draft.tokenName, draft.requestId, draft.upstreamRequestId]);

  const hasExtraFilter = useMemo(() => {
    return Boolean(
      draft.model.trim() ||
        draft.group.trim() ||
        draft.tokenName.trim() ||
        draft.requestId.trim() ||
        draft.upstreamRequestId.trim() ||
        applied.model.trim() ||
        applied.group.trim() ||
        applied.tokenName.trim() ||
        applied.requestId.trim() ||
        applied.upstreamRequestId.trim()
    );
  }, [draft, applied]);

  const executeSearch = (overrideDraft?: FilterSnapshot) => {
    const target = overrideDraft || draft;
    const wildcardErr = validatePercentWildcard(target.model);
    if (wildcardErr) {
      showToast(wildcardErr);
      return;
    }

    const sMs = new Date(target.start).getTime();
    const eMs = new Date(target.end).getTime();
    if (Number.isFinite(sMs) && Number.isFinite(eMs)) {
      if (eMs < sMs) {
        showToast('结束时间必须晚于开始时间');
        return;
      }
      if (eMs - sMs > MAX_QUERY_SPAN_DAYS * 24 * 60 * 60 * 1000) {
        showToast(`时间跨度不能超过 ${MAX_QUERY_SPAN_DAYS} 天`);
        return;
      }
    }

    setApplied({ ...target });
    setCurrentPage(1);
  };

  const handleReset = () => {
    const def = getDefaultTodayRange();
    const fresh: FilterSnapshot = {
      start: def.start,
      end: def.end,
      model: '',
      group: '',
      tokenName: '',
      requestId: '',
      upstreamRequestId: ''
    };
    setDraft(fresh);
    setApplied(fresh);
    setCurrentPage(1);
    showToast('已清除筛选条件并恢复默认时间范围');
  };

  const applyQuickTimePreset = (preset: 'today' | '7d' | 'week' | '30d' | 'month') => {
    const now = new Date();
    const end = new Date(now.getTime() + 60 * 60 * 1000);
    let start: Date;

    if (preset === 'today') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    } else if (preset === '7d') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0);
    } else if (preset === 'week') {
      const dayOfWeek = now.getDay();
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek, 0, 0, 0);
    } else if (preset === '30d') {
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0);
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
    }

    const startStr = toDateTimeLocal(start);
    const endStr = toDateTimeLocal(end);
    setDraft((prev) => ({ ...prev, start: startStr, end: endStr }));
    setTempStart(startStr);
    setTempEnd(endStr);
    setDatePopoverOpen(false);
  };

  const handleConfirmManualDate = () => {
    const sMs = new Date(tempStart).getTime();
    const eMs = new Date(tempEnd).getTime();
    if (!Number.isFinite(sMs) || !Number.isFinite(eMs)) {
      showToast('请填写有效的起始时间和结束时间');
      return;
    }
    if (eMs < sMs) {
      showToast('结束时间必须晚于开始时间');
      return;
    }
    if (eMs - sMs > MAX_QUERY_SPAN_DAYS * 24 * 60 * 60 * 1000) {
      showToast(`时间跨度不能超过 ${MAX_QUERY_SPAN_DAYS} 天`);
      return;
    }
    setDraft((prev) => ({ ...prev, start: tempStart, end: tempEnd }));
    setDatePopoverOpen(false);
  };

  const filteredLogs = useMemo(() => {
    const startMs = new Date(applied.start).getTime();
    const endMs = new Date(applied.end).getTime();

    return scopedLogs
      .filter((log) => {
        const logMs = new Date(log.createdAt.replace(' ', 'T')).getTime();
        if (Number.isFinite(startMs) && logMs < startMs) return false;
        if (Number.isFinite(endMs) && logMs > endMs) return false;
        if (applied.model.trim() && !matchModelQuery(log.model, applied.model)) return false;
        if (
          applied.group.trim() &&
          (log.group || '').toLowerCase() !== applied.group.trim().toLowerCase()
        ) {
          return false;
        }
        if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) {
          return false;
        }
        if (applied.requestId.trim() && (log.requestId || '') !== applied.requestId.trim()) {
          return false;
        }
        if (
          applied.upstreamRequestId.trim() &&
          (log.upstreamRequestId || '') !== applied.upstreamRequestId.trim()
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt.replace(' ', 'T')).getTime() -
          new Date(a.createdAt.replace(' ', 'T')).getTime()
      );
  }, [scopedLogs, applied]);

  const stats = useMemo(() => {
    const startMs = new Date(applied.start).getTime();
    const endMs = new Date(applied.end).getTime();
    const sixtySecAgo = Date.now() - 60 * 1000;

    let totalUsageCost = 0;
    let rpm = 0;
    let tpm = 0;

    for (const log of scopedLogs) {
      if (log.type !== 'consume') continue;
      if (applied.model.trim() && !matchModelQuery(log.model, applied.model)) continue;
      if (
        applied.group.trim() &&
        (log.group || '').toLowerCase() !== applied.group.trim().toLowerCase()
      ) {
        continue;
      }
      if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) {
        continue;
      }

      const logMs = new Date(log.createdAt.replace(' ', 'T')).getTime();
      if (
        (!Number.isFinite(startMs) || logMs >= startMs) &&
        (!Number.isFinite(endMs) || logMs <= endMs)
      ) {
        totalUsageCost += log.cost ?? 0;
      }

      if (logMs >= sixtySecAgo) {
        rpm += 1;
        tpm += (log.inputTokens ?? 0) + (log.outputTokens ?? 0);
      }
    }

    return { totalUsageCost, rpm, tpm };
  }, [scopedLogs, applied]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const visibleColCount = useMemo(
    () => 1 + Object.values(visibleCols).filter(Boolean).length,
    [visibleCols]
  );

  const handleExportCsv = (exportStartMs: number, exportEndMs: number) => {
    if (isExporting) {
      showToast('已有一个日志导出正在进行，请等它完成后再试。');
      return;
    }
    setIsExporting(true);

    const rowsToExport = scopedLogs
      .filter((log) => {
        const ms = new Date(log.createdAt.replace(' ', 'T')).getTime();
        if (ms < exportStartMs || ms > exportEndMs) return false;
        if (applied.model.trim() && !matchModelQuery(log.model, applied.model)) return false;
        if (
          applied.group.trim() &&
          (log.group || '').toLowerCase() !== applied.group.trim().toLowerCase()
        ) {
          return false;
        }
        if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) {
          return false;
        }
        if (applied.requestId.trim() && (log.requestId || '') !== applied.requestId.trim()) {
          return false;
        }
        if (
          applied.upstreamRequestId.trim() &&
          (log.upstreamRequestId || '') !== applied.upstreamRequestId.trim()
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt.replace(' ', 'T')).getTime() -
          new Date(a.createdAt.replace(' ', 'T')).getTime()
      );

    const headers = [
      '时间',
      '类型',
      '令牌',
      '分组',
      '模型',
      '流',
      '输入 Token',
      '输出 Token',
      '缓存读取',
      '缓存写入',
      '费用',
      '耗时',
      'IP',
      '请求 ID',
      '详情'
    ];

    const escapeCsv = (val: string | number | undefined) => {
      const s = val === undefined || val === null ? '' : String(val);
      return `"${s.replace(/"/g, '""')}"`;
    };

    const csvLines = [
      headers.map(escapeCsv).join(','),
      ...rowsToExport.map((log) =>
        [
          log.createdAt,
          log.type === 'error' ? '错误' : '消耗',
          log.tokenName || '',
          log.group || '',
          log.model || '',
          log.streamMode || '',
          log.inputTokens ?? '',
          log.outputTokens ?? '',
          log.cacheReadTokens ?? '',
          log.cacheWriteTokens ?? '',
          log.cost !== undefined ? formatUsdCost(log.cost) : '',
          log.latencySec !== undefined ? `${log.latencySec}s` : '',
          log.ipAddress || '',
          log.requestId || '',
          log.summary
        ]
          .map(escapeCsv)
          .join(',')
      )
    ];

    const fmtDatePart = (ms: number) => {
      const d = new Date(ms);
      return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    };

    const filename = `usage-logs-${fmtDatePart(exportStartMs)}-${fmtDatePart(exportEndMs)}.csv`;
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setIsExporting(false);
    setExportOpen(false);
    showToast(`已导出 ${rowsToExport.length} 条使用日志（${filename}）`);
  };

  const activeFilterSummary = useMemo(() => {
    const items: string[] = [];
    if (applied.model.trim()) items.push(`模型：${applied.model.trim()}`);
    if (applied.group.trim()) items.push(`分组：${applied.group.trim()}`);
    if (applied.tokenName.trim()) items.push(`令牌：${applied.tokenName.trim()}`);
    if (applied.requestId.trim()) items.push(`请求 ID：${applied.requestId.trim()}`);
    if (applied.upstreamRequestId.trim()) items.push(`上游 ID：${applied.upstreamRequestId.trim()}`);
    return items;
  }, [applied]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeSearch();
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto text-[#1A1A1A]">
      {/* ================= 顶部标题与操作栏 ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EAEAEA]">
        <div>
          <h2 className="text-xl font-semibold text-[#1A1A1A] tracking-tight flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#333333]" />
            <span>使用日志</span>
          </h2>
          <p className="text-xs text-[#666666] mt-1">
            查看模型 API 调用的用量统计、Token 消耗与扣费明细，支持多维度检索与 CSV 日志导出
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="px-4 py-2 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          <span>导出日志</span>
        </button>
      </div>

      {/* ================= 筛选与统计卡片（黑白灰极简风） ================= */}
      <div className="bg-white border border-[#EAEAEA] rounded-md p-4 space-y-3">
        {/* 第一行：时间范围、模型名称、分组、展开/收起 */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 时间范围选择器 */}
          <div className="relative flex-1 min-w-[240px] max-w-[340px]" ref={dateRef}>
            <button
              type="button"
              onClick={() => {
                setTempStart(draft.start);
                setTempEnd(draft.end);
                setDatePopoverOpen((v) => !v);
              }}
              className="w-full h-8 px-3 rounded-md bg-white border border-[#E0E0E0] hover:border-[#1A1A1A] text-xs font-mono tabular-nums text-[#1A1A1A] flex items-center gap-2 transition cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-[#666666] shrink-0" />
              <span className="truncate">{formatDisplayRange(draft.start, draft.end)}</span>
            </button>

            {datePopoverOpen && (
              <div className="absolute left-0 mt-1.5 z-40 w-[330px] max-w-[92vw] bg-white rounded-md border border-[#EAEAEA] shadow-lg p-4 space-y-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'today' as const, label: '今天' },
                    { key: '7d' as const, label: '7 天' },
                    { key: 'week' as const, label: '本周' },
                    { key: '30d' as const, label: '30 天' },
                    { key: 'month' as const, label: '本月' }
                  ].map((btn) => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => applyQuickTimePreset(btn.key)}
                      className="h-7 px-2.5 rounded-md bg-[#F5F5F5] hover:bg-[#1A1A1A] hover:text-white text-xs font-medium text-[#333333] transition cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2.5 border-t border-[#EAEAEA] text-xs">
                  <div className="space-y-1">
                    <label className="text-[#666666] block">起始时间</label>
                    <input
                      type="datetime-local"
                      step="1"
                      value={tempStart}
                      onChange={(e) => setTempStart(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-md bg-white border border-[#E0E0E0] font-mono tabular-nums text-[#1A1A1A] outline-none focus:border-[#1A1A1A]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[#666666] block">结束时间</label>
                    <input
                      type="datetime-local"
                      step="1"
                      value={tempEnd}
                      onChange={(e) => setTempEnd(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-md bg-white border border-[#E0E0E0] font-mono tabular-nums text-[#1A1A1A] outline-none focus:border-[#1A1A1A]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDatePopoverOpen(false)}
                    className="h-7 px-3 rounded-md bg-white border border-[#EAEAEA] text-xs text-[#555555] hover:bg-[#F5F5F5] cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmManualDate}
                    className="h-7 px-3.5 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-medium cursor-pointer"
                  >
                    确认
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 模型名称 */}
          <input
            type="text"
            value={draft.model}
            onChange={(e) => setDraft((prev) => ({ ...prev, model: e.target.value }))}
            onKeyDown={handleInputKeyDown}
            placeholder="模型名称"
            title="支持关键词搜索或 % 通配符匹配"
            className="h-8 flex-1 min-w-[150px] max-w-[210px] px-3 rounded-md bg-white border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
          />

          {/* 分组 */}
          <div className="relative flex-1 min-w-[130px] max-w-[180px]" ref={groupRef}>
            <input
              type={privacyHidden ? 'password' : 'text'}
              value={draft.group}
              onFocus={() => setGroupMenuOpen(true)}
              onChange={(e) => setDraft((prev) => ({ ...prev, group: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="分组"
              className="w-full h-8 pl-3 pr-7 rounded-md bg-white border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
            />
            <button
              type="button"
              onClick={() => setGroupMenuOpen((v) => !v)}
              aria-label="选择分组"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#999999] hover:text-[#333333] cursor-pointer"
            >
              <ChevronsUpDown className="w-3.5 h-3.5" />
            </button>

            {groupMenuOpen && (
              <div className="absolute left-0 right-0 mt-1 z-40 bg-white rounded-md border border-[#EAEAEA] shadow-lg py-1">
                <button
                  type="button"
                  onClick={() => {
                    setDraft((prev) => ({ ...prev, group: '' }));
                    setGroupMenuOpen(false);
                  }}
                  className="w-full px-3 py-1.5 text-left text-xs text-[#666666] hover:bg-[#F5F5F5] cursor-pointer"
                >
                  全部分组
                </button>
                {GROUP_SUGGESTIONS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setDraft((prev) => ({ ...prev, group: g }));
                      setGroupMenuOpen(false);
                    }}
                    className="w-full px-3 py-1.5 text-left text-xs text-[#1A1A1A] hover:bg-[#F5F5F5] flex items-center justify-between cursor-pointer"
                  >
                    <span>{privacyHidden ? '••••' : g}</span>
                    {draft.group === g && <Check className="w-3.5 h-3.5 text-[#1A1A1A]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 展开 / 收起高级筛选项 */}
          <button
            type="button"
            onClick={() => setExpandedRow2((v) => !v)}
            className="h-8 px-3 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#555555] hover:text-[#1A1A1A] inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ml-auto"
          >
            <span>{expandedRow2 ? '收起筛选' : '高级筛选'}</span>
            {row2FilledCount > 0 && (
              <span className="px-1.5 rounded bg-[#1A1A1A] text-white text-[10px] font-mono font-semibold">
                {row2FilledCount}
              </span>
            )}
            {expandedRow2 ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#666666]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#666666]" />
            )}
          </button>
        </div>

        {/* 第二行（默认收起）：令牌名称、请求 ID、上游请求 ID */}
        {expandedRow2 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[#F2F2F2]">
            <input
              type={privacyHidden ? 'password' : 'text'}
              value={draft.tokenName}
              onChange={(e) => setDraft((prev) => ({ ...prev, tokenName: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="令牌名称"
              className="h-8 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs text-[#1A1A1A] placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
            />
            <input
              type="text"
              value={draft.requestId}
              onChange={(e) => setDraft((prev) => ({ ...prev, requestId: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="请求 ID"
              className="h-8 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs font-mono text-[#1A1A1A] placeholder:font-sans placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
            />
            <input
              type="text"
              value={draft.upstreamRequestId}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, upstreamRequestId: e.target.value }))
              }
              onKeyDown={handleInputKeyDown}
              placeholder="上游请求 ID"
              className="h-8 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs font-mono text-[#1A1A1A] placeholder:font-sans placeholder:text-[#999999] outline-none focus:border-[#1A1A1A] transition"
            />
          </div>
        )}

        {/* 第三行：统计指标 + 工具操作 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#F2F2F2]">
          {/* 统计值（极简黑白灰数据条） */}
          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <div className="h-7 px-2.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] inline-flex items-center gap-2">
              <span className="w-[2px] h-3 rounded-full bg-[#1A1A1A]" />
              <span className="text-[#666666]">用量</span>
              <span className="font-mono font-semibold text-[#1A1A1A]">
                {privacyHidden ? '••••' : formatUsdCost(stats.totalUsageCost)}
              </span>
            </div>

            <div className="h-7 px-2.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] inline-flex items-center gap-2">
              <span className="w-[2px] h-3 rounded-full bg-[#666666]" />
              <span className="text-[#666666]">RPM</span>
              <span className="font-mono font-semibold text-[#1A1A1A]">{stats.rpm}</span>
            </div>

            <div className="h-7 px-2.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] inline-flex items-center gap-2">
              <span className="w-[2px] h-3 rounded-full bg-[#999999]" />
              <span className="text-[#666666]">TPM</span>
              <span className="font-mono font-semibold text-[#1A1A1A]">
                {stats.tpm.toLocaleString()}
              </span>
            </div>
          </div>

          {/* 右侧操作按钮组 */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 隐私隐藏开关 */}
            <button
              type="button"
              onClick={() => setPrivacyHidden((v) => !v)}
              title={privacyHidden ? '显示敏感名称与用量' : '隐藏令牌、分组与用量'}
              className={`w-8 h-8 rounded-md border flex items-center justify-center transition cursor-pointer ${
                privacyHidden
                  ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                  : 'bg-white border-[#EAEAEA] text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F5F5F5]'
              }`}
            >
              {privacyHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>

            {/* 重置 */}
            <button
              type="button"
              disabled={!hasExtraFilter}
              onClick={handleReset}
              className="h-8 px-3 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] disabled:opacity-45 disabled:cursor-not-allowed text-xs text-[#555555] hover:text-[#1A1A1A] font-medium inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>

            {/* 切换列 */}
            <div className="relative" ref={viewRef}>
              <button
                type="button"
                onClick={() => setViewMenuOpen((v) => !v)}
                className="h-8 px-3 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-xs text-[#555555] hover:text-[#1A1A1A] font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>显示列</span>
              </button>

              {viewMenuOpen && (
                <div className="absolute right-0 mt-1 z-40 w-36 bg-white rounded-md border border-[#EAEAEA] shadow-lg py-1">
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-[#888888] border-b border-[#F0F0F0]">
                    切换显示列
                  </div>
                  <div className="py-1">
                    {LOG_COLUMNS.map((col) => (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() =>
                          setVisibleCols((prev) => ({ ...prev, [col.key]: !prev[col.key] }))
                        }
                        className="w-full px-3 py-1.5 text-left text-xs text-[#333333] hover:bg-[#F5F5F5] flex items-center justify-between transition cursor-pointer"
                      >
                        <span>{col.label}</span>
                        {visibleCols[col.key] && <Check className="w-3.5 h-3.5 text-[#1A1A1A]" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 搜索主按钮 */}
            <button
              type="button"
              onClick={() => executeSearch()}
              className="h-8 px-3.5 rounded-md bg-[#1A1A1A] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>搜索</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= 日志数据表格（黑白灰极简风） ================= */}
      <div className="bg-white border border-[#EAEAEA] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EAEAEA] bg-[#F8F9FA] text-xs font-semibold text-[#333333]">
                <th className="py-3.5 px-4 whitespace-nowrap min-w-[160px]">时间</th>
                {visibleCols.token && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[130px]">令牌</th>
                )}
                {visibleCols.model && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[175px]">模型</th>
                )}
                {visibleCols.stream && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[80px]">流</th>
                )}
                {visibleCols.tokens && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[120px]">Tokens</th>
                )}
                {visibleCols.cost && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[105px]">费用</th>
                )}
                {visibleCols.latency && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[105px]">耗时</th>
                )}
                {visibleCols.detail && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[180px]">详情</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#F2F2F2] text-xs text-[#333333]">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-16 px-6 text-center">
                    <p className="text-sm font-medium text-[#333333]">
                      当前筛选条件下暂无使用日志
                    </p>
                    <p className="text-xs text-[#888888] mt-1.5">
                      默认显示今天 00:00:00 至当前时间后 1 小时内的记录，查看更早记录请调整时间范围并点击「搜索」
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const isErrorRow = log.type === 'error';
                  const hasCallFields = log.type === 'consume' || log.type === 'error';

                  const rowBgClass = isErrorRow
                    ? 'bg-[#FEF2F2]/55 hover:bg-[#FEE2E2]/45'
                    : 'hover:bg-[#FAFAFA]';

                  const latencyMeta =
                    log.latencySec !== undefined ? getLatencyColor(log.latencySec) : null;
                  const frtMeta =
                    log.firstTokenSec !== undefined && log.firstTokenSec > 0
                      ? getLatencyColor(log.firstTokenSec)
                      : null;

                  const hasTokens =
                    (log.inputTokens ?? 0) > 0 || (log.outputTokens ?? 0) > 0;

                  return (
                    <tr key={log.id} className={`transition-colors ${rowBgClass}`}>
                      {/* 1. 时间 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs text-[#1A1A1A]">
                          {log.createdAt}
                        </div>
                      </td>

                      {/* 2. 令牌 */}
                      {visibleCols.token && (
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                          {hasCallFields && log.tokenName ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(log.tokenName!, `已复制令牌名称「${log.tokenName}」`)
                              }
                              title="点击复制令牌名称"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1A1A1A] hover:underline transition cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-[#888888] shrink-0" />
                              <span>{privacyHidden ? '••••' : log.tokenName}</span>
                            </button>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 3. 模型 */}
                      {visibleCols.model && (
                        <td className="py-3.5 px-4 align-middle">
                          {hasCallFields && log.model ? (
                            <div className="relative space-y-1" data-model-popover>
                              <div className="flex items-center gap-1.5 whitespace-nowrap">
                                {renderModelIcon(log.model)}
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(log.model!, `已复制模型名称「${log.model}」`)
                                  }
                                  title="点击复制模型名称"
                                  className="font-mono text-xs text-[#1A1A1A] hover:underline transition cursor-pointer"
                                >
                                  {log.model}
                                </button>
                                {log.actualModel && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModelInfoPopoverId((prev) =>
                                        prev === log.id ? null : log.id
                                      )
                                    }
                                    title="查看模型映射"
                                    className="p-0.5 rounded text-[#555555] hover:text-[#1A1A1A] hover:bg-[#F0F0F0] cursor-pointer"
                                  >
                                    <GitBranch className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              {log.responseModel && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModelInfoPopoverId((prev) =>
                                      prev === log.id ? null : log.id
                                    )
                                  }
                                  className="block text-[11px] font-mono text-[#92400E] hover:underline cursor-pointer truncate max-w-[200px]"
                                >
                                  响应模型：{log.responseModel}
                                </button>
                              )}

                              {log.processedPlugins && log.processedPlugins.length > 0 && (
                                <span
                                  title={`处理插件：${log.processedPlugins.join('、')}`}
                                  className="inline-block text-[11px] text-[#666666] underline decoration-dotted underline-offset-2 cursor-default"
                                >
                                  已处理
                                </span>
                              )}

                              {modelInfoPopoverId === log.id &&
                                (log.actualModel || log.responseModel) && (
                                  <div className="absolute left-0 top-full mt-1.5 z-30 w-64 p-3 rounded-md bg-white border border-[#EAEAEA] shadow-lg text-xs space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[#888888]">请求模型</span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopy(log.model!, '已复制请求模型')}
                                        className="font-mono text-[#1A1A1A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <span className="truncate max-w-[140px]">{log.model}</span>
                                        <Copy className="w-3 h-3 shrink-0 text-[#888888]" />
                                      </button>
                                    </div>
                                    {log.actualModel && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[#888888]">实际模型</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopy(log.actualModel!, '已复制实际模型')
                                          }
                                          className="font-mono text-[#1A1A1A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <span className="truncate max-w-[140px]">
                                            {log.actualModel}
                                          </span>
                                          <Copy className="w-3 h-3 shrink-0 text-[#888888]" />
                                        </button>
                                      </div>
                                    )}
                                    {log.responseModel && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[#888888]">响应模型</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopy(log.responseModel!, '已复制响应模型')
                                          }
                                          className="font-mono text-[#92400E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <span className="truncate max-w-[140px]">
                                            {log.responseModel}
                                          </span>
                                          <Copy className="w-3 h-3 shrink-0" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                            </div>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 4. 流 */}
                      {visibleCols.stream && (
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                          {log.streamMode ? (
                            <div>
                              <div className="inline-flex items-center gap-1 text-xs text-[#333333]">
                                <span>{log.streamMode}</span>
                                {log.streamError && (
                                  <span
                                    title={log.streamError.detail}
                                    className="text-[#991B1B] inline-flex items-center cursor-help"
                                  >
                                    <AlertCircle className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-[#888888] mt-0.5">
                                {log.tokensPerSec && log.tokensPerSec > 0
                                  ? `${log.tokensPerSec} t/s`
                                  : '—'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 5. Tokens */}
                      {visibleCols.tokens && (
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap tabular-nums">
                          {hasCallFields && hasTokens ? (
                            <div>
                              <div className="font-mono text-xs text-[#1A1A1A]">
                                {(log.inputTokens ?? 0).toLocaleString()} /{' '}
                                {(log.outputTokens ?? 0).toLocaleString()}
                              </div>
                              {((log.cacheReadTokens ?? 0) > 0 ||
                                (log.cacheWriteTokens ?? 0) > 0) && (
                                <div className="text-[11px] font-mono text-[#666666] mt-0.5 flex items-center gap-2">
                                  {(log.cacheReadTokens ?? 0) > 0 && (
                                    <span>缓存 ↓ {log.cacheReadTokens!.toLocaleString()}</span>
                                  )}
                                  {(log.cacheWriteTokens ?? 0) > 0 && (
                                    <span>↑ {log.cacheWriteTokens!.toLocaleString()}</span>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 6. 费用 */}
                      {visibleCols.cost && (
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap tabular-nums">
                          {hasCallFields ? (
                            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#1A1A1A]">
                              {log.paymentSource === 'subscription' && (
                                <span title="订阅" className="text-[#92400E]">
                                  <Crown className="w-3.5 h-3.5" />
                                </span>
                              )}
                              {log.paymentSource === 'wallet' && (
                                <span title="钱包" className="text-[#888888]">
                                  <Wallet className="w-3.5 h-3.5" />
                                </span>
                              )}
                              <span className={isErrorRow ? 'text-[#888888]' : 'text-[#1A1A1A]'}>
                                {formatUsdCost(log.cost)}
                              </span>
                              {log.hasToolSurcharge && (
                                <span title="包含工具调用附加费" className="text-[#666666]">
                                  <Wrench className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 7. 耗时 */}
                      {visibleCols.latency && (
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap tabular-nums">
                          {(log.type === 'consume' || log.type === 'error') &&
                          log.latencySec !== undefined &&
                          latencyMeta ? (
                            <div className="inline-flex items-stretch gap-2">
                              <span className={`w-[2.5px] rounded-full ${latencyMeta.bar}`} />
                              <div className="text-[11px] font-mono leading-snug">
                                {log.streamMode === '流' && frtMeta && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[#888888] font-sans">首字</span>
                                    <span className={`font-medium ${frtMeta.text}`}>
                                      {log.firstTokenSec!.toFixed(1)}s
                                    </span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[#888888] font-sans">耗时</span>
                                  <span className={`font-medium ${latencyMeta.text}`}>
                                    {log.latencySec.toFixed(1)}s
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[#999999]">-</span>
                          )}
                        </td>
                      )}

                      {/* 8. 详情 */}
                      {visibleCols.detail && (
                        <td className="py-3.5 px-4 align-middle">
                          <button
                            type="button"
                            onClick={() => setDetailLog(log)}
                            className="text-left inline-flex items-center gap-1 text-xs text-[#333333] hover:text-[#1A1A1A] hover:underline transition cursor-pointer max-w-[240px]"
                          >
                            <span className="truncate">{log.summary}</span>
                            {log.extraSummaryCount && log.extraSummaryCount > 0 && (
                              <span className="text-[11px] font-mono text-[#888888] shrink-0">
                                +{log.extraSummaryCount}
                              </span>
                            )}
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 底部分页栏（与 API 密钥页及工作台其他表格保持一致） */}
        <div className="px-4 py-3 border-t border-[#EAEAEA] bg-[#FAFAFA] flex flex-wrap items-center justify-between gap-3 text-xs text-[#666666]">
          <span className="tabular-nums">共 {filteredLogs.length} 条记录</span>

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

      {/* ================= 日志详情弹窗 ================= */}
      <LogDetailModal
        log={detailLog}
        onClose={() => setDetailLog(null)}
        onCopy={handleCopy}
      />

      {/* ================= 导出日志弹窗 ================= */}
      <ExportLogsModal
        open={exportOpen}
        defaultStart={applied.start}
        defaultEnd={applied.end}
        activeFilterSummary={activeFilterSummary}
        onClose={() => setExportOpen(false)}
        onExport={handleExportCsv}
      />
    </div>
  );
};
