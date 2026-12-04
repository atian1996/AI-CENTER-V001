import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import {
  createInitialUsageLogs,
  UsageLogItem,
  UsageLogType
} from '../../../data/mockUsageLogs';
import { formatUsdCost } from '../../workspace/UsageLogModals';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  ChevronUp,
  Copy,
  Crown,
  Download,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  RotateCcw,
  Search,
  Server,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
  Wallet,
  Wrench,
  X
} from 'lucide-react';

type AdminLogColKey =
  | 'channel'
  | 'user'
  | 'token'
  | 'model'
  | 'stream'
  | 'tokens'
  | 'cost'
  | 'latency'
  | 'detail';

const ADMIN_LOG_COLUMNS: { key: AdminLogColKey; label: string; adminAllOnly?: boolean }[] = [
  { key: 'channel', label: '渠道', adminAllOnly: true },
  { key: 'user', label: '用户', adminAllOnly: true },
  { key: 'token', label: '令牌' },
  { key: 'model', label: '模型' },
  { key: 'stream', label: '流' },
  { key: 'tokens', label: 'Token' },
  { key: 'cost', label: '费用' },
  { key: 'latency', label: '耗时' },
  { key: 'detail', label: '详情' }
];

const DEFAULT_ADMIN_VISIBLE_COLS: Record<AdminLogColKey, boolean> = {
  channel: true,
  user: true,
  token: true,
  model: true,
  stream: true,
  tokens: true,
  cost: true,
  latency: true,
  detail: true
};

const ADMIN_VISIBLE_COLS_KEY = 'xctf_admin_usage_log_visible_cols_v1';

const LOG_TYPE_OPTIONS: {
  value: 'all' | UsageLogType;
  label: string;
  deprecated?: boolean;
}[] = [
  { value: 'all', label: '所有类型' },
  { value: 'topup', label: '充值' },
  { value: 'consume', label: '消耗' },
  { value: 'manage', label: '管理', deprecated: true },
  { value: 'system', label: '系统' },
  { value: 'error', label: '错误' },
  { value: 'refund', label: '退款' },
  { value: 'login', label: '登录', deprecated: true }
];

const TYPE_DISPLAY: Record<UsageLogType, { label: string; colorClass: string; badgeClass: string }> =
  {
    consume: {
      label: '消耗',
      colorClass: 'text-emerald-400',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
    },
    topup: {
      label: '充值',
      colorClass: 'text-cyan-400',
      badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
    },
    manage: {
      label: '管理',
      colorClass: 'text-orange-400',
      badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30'
    },
    system: {
      label: '系统',
      colorClass: 'text-purple-400',
      badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
    },
    error: {
      label: '错误',
      colorClass: 'text-rose-400',
      badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
    },
    refund: {
      label: '退款',
      colorClass: 'text-sky-400',
      badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
    },
    login: {
      label: '登录',
      colorClass: 'text-teal-400',
      badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30'
    }
  };

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50, 100];
const MAX_EXPORT_SPAN_DAYS = 365;
const CURRENT_ADMIN_USERNAME = 'root';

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

const matchWildcardQuery = (target: string | undefined, rawQuery: string): boolean => {
  const q = rawQuery.trim();
  if (!q) return true;
  if (!target) return false;
  const t = target.toLowerCase();
  if (!q.includes('%')) {
    return t === q.toLowerCase() || t.includes(q.toLowerCase());
  }
  const core = q.replace(/%/g, '').toLowerCase();
  const startsWild = q.startsWith('%');
  const endsWild = q.endsWith('%');
  if (startsWild && endsWild) return t.includes(core);
  if (startsWild) return t.endsWith(core);
  if (endsWild) return t.startsWith(core);
  return t.includes(core);
};

interface AdminFilterSnapshot {
  start: string;
  end: string;
  model: string;
  type: 'all' | UsageLogType;
  tokenName: string;
  userName: string;
  channelId: string;
  requestId: string;
  upstreamRequestId: string;
}

const getLatencyColor = (sec: number) => {
  if (sec <= 3) return { bar: 'bg-emerald-400', text: 'text-emerald-300' };
  if (sec <= 8) return { bar: 'bg-amber-400', text: 'text-amber-300' };
  return { bar: 'bg-rose-400', text: 'text-rose-300' };
};

// ==========================================
// 管理员版日志详情弹窗（含用户、渠道、重试链路、请求转换、策略决策、计费路径）
// ==========================================
interface AdminLogDetailModalProps {
  log: UsageLogItem | null;
  showAdminBlocks: boolean;
  onClose: () => void;
  onCopy: (text: string, msg: string) => void;
  onOpenUserModal: (log: UsageLogItem) => void;
}

const AdminLogDetailModal: React.FC<AdminLogDetailModalProps> = ({
  log,
  showAdminBlocks,
  onClose,
  onCopy,
  onOpenUserModal
}) => {
  const [copiedContent, setCopiedContent] = useState(false);

  useEffect(() => {
    if (!log) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [log, onClose]);

  if (!log) return null;

  const typeInfo = TYPE_DISPLAY[log.type];
  const hasTokens =
    (log.inputTokens ?? 0) > 0 ||
    (log.outputTokens ?? 0) > 0 ||
    (log.cacheReadTokens ?? 0) > 0 ||
    (log.cacheWriteTokens ?? 0) > 0;
  const hasModelMapping = Boolean(log.actualModel || log.responseModel);

  const handleCopyContent = () => {
    if (!log.content) return;
    onCopy(log.content, '已复制日志正文内容');
    setCopiedContent(true);
    setTimeout(() => setCopiedContent(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-[660px] max-h-[88vh] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-100"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 bg-slate-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <h3 className="text-base font-bold text-white">日志详情</h3>
            <span
              className={`px-2 py-0.5 rounded-md border text-xs font-semibold ${typeInfo.badgeClass}`}
            >
              {typeInfo.label}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-400">{log.createdAt}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭日志详情"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
          {/* 1. 请求 ID / 上游请求 ID */}
          {(log.requestId || log.upstreamRequestId) && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">请求追踪标识</h4>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 divide-y divide-slate-800/80">
                {log.requestId && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-400 shrink-0">请求 ID</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-slate-100 truncate">{log.requestId}</span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.requestId!, '已复制请求 ID')}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                        title="复制请求 ID"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                {log.upstreamRequestId && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-slate-400 shrink-0">上游请求 ID</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-slate-100 truncate">
                        {log.upstreamRequestId}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.upstreamRequestId!, '已复制上游请求 ID')}
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                        title="复制上游请求 ID"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 2. 用户与渠道（管理员专属） */}
          {showAdminBlocks && (log.userName || log.channelId !== undefined) && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">用户与渠道</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {log.userName && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <div className="text-[11px] text-slate-500">发起用户</div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenUserModal(log)}
                        className="inline-flex items-center gap-1.5 font-semibold text-indigo-300 hover:text-indigo-200 hover:underline cursor-pointer truncate"
                      >
                        <UserIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{log.userName}</span>
                      </button>
                      {log.userId && (
                        <span className="text-[11px] font-mono text-slate-500 shrink-0">
                          {log.userId}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {log.channelId !== undefined && (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <div className="text-[11px] text-slate-500">处理渠道</div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onCopy(String(log.channelId), `已复制渠道 ID #${log.channelId}`)
                          }
                          title="点击复制渠道 ID"
                          className="px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono text-[11px] hover:bg-indigo-500/25 cursor-pointer shrink-0"
                        >
                          #{log.channelId}
                        </button>
                        <span className="font-medium text-slate-200 truncate">
                          {log.channelName || '未命名渠道'}
                        </span>
                      </div>
                      {log.channelAffinity && (
                        <span
                          title={`命中会话规则：${log.channelAffinity.ruleName}`}
                          className="text-amber-400 text-xs shrink-0"
                        >
                          ✦
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 重试链路 */}
              {log.retryChain && log.retryChain.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                    <GitBranch className="w-3.5 h-3.5 text-amber-400" />
                    <span>重试链路（共尝试 {log.retryChain.length} 次）</span>
                  </div>
                  <div className="space-y-1.5">
                    {log.retryChain.map((step, idx) => (
                      <div
                        key={`${step.channelId}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/90 border border-slate-800/80"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-mono text-slate-500">
                            尝试 {idx + 1}
                          </span>
                          <span className="font-mono text-[11px] text-indigo-300">
                            #{step.channelId}
                          </span>
                          <span className="text-slate-200 truncate">{step.channelName}</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          {step.httpStatus && (
                            <span
                              className={`px-1.5 py-0.5 rounded ${
                                step.status === 'success'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              HTTP {step.httpStatus}
                            </span>
                          )}
                          <span className="text-slate-400">{step.latencyMs}ms</span>
                        </div>
                        {step.reason && (
                          <div className="w-full text-[11px] text-rose-300/90 mt-0.5">
                            {step.reason}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 3. 基础元信息（不含分组） */}
          {(log.tokenName || log.ipAddress || log.latencySec !== undefined) && (
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {log.tokenName && (
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">令牌</div>
                  <div className="mt-1 font-medium text-slate-100 flex items-center justify-between gap-2">
                    <span className="truncate">{log.tokenName}</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.tokenName!, '已复制令牌名称')}
                      className="text-slate-500 hover:text-slate-200 cursor-pointer shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {log.ipAddress && (
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">IP 地址</div>
                  <div className="mt-1 font-mono text-slate-100">{log.ipAddress}</div>
                </div>
              )}

              {log.latencySec !== undefined && (
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">响应时间</div>
                  <div className="mt-1 font-mono tabular-nums text-slate-100">
                    {log.latencySec.toFixed(1)}s
                    {log.streamMode === '流' &&
                      log.firstTokenSec !== undefined &&
                      log.firstTokenSec > 0 && (
                        <span className="text-slate-400 ml-1.5">
                          (FRT {log.firstTokenSec.toFixed(2)}s)
                        </span>
                      )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 4. 请求转换（管理员专属） */}
          {showAdminBlocks && log.requestTransform && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">请求转换</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">请求路径</span>
                  <span className="font-mono text-slate-100">{log.requestTransform.path}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">格式转换</span>
                  <span className="text-slate-200">{log.requestTransform.formatFlow}</span>
                </div>
              </div>
            </section>
          )}

          {/* 5. 请求策略决策（管理员专属） */}
          {showAdminBlocks && log.policyDecisions && log.policyDecisions.length > 0 && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">请求策略决策</h4>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 divide-y divide-slate-800/80">
                {log.policyDecisions.map((step, idx) => (
                  <div key={idx} className="px-3.5 py-2.5 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-semibold ${
                          step.isStopRetry ? 'text-amber-400' : 'text-slate-100'
                        }`}
                      >
                        {step.decision}
                      </span>
                      {step.channelId !== undefined && (
                        <span className="font-mono text-[11px] text-indigo-300">
                          #{step.channelId}
                        </span>
                      )}
                      {step.httpStatus !== undefined && (
                        <span
                          className={`px-1.5 py-0.2 rounded font-mono text-[10px] ${
                            step.httpStatus >= 200 && step.httpStatus < 300
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          HTTP {step.httpStatus}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      {step.attempt !== undefined && <span>尝试 {step.attempt}</span>}
                      {step.elapsedMs !== undefined && <span>累计 {step.elapsedMs}ms</span>}
                      {step.ruleName && (
                        <span className="text-amber-300 font-sans">规则：{step.ruleName}</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                      <span>来源：{step.source}</span>
                      {step.healthAction && (
                        <span
                          className={
                            step.healthAction === '不变' ? 'text-slate-500' : 'text-amber-300'
                          }
                        >
                          健康处理：{step.healthAction}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. 响应模型或模型映射 */}
          {hasModelMapping && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">
                {log.responseModel ? '响应模型核对' : '模型映射'}
              </h4>
              <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-400">请求模型</span>
                  <button
                    type="button"
                    onClick={() => onCopy(log.model || '', '已复制请求模型')}
                    className="font-mono text-slate-100 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{log.model}</span>
                    <Copy className="w-3 h-3 text-slate-500" />
                  </button>
                </div>
                {log.actualModel && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">实际模型</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.actualModel!, '已复制实际模型')}
                      className="font-mono text-slate-100 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{log.actualModel}</span>
                      <Copy className="w-3 h-3 text-slate-500" />
                    </button>
                  </div>
                )}
                {log.upstreamModel && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">上游请求模型</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.upstreamModel!, '已复制上游请求模型')}
                      className="font-mono text-slate-100 hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{log.upstreamModel}</span>
                      <Copy className="w-3 h-3 text-slate-500" />
                    </button>
                  </div>
                )}
                {log.responseModel && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">响应模型</span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.responseModel!, '已复制响应模型')}
                        className="font-mono text-amber-300 font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{log.responseModel}</span>
                        <Copy className="w-3 h-3 text-amber-400" />
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-400 pt-1.5 border-t border-slate-800 leading-relaxed">
                      上游返回的模型名与请求模型存在差异，模型别名或日期版本均可能导致该提示。
                    </p>
                  </>
                )}
              </div>
            </section>
          )}

          {/* 7. 退款详情 */}
          {log.refundDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">退款详情</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">任务 ID</span>
                  <span className="font-mono text-slate-100">{log.refundDetail.taskId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">退回金额</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    +{formatUsdCost(log.cost)}
                  </span>
                </div>
                <p className="text-slate-300 pt-1.5 border-t border-slate-800">
                  {log.refundDetail.reason}
                </p>
              </div>
            </section>
          )}

          {/* 8. 额度调整详情 */}
          {log.quotaAdjustDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">额度调整详情</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">调整方式</span>
                  <span className="font-medium text-slate-100">{log.quotaAdjustDetail.method}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">变动数额</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    +${log.quotaAdjustDetail.amount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-slate-800">
                  <span className="text-slate-400">调整前后额度</span>
                  <span className="font-mono text-slate-100">
                    ${log.quotaAdjustDetail.beforeQuota.toFixed(2)} → $
                    {log.quotaAdjustDetail.afterQuota.toFixed(2)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 9. 登录信息 */}
          {log.loginInfo && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">登录信息</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">登录方式</span>
                  <span className="text-slate-100">{log.loginInfo.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">IP 地址</span>
                  <span className="font-mono text-slate-100">{log.loginInfo.ip}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">客户端</span>
                  <span className="text-slate-100">{log.loginInfo.client}</span>
                </div>
              </div>
            </section>
          )}

          {/* 10. Token 明细 */}
          {hasTokens && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">Token 明细</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">输入 Token</div>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {(log.inputTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">输出 Token</div>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {(log.outputTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">缓存读取 ↓</div>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {(log.cacheReadTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">缓存写入 ↑</div>
                  <div className="mt-1 font-mono font-semibold text-slate-100">
                    {(log.cacheWriteTokens ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 11. 计费详情（不含分组倍率，管理员可见计费路径） */}
          {log.billingDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">计费详情</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">计费模式</span>
                  <span className="font-medium text-slate-100">{log.billingDetail.mode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">输入 / 输出单价（每百万 Token）</span>
                  <span className="font-mono text-slate-100">
                    ${log.billingDetail.inputPricePerM} / ${log.billingDetail.outputPricePerM}
                  </span>
                </div>
                {log.billingDetail.cacheReadPricePerM !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">缓存读取单价（每百万 Token）</span>
                    <span className="font-mono text-slate-100">
                      ${log.billingDetail.cacheReadPricePerM}
                    </span>
                  </div>
                )}
                {log.billingDetail.cacheWritePricePerM !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">缓存写入单价（每百万 Token）</span>
                    <span className="font-mono text-slate-100">
                      ${log.billingDetail.cacheWritePricePerM}
                    </span>
                  </div>
                )}
                {log.billingDetail.toolSurcharge && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      工具调用附加费（{log.billingDetail.toolSurcharge.name} ×{' '}
                      {log.billingDetail.toolSurcharge.count}）
                    </span>
                    <span className="font-mono text-slate-100">
                      +${log.billingDetail.toolSurcharge.cost}
                    </span>
                  </div>
                )}
                {showAdminBlocks && log.billingPath && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">计费路径</span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[11px] text-slate-200">
                      {log.billingPath}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-800 font-semibold">
                  <span className="text-slate-200">总费用</span>
                  <span className="font-mono text-amber-300">{formatUsdCost(log.cost)}</span>
                </div>
              </div>
            </section>
          )}

          {/* 12. 订阅计费 */}
          {log.subscriptionBilling && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">订阅计费</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">订阅套餐</span>
                  <span className="font-medium text-slate-100">
                    {log.subscriptionBilling.planName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">订阅实例</span>
                  <span className="font-mono text-slate-100">
                    {log.subscriptionBilling.instanceId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">预扣费 / 结算差额 / 最终消耗</span>
                  <span className="font-mono text-slate-100">
                    ${log.subscriptionBilling.preConsumed} / {log.subscriptionBilling.settlementDiff}{' '}
                    / ${log.subscriptionBilling.finalConsumed}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-800">
                  <span className="text-slate-400">订阅剩余额度</span>
                  <span className="font-mono font-semibold text-emerald-300">
                    ${log.subscriptionBilling.remainingQuota.toFixed(4)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 13. 流状态异常 */}
          {log.streamError && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-rose-400">流状态异常</h4>
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1.5 text-rose-200">
                <div className="flex justify-between">
                  <span>状态 / 结束原因</span>
                  <span className="font-mono">
                    {log.streamError.status} · {log.streamError.finishReason}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>软错误数</span>
                  <span className="font-mono">{log.streamError.softErrors}</span>
                </div>
                <p className="pt-1.5 border-t border-rose-500/20 leading-relaxed">
                  {log.streamError.detail}
                </p>
              </div>
            </section>
          )}

          {/* 14. 请求处理 */}
          {log.processedPlugins && log.processedPlugins.length > 0 && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400">请求处理</h4>
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-200">
                已执行站点处理插件：{log.processedPlugins.join('、')}
              </div>
            </section>
          )}

          {/* 15. 内容 */}
          {log.content && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-400">内容</h4>
                <button
                  type="button"
                  onClick={handleCopyContent}
                  className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200 hover:underline cursor-pointer"
                >
                  {copiedContent ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>复制内容</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 whitespace-pre-wrap break-words leading-relaxed">
                {log.content}
              </pre>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 管理员导出日志弹窗
// ==========================================
interface AdminExportModalProps {
  open: boolean;
  defaultStart: string;
  defaultEnd: string;
  includeAdminCols: boolean;
  activeFilterSummary: string[];
  onClose: () => void;
  onExport: (startMs: number, endMs: number) => void;
}

const AdminExportLogsModal: React.FC<AdminExportModalProps> = ({
  open,
  defaultStart,
  defaultEnd,
  includeAdminCols,
  activeFilterSummary,
  onClose,
  onExport
}) => {
  const [startVal, setStartVal] = useState(defaultStart);
  const [endVal, setEndVal] = useState(defaultEnd);

  useEffect(() => {
    if (open) {
      setStartVal(defaultStart);
      setEndVal(defaultEnd);
    }
  }, [open, defaultStart, defaultEnd]);

  if (!open) return null;

  const startMs = startVal ? new Date(startVal).getTime() : NaN;
  const endMs = endVal ? new Date(endVal).getTime() : NaN;

  let errorMsg: string | null = null;
  if (!startVal || !endVal || Number.isNaN(startMs) || Number.isNaN(endMs)) {
    errorMsg = '请同时设置完整的起始时间与结束时间';
  } else if (endMs <= startMs) {
    errorMsg = '结束时间必须晚于开始时间';
  } else if (endMs - startMs > MAX_EXPORT_SPAN_DAYS * 24 * 60 * 60 * 1000) {
    errorMsg = `时间跨度不能超过 ${MAX_EXPORT_SPAN_DAYS} 天`;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-[460px] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/60 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">导出使用日志</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              导出为 CSV 文件（按时间倒序{includeAdminCols ? '，含用户与渠道列' : ''}
              ，「隐藏」模式不影响导出原文）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-300">起始时间</label>
            <input
              type="datetime-local"
              step="1"
              value={startVal}
              onChange={e => setStartVal(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-300">结束时间</label>
            <input
              type="datetime-local"
              step="1"
              value={endVal}
              onChange={e => setEndVal(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeFilterSummary.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">当前生效的附加筛选条件将同步应用：</div>
              <div>{activeFilterSummary.join(' · ')}</div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={Boolean(errorMsg)}
            onClick={() => {
              if (!errorMsg) onExport(startMs, endMs);
            }}
            className="h-8 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 后台模型管理 -> 使用日志 主视图
// ==========================================
export const ModelUsageLogsAdminView: React.FC = () => {
  const { showToast } = useApp();

  const [logs] = useState<UsageLogItem[]>(() => createInitialUsageLogs());

  // 管理员视图范围切换：全部 / 仅自己
  const [viewScope, setViewScope] = useState<'all' | 'self'>('all');
  const isAllScope = viewScope === 'all';

  const [draft, setDraft] = useState<AdminFilterSnapshot>(() => {
    const def = getDefaultTodayRange();
    return {
      start: def.start,
      end: def.end,
      model: '',
      type: 'all',
      tokenName: '',
      userName: '',
      channelId: '',
      requestId: '',
      upstreamRequestId: ''
    };
  });

  const [applied, setApplied] = useState<AdminFilterSnapshot>(() => {
    const def = getDefaultTodayRange();
    return {
      start: def.start,
      end: def.end,
      model: '',
      type: 'all',
      tokenName: '',
      userName: '',
      channelId: '',
      requestId: '',
      upstreamRequestId: ''
    };
  });

  const [expandedRow2, setExpandedRow2] = useState(false);
  const [privacyHidden, setPrivacyHidden] = useState(false);

  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [tempStart, setTempStart] = useState(draft.start);
  const [tempEnd, setTempEnd] = useState(draft.end);
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [modelInfoPopoverId, setModelInfoPopoverId] = useState<string | null>(null);

  const [visibleCols, setVisibleCols] = useState<Record<AdminLogColKey, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(ADMIN_VISIBLE_COLS_KEY);
      if (saved) return { ...DEFAULT_ADMIN_VISIBLE_COLS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return { ...DEFAULT_ADMIN_VISIBLE_COLS };
  });

  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [detailLog, setDetailLog] = useState<UsageLogItem | null>(null);
  const [userInfoLog, setUserInfoLog] = useState<UsageLogItem | null>(null);
  const [retryChainLog, setRetryChainLog] = useState<UsageLogItem | null>(null);
  const [affinityLog, setAffinityLog] = useState<UsageLogItem | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const dateRef = useRef<HTMLDivElement>(null);
  const typeRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_VISIBLE_COLS_KEY, JSON.stringify(visibleCols));
    } catch {
      // ignore
    }
  }, [visibleCols]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (dateRef.current && !dateRef.current.contains(t)) setDatePopoverOpen(false);
      if (typeRef.current && !typeRef.current.contains(t)) setTypeMenuOpen(false);
      if (viewRef.current && !viewRef.current.contains(t)) setViewMenuOpen(false);
      if (!t.closest('[data-admin-model-popover]')) setModelInfoPopoverId(null);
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
    if (isAllScope && draft.userName.trim()) cnt++;
    if (isAllScope && draft.channelId.trim()) cnt++;
    if (draft.requestId.trim()) cnt++;
    if (draft.upstreamRequestId.trim()) cnt++;
    return cnt;
  }, [draft, isAllScope]);

  const hasExtraFilter = useMemo(() => {
    return Boolean(
      draft.model.trim() ||
        draft.type !== 'all' ||
        draft.tokenName.trim() ||
        (isAllScope && draft.userName.trim()) ||
        (isAllScope && draft.channelId.trim()) ||
        draft.requestId.trim() ||
        draft.upstreamRequestId.trim() ||
        applied.model.trim() ||
        applied.type !== 'all' ||
        applied.tokenName.trim() ||
        (isAllScope && applied.userName.trim()) ||
        (isAllScope && applied.channelId.trim()) ||
        applied.requestId.trim() ||
        applied.upstreamRequestId.trim()
    );
  }, [draft, applied, isAllScope]);

  const executeSearch = (overrideDraft?: AdminFilterSnapshot) => {
    const target = overrideDraft || draft;
    const modelWildcardErr = validatePercentWildcard(target.model);
    if (modelWildcardErr) {
      showToast(modelWildcardErr);
      return;
    }
    if (isAllScope) {
      const userWildcardErr = validatePercentWildcard(target.userName);
      if (userWildcardErr) {
        showToast(userWildcardErr);
        return;
      }
      if (target.channelId.trim() && !/^\d+$/.test(target.channelId.trim())) {
        showToast('渠道 ID 请填写数字');
        return;
      }
    }

    const sMs = new Date(target.start).getTime();
    const eMs = new Date(target.end).getTime();
    if (Number.isFinite(sMs) && Number.isFinite(eMs) && eMs < sMs) {
      showToast('结束时间必须晚于开始时间');
      return;
    }

    setApplied({ ...target });
    setCurrentPage(1);
  };

  const handleReset = () => {
    const def = getDefaultTodayRange();
    const fresh: AdminFilterSnapshot = {
      start: def.start,
      end: def.end,
      model: '',
      type: 'all',
      tokenName: '',
      userName: '',
      channelId: '',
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
    setDraft(prev => ({ ...prev, start: startStr, end: endStr }));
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
    setDraft(prev => ({ ...prev, start: tempStart, end: tempEnd }));
    setDatePopoverOpen(false);
  };

  const scopedLogs = useMemo(() => {
    if (isAllScope) return logs;
    return logs.filter(l => (l.userName || CURRENT_ADMIN_USERNAME) === CURRENT_ADMIN_USERNAME);
  }, [logs, isAllScope]);

  const filteredLogs = useMemo(() => {
    const startMs = new Date(applied.start).getTime();
    const endMs = new Date(applied.end).getTime();

    return scopedLogs
      .filter(log => {
        const logMs = new Date(log.createdAt.replace(' ', 'T')).getTime();
        if (Number.isFinite(startMs) && logMs < startMs) return false;
        if (Number.isFinite(endMs) && logMs > endMs) return false;
        if (applied.type !== 'all' && log.type !== applied.type) return false;
        if (applied.model.trim() && !matchWildcardQuery(log.model, applied.model)) return false;
        if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) {
          return false;
        }
        if (
          isAllScope &&
          applied.userName.trim() &&
          !matchWildcardQuery(log.userName, applied.userName)
        ) {
          return false;
        }
        if (
          isAllScope &&
          applied.channelId.trim() &&
          String(log.channelId ?? '') !== applied.channelId.trim()
        ) {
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
  }, [scopedLogs, applied, isAllScope]);

  const stats = useMemo(() => {
    const startMs = new Date(applied.start).getTime();
    const endMs = new Date(applied.end).getTime();
    const sixtySecAgo = Date.now() - 60 * 1000;

    let totalUsageCost = 0;
    let rpm = 0;
    let tpm = 0;

    for (const log of scopedLogs) {
      if (log.type !== 'consume') continue;
      if (applied.model.trim() && !matchWildcardQuery(log.model, applied.model)) continue;
      if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) continue;
      if (
        isAllScope &&
        applied.userName.trim() &&
        !matchWildcardQuery(log.userName, applied.userName)
      ) {
        continue;
      }
      if (
        isAllScope &&
        applied.channelId.trim() &&
        String(log.channelId ?? '') !== applied.channelId.trim()
      ) {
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
  }, [scopedLogs, applied, isAllScope]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  const activeColumnsForMenu = useMemo(
    () => ADMIN_LOG_COLUMNS.filter(c => isAllScope || !c.adminAllOnly),
    [isAllScope]
  );

  const visibleColCount = useMemo(() => {
    let count = 1; // 时间列不可隐藏
    for (const col of activeColumnsForMenu) {
      if (visibleCols[col.key]) count++;
    }
    return count;
  }, [activeColumnsForMenu, visibleCols]);

  const handleExportCsv = (exportStartMs: number, exportEndMs: number) => {
    if (isExporting) {
      showToast('已有一个日志导出正在进行，请等它完成后再试。');
      return;
    }
    setIsExporting(true);

    const rowsToExport = scopedLogs
      .filter(log => {
        const ms = new Date(log.createdAt.replace(' ', 'T')).getTime();
        if (ms < exportStartMs || ms > exportEndMs) return false;
        if (applied.type !== 'all' && log.type !== applied.type) return false;
        if (applied.model.trim() && !matchWildcardQuery(log.model, applied.model)) return false;
        if (applied.tokenName.trim() && (log.tokenName || '') !== applied.tokenName.trim()) {
          return false;
        }
        if (
          isAllScope &&
          applied.userName.trim() &&
          !matchWildcardQuery(log.userName, applied.userName)
        ) {
          return false;
        }
        if (
          isAllScope &&
          applied.channelId.trim() &&
          String(log.channelId ?? '') !== applied.channelId.trim()
        ) {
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

    const headers = isAllScope
      ? [
          '时间',
          '类型',
          '渠道',
          '用户',
          '令牌',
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
        ]
      : [
          '时间',
          '类型',
          '令牌',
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
      ...rowsToExport.map(log => {
        const channelStr =
          log.channelId !== undefined ? `#${log.channelId} ${log.channelName || ''}`.trim() : '';
        const baseCells = [
          log.createdAt,
          TYPE_DISPLAY[log.type].label,
          ...(isAllScope ? [channelStr, log.userName || ''] : []),
          log.tokenName || '',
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
        ];
        return baseCells.map(escapeCsv).join(',');
      })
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
    items.push(`范围：${isAllScope ? '全部用户' : '仅自己'}`);
    if (applied.model.trim()) items.push(`模型：${applied.model.trim()}`);
    if (applied.type !== 'all') items.push(`类型：${TYPE_DISPLAY[applied.type].label}`);
    if (applied.tokenName.trim()) items.push(`令牌：${applied.tokenName.trim()}`);
    if (isAllScope && applied.userName.trim()) items.push(`用户：${applied.userName.trim()}`);
    if (isAllScope && applied.channelId.trim()) items.push(`渠道 ID：#${applied.channelId.trim()}`);
    if (applied.requestId.trim()) items.push(`请求 ID：${applied.requestId.trim()}`);
    if (applied.upstreamRequestId.trim()) items.push(`上游 ID：${applied.upstreamRequestId.trim()}`);
    return items;
  }, [applied, isAllScope]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executeSearch();
    }
  };

  return (
    <div className="space-y-5 text-slate-100">
      {/* ================= 筛选与统计控制台 ================= */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 sm:p-5 space-y-3.5 shadow-sm">
        {/* 顶部栏：视图切换（全部 / 仅自己） */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Server className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              {isAllScope
                ? '当前为管理员全局视图，展示全站用户的模型调用、渠道路由与扣费明细'
                : '当前为仅自己视图，仅展示当前管理员账户的个人使用记录'}
            </span>
          </div>

          <div className="inline-flex items-center rounded-xl bg-slate-950 border border-slate-800 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setViewScope('all');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                isAllScope
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              全部
            </button>
            <button
              type="button"
              onClick={() => {
                setViewScope('self');
                setCurrentPage(1);
              }}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                !isAllScope
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              仅自己
            </button>
          </div>
        </div>

        {/* 筛选第一行：时间范围、模型名称、类型、展开/收起 */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* 时间范围选择器 */}
          <div className="relative flex-1 min-w-[240px] max-w-[340px]" ref={dateRef}>
            <button
              type="button"
              onClick={() => {
                setTempStart(draft.start);
                setTempEnd(draft.end);
                setDatePopoverOpen(v => !v);
              }}
              className="w-full h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 hover:border-indigo-500 text-xs font-mono tabular-nums text-slate-100 flex items-center gap-2 transition cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">{formatDisplayRange(draft.start, draft.end)}</span>
            </button>

            {datePopoverOpen && (
              <div className="absolute left-0 mt-1.5 z-40 w-[330px] max-w-[92vw] bg-slate-900 rounded-xl border border-slate-700 shadow-2xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: 'today' as const, label: '今天' },
                    { key: '7d' as const, label: '7 天' },
                    { key: 'week' as const, label: '本周' },
                    { key: '30d' as const, label: '30 天' },
                    { key: 'month' as const, label: '本月' }
                  ].map(btn => (
                    <button
                      key={btn.key}
                      type="button"
                      onClick={() => applyQuickTimePreset(btn.key)}
                      className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-indigo-600 hover:text-white text-xs font-medium text-slate-300 transition cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5 pt-2.5 border-t border-slate-800 text-xs">
                  <div className="space-y-1">
                    <label className="text-slate-400 block">起始时间</label>
                    <input
                      type="datetime-local"
                      step="1"
                      value={tempStart}
                      onChange={e => setTempStart(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 font-mono tabular-nums text-slate-100 outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-slate-400 block">结束时间</label>
                    <input
                      type="datetime-local"
                      step="1"
                      value={tempEnd}
                      onChange={e => setTempEnd(e.target.value)}
                      className="w-full h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 font-mono tabular-nums text-slate-100 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDatePopoverOpen(false)}
                    className="h-7 px-3 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmManualDate}
                    className="h-7 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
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
            onChange={e => setDraft(prev => ({ ...prev, model: e.target.value }))}
            onKeyDown={handleInputKeyDown}
            placeholder="模型名称（支持 % 通配符）"
            title="默认按名称匹配；模糊查找可在关键词前后加 %，如 %gpt%"
            className="h-9 flex-1 min-w-[160px] max-w-[230px] px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
          />

          {/* 类型下拉单选 */}
          <div className="relative flex-1 min-w-[140px] max-w-[180px]" ref={typeRef}>
            <button
              type="button"
              onClick={() => setTypeMenuOpen(v => !v)}
              className="w-full h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 hover:border-indigo-500 text-xs text-slate-100 flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <span className="truncate">
                {LOG_TYPE_OPTIONS.find(o => o.value === draft.type)?.label || '所有类型'}
              </span>
              <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {typeMenuOpen && (
              <div className="absolute right-0 left-0 mt-1 z-40 bg-slate-900 rounded-xl border border-slate-700 shadow-2xl py-1">
                {LOG_TYPE_OPTIONS.map(opt => {
                  const active = draft.type === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDraft(prev => ({ ...prev, type: opt.value }));
                        setTypeMenuOpen(false);
                      }}
                      className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between hover:bg-slate-800 transition cursor-pointer ${
                        active ? 'bg-slate-800/80 font-semibold text-white' : 'text-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span>{opt.label}</span>
                        {opt.deprecated && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-500 text-[10px]">
                            已弃用
                          </span>
                        )}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 展开 / 收起第二行筛选项 */}
          <button
            type="button"
            onClick={() => setExpandedRow2(v => !v)}
            className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 hover:border-slate-600 text-xs text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ml-auto"
          >
            <span>{expandedRow2 ? '收起筛选' : '高级筛选'}</span>
            {row2FilledCount > 0 && (
              <span className="px-1.5 rounded bg-indigo-600 text-white text-[10px] font-mono font-semibold">
                {row2FilledCount}
              </span>
            )}
            {expandedRow2 ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>
        </div>

        {/* 筛选第二行（默认收起）：令牌名称、用户名、渠道 ID、请求 ID、上游请求 ID */}
        {expandedRow2 && (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              isAllScope ? 'lg:grid-cols-5' : 'lg:grid-cols-3'
            } gap-2.5 pt-2.5 border-t border-slate-800/80`}
          >
            <input
              type={privacyHidden ? 'password' : 'text'}
              value={draft.tokenName}
              onChange={e => setDraft(prev => ({ ...prev, tokenName: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="令牌名称"
              className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
            />

            {isAllScope && (
              <>
                <input
                  type={privacyHidden ? 'password' : 'text'}
                  value={draft.userName}
                  onChange={e => setDraft(prev => ({ ...prev, userName: e.target.value }))}
                  onKeyDown={handleInputKeyDown}
                  placeholder="用户名（支持 % 通配符）"
                  className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
                />
                <input
                  type="text"
                  value={draft.channelId}
                  onChange={e => setDraft(prev => ({ ...prev, channelId: e.target.value }))}
                  onKeyDown={handleInputKeyDown}
                  placeholder="渠道 ID（数字）"
                  className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs font-mono text-slate-100 placeholder:font-sans placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
                />
              </>
            )}

            <input
              type="text"
              value={draft.requestId}
              onChange={e => setDraft(prev => ({ ...prev, requestId: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="请求 ID"
              className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs font-mono text-slate-100 placeholder:font-sans placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
            />
            <input
              type="text"
              value={draft.upstreamRequestId}
              onChange={e => setDraft(prev => ({ ...prev, upstreamRequestId: e.target.value }))}
              onKeyDown={handleInputKeyDown}
              placeholder="上游请求 ID"
              className="h-9 px-3 rounded-xl bg-slate-950/90 border border-slate-700/80 text-xs font-mono text-slate-100 placeholder:font-sans placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
            />
          </div>
        )}

        {/* 第三行：统计指标 + 工具操作 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-800/80">
          {/* 左下角统计条：用量、RPM、TPM */}
          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            <div className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 inline-flex items-center gap-2">
              <span className="w-[2.5px] h-3.5 rounded-full bg-indigo-400" />
              <span className="text-slate-400">用量</span>
              <span className="font-mono font-bold text-white">
                {privacyHidden ? '••••' : formatUsdCost(stats.totalUsageCost)}
              </span>
            </div>

            <div className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 inline-flex items-center gap-2">
              <span className="w-[2.5px] h-3.5 rounded-full bg-emerald-400" />
              <span className="text-slate-400">RPM</span>
              <span className="font-mono font-bold text-white">{stats.rpm}</span>
            </div>

            <div className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 inline-flex items-center gap-2">
              <span className="w-[2.5px] h-3.5 rounded-full bg-amber-400" />
              <span className="text-slate-400">TPM</span>
              <span className="font-mono font-bold text-white">{stats.tpm.toLocaleString()}</span>
            </div>
          </div>

          {/* 右下角工具按钮组 */}
          <div className="flex flex-wrap items-center gap-2">
            {/* 隐藏 / 显示 */}
            <button
              type="button"
              onClick={() => setPrivacyHidden(v => !v)}
              title={privacyHidden ? '显示敏感名称与用量' : '隐藏令牌、用户名、渠道名与用量'}
              className={`w-8 h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                privacyHidden
                  ? 'bg-indigo-600 text-white border-indigo-500'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              {privacyHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>

            {/* 重置 */}
            <button
              type="button"
              disabled={!hasExtraFilter}
              onClick={handleReset}
              className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 disabled:opacity-45 disabled:cursor-not-allowed text-xs text-slate-300 hover:text-white font-medium inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置</span>
            </button>

            {/* 查看（切换列） */}
            <div className="relative" ref={viewRef}>
              <button
                type="button"
                onClick={() => setViewMenuOpen(v => !v)}
                className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>查看</span>
              </button>

              {viewMenuOpen && (
                <div className="absolute right-0 mt-1 z-40 w-36 bg-slate-900 rounded-xl border border-slate-700 shadow-2xl py-1">
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-800">
                    切换显示列
                  </div>
                  <div className="py-1">
                    {activeColumnsForMenu.map(col => (
                      <button
                        key={col.key}
                        type="button"
                        onClick={() =>
                          setVisibleCols(prev => ({ ...prev, [col.key]: !prev[col.key] }))
                        }
                        className="w-full px-3 py-1.5 text-left text-xs text-slate-200 hover:bg-slate-800 flex items-center justify-between transition cursor-pointer"
                      >
                        <span>{col.label}</span>
                        {visibleCols[col.key] && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 导出 */}
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="h-8 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 hover:text-white font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出</span>
            </button>

            {/* 搜索 */}
            <button
              type="button"
              onClick={() => executeSearch()}
              className="h-8 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold shadow-md shadow-indigo-600/20 inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span>搜索</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= 使用日志数据表格 ================= */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold text-[11px]">
                <th className="py-3.5 px-4 whitespace-nowrap min-w-[155px]">时间</th>
                {isAllScope && visibleCols.channel && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[170px]">渠道</th>
                )}
                {isAllScope && visibleCols.user && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[115px]">用户</th>
                )}
                {visibleCols.token && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[130px]">令牌</th>
                )}
                {visibleCols.model && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[175px]">模型</th>
                )}
                {visibleCols.stream && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[80px]">流</th>
                )}
                {visibleCols.tokens && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[125px]">Tokens</th>
                )}
                {visibleCols.cost && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[105px]">费用</th>
                )}
                {visibleCols.latency && (
                  <th className="py-3.5 px-3 whitespace-nowrap min-w-[105px]">耗时</th>
                )}
                {visibleCols.detail && (
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[180px]">详情</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={visibleColCount} className="py-16 px-6 text-center">
                    <p className="text-sm font-semibold text-slate-300">
                      当前筛选条件下暂无使用日志
                    </p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      默认显示今天 00:00:00 至当前时间后 1 小时内的记录，查看更早记录请调整时间范围并点击「搜索」
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map(log => {
                  const typeInfo = TYPE_DISPLAY[log.type];
                  const isErrorRow = log.type === 'error';
                  const isRefundRow = log.type === 'refund';
                  const hasCallFields =
                    log.type === 'consume' || log.type === 'error' || log.type === 'refund';

                  const rowBgClass = isErrorRow
                    ? 'bg-rose-500/[0.06] hover:bg-rose-500/[0.1]'
                    : isRefundRow
                      ? 'bg-sky-500/[0.06] hover:bg-sky-500/[0.1]'
                      : 'hover:bg-slate-800/40';

                  const latencyMeta =
                    log.latencySec !== undefined ? getLatencyColor(log.latencySec) : null;
                  const frtMeta =
                    log.firstTokenSec !== undefined && log.firstTokenSec > 0
                      ? getLatencyColor(log.firstTokenSec)
                      : null;
                  const hasTokens = (log.inputTokens ?? 0) > 0 || (log.outputTokens ?? 0) > 0;

                  return (
                    <tr key={log.id} className={`transition-colors ${rowBgClass}`}>
                      {/* 1. 时间 + 类型 */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="font-mono tabular-nums text-xs text-slate-100">
                          {log.createdAt}
                        </div>
                        <div className={`text-[11px] font-semibold mt-0.5 ${typeInfo.colorClass}`}>
                          {typeInfo.label}
                        </div>
                      </td>

                      {/* 2. 渠道（仅管理员全部视图可见） */}
                      {isAllScope && visibleCols.channel && (
                        <td className="py-3.5 px-3 align-middle">
                          {hasCallFields && log.channelId !== undefined ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(
                                      String(log.channelId),
                                      `已复制渠道 ID #${log.channelId}`
                                    )
                                  }
                                  title="点击复制渠道 ID"
                                  className="relative px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono text-[11px] hover:bg-indigo-500/25 transition cursor-pointer"
                                >
                                  #{log.channelId}
                                </button>

                                {log.channelAffinity && (
                                  <button
                                    type="button"
                                    onClick={() => setAffinityLog(log)}
                                    title={`命中会话规则：${log.channelAffinity.ruleName}（点击查看渠道亲和性）`}
                                    className="px-1 py-0.2 rounded text-amber-400 hover:bg-amber-500/15 text-xs leading-none cursor-pointer transition"
                                  >
                                    ✦
                                  </button>
                                )}

                                {log.retryChain && log.retryChain.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setRetryChainLog(log)}
                                    title="发生过重试，点击查看重试链路"
                                    className="p-0.5 rounded text-amber-300 hover:bg-amber-500/15 cursor-pointer transition"
                                  >
                                    <GitBranch className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate max-w-[170px]">
                                {privacyHidden ? '••••••' : log.channelName || '-'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 3. 用户（仅管理员全部视图可见） */}
                      {isAllScope && visibleCols.user && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          {log.userName ? (
                            <button
                              type="button"
                              onClick={() => setUserInfoLog(log)}
                              title="点击查看用户信息"
                              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-indigo-500/50 text-xs font-medium text-slate-200 hover:text-indigo-300 transition cursor-pointer"
                            >
                              <UserIcon className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{privacyHidden ? '••••' : log.userName}</span>
                            </button>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 4. 令牌 */}
                      {visibleCols.token && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          {hasCallFields && log.tokenName ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(log.tokenName!, `已复制令牌名称「${log.tokenName}」`)
                              }
                              title="点击复制令牌名称"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200 hover:text-white hover:underline transition cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span>{privacyHidden ? '••••' : log.tokenName}</span>
                            </button>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 5. 模型 */}
                      {visibleCols.model && (
                        <td className="py-3.5 px-3 align-middle">
                          {hasCallFields && log.model ? (
                            <div className="relative space-y-1" data-admin-model-popover>
                              <div className="flex items-center gap-1.5 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopy(log.model!, `已复制模型名称「${log.model}」`)
                                  }
                                  title="点击复制模型名称"
                                  className="font-mono text-xs text-indigo-300 hover:text-indigo-200 hover:underline transition cursor-pointer"
                                >
                                  {log.model}
                                </button>
                                {log.actualModel && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModelInfoPopoverId(prev =>
                                        prev === log.id ? null : log.id
                                      )
                                    }
                                    title="查看模型映射"
                                    className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                  >
                                    <GitBranch className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              {log.responseModel && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setModelInfoPopoverId(prev =>
                                      prev === log.id ? null : log.id
                                    )
                                  }
                                  className="block text-[11px] font-mono text-amber-300 hover:underline cursor-pointer truncate max-w-[190px]"
                                >
                                  响应模型：{log.responseModel}
                                </button>
                              )}

                              {log.processedPlugins && log.processedPlugins.length > 0 && (
                                <span
                                  title={`处理插件：${log.processedPlugins.join('、')}`}
                                  className="inline-block text-[11px] text-slate-400 underline decoration-dotted underline-offset-2 cursor-default"
                                >
                                  已处理
                                </span>
                              )}

                              {modelInfoPopoverId === log.id &&
                                (log.actualModel || log.responseModel) && (
                                  <div className="absolute left-0 top-full mt-1.5 z-30 w-64 p-3 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl text-xs space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-slate-400">请求模型</span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopy(log.model!, '已复制请求模型')}
                                        className="font-mono text-slate-100 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <span className="truncate max-w-[140px]">{log.model}</span>
                                        <Copy className="w-3 h-3 shrink-0 text-slate-500" />
                                      </button>
                                    </div>
                                    {log.actualModel && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-slate-400">实际模型</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopy(log.actualModel!, '已复制实际模型')
                                          }
                                          className="font-mono text-slate-100 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <span className="truncate max-w-[140px]">
                                            {log.actualModel}
                                          </span>
                                          <Copy className="w-3 h-3 shrink-0 text-slate-500" />
                                        </button>
                                      </div>
                                    )}
                                    {log.responseModel && (
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-slate-400">响应模型</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleCopy(log.responseModel!, '已复制响应模型')
                                          }
                                          className="font-mono text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer"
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
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 6. 流 */}
                      {visibleCols.stream && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          {log.streamMode ? (
                            <div>
                              <div className="inline-flex items-center gap-1 text-xs text-slate-200">
                                <span>{log.streamMode}</span>
                                {log.streamError && (
                                  <span
                                    title={log.streamError.detail}
                                    className="text-rose-400 inline-flex items-center cursor-help"
                                  >
                                    <AlertCircle className="w-3.5 h-3.5" />
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                                {log.tokensPerSec && log.tokensPerSec > 0
                                  ? `${log.tokensPerSec} t/s`
                                  : '—'}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 7. Tokens */}
                      {visibleCols.tokens && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap tabular-nums">
                          {hasCallFields && hasTokens ? (
                            <div>
                              <div className="font-mono text-xs text-slate-100">
                                {(log.inputTokens ?? 0).toLocaleString()} /{' '}
                                {(log.outputTokens ?? 0).toLocaleString()}
                              </div>
                              {((log.cacheReadTokens ?? 0) > 0 ||
                                (log.cacheWriteTokens ?? 0) > 0) && (
                                <div className="text-[11px] font-mono text-slate-400 mt-0.5 flex items-center gap-2">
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
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 8. 费用 */}
                      {visibleCols.cost && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap tabular-nums">
                          {hasCallFields ? (
                            <div className="inline-flex items-center gap-1.5 font-mono text-xs">
                              {log.paymentSource === 'subscription' && (
                                <span title="订阅" className="text-amber-400">
                                  <Crown className="w-3.5 h-3.5" />
                                </span>
                              )}
                              {log.paymentSource === 'wallet' && (
                                <span title="钱包" className="text-slate-400">
                                  <Wallet className="w-3.5 h-3.5" />
                                </span>
                              )}
                              <span
                                className={
                                  isRefundRow
                                    ? 'text-emerald-400 font-semibold'
                                    : isErrorRow
                                      ? 'text-slate-500'
                                      : 'text-amber-300 font-semibold'
                                }
                              >
                                {isRefundRow
                                  ? `+${formatUsdCost(log.cost)}`
                                  : formatUsdCost(log.cost)}
                              </span>
                              {log.hasToolSurcharge && (
                                <span title="包含工具调用附加费" className="text-slate-400">
                                  <Wrench className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 9. 耗时 */}
                      {visibleCols.latency && (
                        <td className="py-3.5 px-3 align-middle whitespace-nowrap tabular-nums">
                          {(log.type === 'consume' || log.type === 'error') &&
                          log.latencySec !== undefined &&
                          latencyMeta ? (
                            <div className="inline-flex items-stretch gap-2">
                              <span className={`w-[2.5px] rounded-full ${latencyMeta.bar}`} />
                              <div className="text-[11px] font-mono leading-snug">
                                {log.streamMode === '流' && frtMeta && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-slate-500 font-sans">首字</span>
                                    <span className={`font-medium ${frtMeta.text}`}>
                                      {log.firstTokenSec!.toFixed(1)}s
                                    </span>
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <span className="text-slate-500 font-sans">耗时</span>
                                  <span className={`font-medium ${latencyMeta.text}`}>
                                    {log.latencySec.toFixed(1)}s
                                  </span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>
                      )}

                      {/* 10. 详情 */}
                      {visibleCols.detail && (
                        <td className="py-3.5 px-4 align-middle">
                          <button
                            type="button"
                            onClick={() => setDetailLog(log)}
                            className="text-left inline-flex items-center gap-1 text-xs text-slate-300 hover:text-indigo-300 hover:underline transition cursor-pointer max-w-[230px]"
                          >
                            <span className="truncate">{log.summary}</span>
                            {log.extraSummaryCount && log.extraSummaryCount > 0 && (
                              <span className="text-[11px] font-mono text-slate-500 shrink-0">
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

        {/* 底部分页栏 */}
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <span className="tabular-nums">总计：{filteredLogs.length} 条记录</span>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span>每页行数</span>
              <select
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                aria-label="每页行数"
                className="h-7 px-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono tabular-nums text-slate-200 outline-none focus:border-indigo-500 cursor-pointer"
              >
                {PAGE_SIZE_OPTIONS.map(n => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(1)}
                aria-label="第一页"
                className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                aria-label="上一页"
                className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .slice(Math.max(0, safePage - 3), Math.min(totalPages, safePage + 2))
                .map(pageNum => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`w-7 h-7 rounded-lg border text-xs font-mono tabular-nums font-medium transition cursor-pointer ${
                      pageNum === safePage
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                aria-label="下一页"
                className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage(totalPages)}
                aria-label="最后一页"
                className="w-7 h-7 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 日志详情弹窗 ================= */}
      <AdminLogDetailModal
        log={detailLog}
        showAdminBlocks={isAllScope}
        onClose={() => setDetailLog(null)}
        onCopy={handleCopy}
        onOpenUserModal={log => setUserInfoLog(log)}
      />

      {/* ================= 用户信息弹窗 ================= */}
      {userInfoLog && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUserInfoLog(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[420px] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
          >
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-indigo-400" />
                <h3 className="text-sm font-bold text-white">用户信息</h3>
              </div>
              <button
                type="button"
                onClick={() => setUserInfoLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-base font-bold text-white">{userInfoLog.userName}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                    {userInfoLog.userId || 'U-00000'} · {userInfoLog.userStats?.email || '-'}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                  {userInfoLog.userStats?.status || '正常'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">当前余额</div>
                  <div className="mt-1 font-mono font-bold text-emerald-300 text-sm">
                    ${(userInfoLog.userStats?.balance ?? 0).toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">已用额度</div>
                  <div className="mt-1 font-mono font-bold text-amber-300 text-sm">
                    ${(userInfoLog.userStats?.usedQuota ?? 0).toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">请求次数</div>
                  <div className="mt-1 font-mono font-bold text-slate-100 text-sm">
                    {(userInfoLog.userStats?.requestCount ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800">
                <span className="text-slate-400">用户角色</span>
                <span className="text-slate-200 font-medium">
                  {userInfoLog.userStats?.role || '普通用户'}
                </span>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
              <button
                type="button"
                onClick={() => setUserInfoLog(null)}
                className="h-8 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 重试链路弹窗 ================= */}
      {retryChainLog && retryChainLog.retryChain && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRetryChainLog(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[480px] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
          >
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">渠道重试链路</h3>
              </div>
              <button
                type="button"
                onClick={() => setRetryChainLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5 text-xs">
              {retryChainLog.retryChain.map((step, idx) => (
                <div
                  key={`${step.channelId}-${idx}`}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
                        第 {idx + 1} 次
                      </span>
                      <span className="font-mono text-indigo-300">#{step.channelId}</span>
                      <span className="font-semibold text-slate-100 truncate">
                        {step.channelName}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono text-[10px] shrink-0 ${
                        step.status === 'success'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {step.status === 'success' ? '成功' : '失败'}
                      {step.httpStatus ? ` · ${step.httpStatus}` : ''}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">
                    耗时：{step.latencyMs} ms
                  </div>
                  {step.reason && <div className="text-[11px] text-rose-300">{step.reason}</div>}
                </div>
              ))}
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
              <button
                type="button"
                onClick={() => setRetryChainLog(null)}
                className="h-8 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 渠道亲和性弹窗 ================= */}
      {affinityLog && affinityLog.channelAffinity && (
        <div
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setAffinityLog(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[430px] bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden text-slate-100"
          >
            <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">渠道亲和性缓存统计</h3>
              </div>
              <button
                type="button"
                onClick={() => setAffinityLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between">
                <span className="text-slate-400">命中规则</span>
                <span className="font-semibold text-amber-300">
                  {affinityLog.channelAffinity.ruleName}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between">
                <span className="text-slate-400">绑定渠道</span>
                <span className="font-mono text-indigo-300">
                  #{affinityLog.channelId} {affinityLog.channelName}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex justify-between">
                <span className="text-slate-400">缓存键</span>
                <span className="font-mono text-slate-200 truncate max-w-[230px]">
                  {affinityLog.channelAffinity.cacheKey}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">累计命中次数</div>
                  <div className="mt-1 font-mono font-bold text-emerald-300 text-sm">
                    {affinityLog.channelAffinity.hitCount} 次
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                  <div className="text-[11px] text-slate-500">剩余 TTL</div>
                  <div className="mt-1 font-mono font-bold text-slate-100 text-sm">
                    {affinityLog.channelAffinity.ttlRemaining}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-800 bg-slate-950/60 flex justify-end">
              <button
                type="button"
                onClick={() => setAffinityLog(null)}
                className="h-8 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 导出日志弹窗 ================= */}
      <AdminExportLogsModal
        open={exportOpen}
        defaultStart={applied.start}
        defaultEnd={applied.end}
        includeAdminCols={isAllScope}
        activeFilterSummary={activeFilterSummary}
        onClose={() => setExportOpen(false)}
        onExport={handleExportCsv}
      />
    </div>
  );
};
