import React, { useEffect, useState } from 'react';
import { UsageLogItem, UsageLogType } from '../../data/mockUsageLogs';
import { X, Copy, Check, Download, AlertCircle } from 'lucide-react';

const TYPE_META: Record<UsageLogType, { label: string; colorClass: string }> = {
  consume: { label: '消耗', colorClass: 'text-[#166534]' },
  topup: { label: '充值', colorClass: 'text-[#1A1A1A]' },
  manage: { label: '管理', colorClass: 'text-[#666666]' },
  system: { label: '系统', colorClass: 'text-[#555555]' },
  error: { label: '错误', colorClass: 'text-[#991B1B]' },
  refund: { label: '退款', colorClass: 'text-[#334155]' },
  login: { label: '登录', colorClass: 'text-[#666666]' }
};

export const formatUsdCost = (cost?: number): string => {
  if (cost === undefined || cost === null) return '-';
  if (cost === 0) return '$0';
  if (cost >= 0.01) return `$${Number(cost.toFixed(6))}`;
  return `$${cost.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')}`;
};

interface LogDetailModalProps {
  log: UsageLogItem | null;
  onClose: () => void;
  onCopy: (text: string, msg: string) => void;
}

export const LogDetailModal: React.FC<LogDetailModalProps> = ({ log, onClose, onCopy }) => {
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

  const typeInfo = TYPE_META[log.type];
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
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] max-h-[88vh] bg-white rounded-md border border-[#EAEAEA] shadow-xl flex flex-col overflow-hidden text-[#1A1A1A]"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h3 className="text-base font-semibold text-[#1A1A1A]">日志详情</h3>
            <span
              className={`px-2 py-0.5 rounded bg-[#F5F5F5] border border-[#EAEAEA] text-xs font-semibold ${typeInfo.colorClass}`}
            >
              {typeInfo.label}
            </span>
            <span className="text-xs font-mono tabular-nums text-[#888888]">{log.createdAt}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭日志详情"
            className="p-1.5 rounded-md text-[#666666] hover:text-[#1A1A1A] hover:bg-[#F5F5F5] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-xs">
          {/* 1. 请求 ID / 上游请求 ID */}
          {(log.requestId || log.upstreamRequestId) && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">请求追踪标识</h4>
              <div className="rounded-md bg-[#F8F9FA] border border-[#EAEAEA] divide-y divide-[#EAEAEA]">
                {log.requestId && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[#666666] shrink-0">请求 ID</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs text-[#1A1A1A] truncate">
                        {log.requestId}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.requestId!, '已复制请求 ID')}
                        className="p-1 rounded-md text-[#666666] hover:text-[#1A1A1A] hover:bg-white cursor-pointer shrink-0"
                        title="复制请求 ID"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                {log.upstreamRequestId && (
                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                    <span className="text-[#666666] shrink-0">上游请求 ID</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs text-[#1A1A1A] truncate">
                        {log.upstreamRequestId}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.upstreamRequestId!, '已复制上游请求 ID')}
                        className="p-1 rounded-md text-[#666666] hover:text-[#1A1A1A] hover:bg-white cursor-pointer shrink-0"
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

          {/* 2. 基础元信息 */}
          {(log.tokenName || log.ipAddress || log.latencySec !== undefined) && (
            <section className="grid grid-cols-2 gap-3">
              {log.tokenName && (
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">令牌</div>
                  <div className="mt-1 font-medium text-[#1A1A1A] flex items-center justify-between gap-2">
                    <span className="truncate">{log.tokenName}</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.tokenName!, '已复制令牌名称')}
                      className="text-[#888888] hover:text-[#1A1A1A] cursor-pointer shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {log.ipAddress && (
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">IP 地址</div>
                  <div className="mt-1 font-mono text-xs text-[#1A1A1A]">{log.ipAddress}</div>
                </div>
              )}

              {log.latencySec !== undefined && (
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">响应时间</div>
                  <div className="mt-1 font-mono tabular-nums text-xs text-[#1A1A1A]">
                    {log.latencySec.toFixed(1)}s
                    {log.streamMode === '流' &&
                      log.firstTokenSec !== undefined &&
                      log.firstTokenSec > 0 && (
                        <span className="text-[#666666] ml-1.5">
                          (FRT {log.firstTokenSec.toFixed(2)}s)
                        </span>
                      )}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* 3. 响应模型或模型映射 */}
          {hasModelMapping && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">
                {log.responseModel ? '响应模型核对' : '模型映射'}
              </h4>
              <div className="rounded-md bg-[#FAFAFA] border border-[#EAEAEA] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#666666]">请求模型</span>
                  <button
                    type="button"
                    onClick={() => onCopy(log.model || '', '已复制请求模型')}
                    className="font-mono text-[#1A1A1A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{log.model}</span>
                    <Copy className="w-3 h-3 text-[#888888]" />
                  </button>
                </div>
                {log.actualModel && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#666666]">实际模型</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.actualModel!, '已复制实际模型')}
                      className="font-mono text-[#1A1A1A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{log.actualModel}</span>
                      <Copy className="w-3 h-3 text-[#888888]" />
                    </button>
                  </div>
                )}
                {log.upstreamModel && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#666666]">上游请求模型</span>
                    <button
                      type="button"
                      onClick={() => onCopy(log.upstreamModel!, '已复制上游请求模型')}
                      className="font-mono text-[#1A1A1A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{log.upstreamModel}</span>
                      <Copy className="w-3 h-3 text-[#888888]" />
                    </button>
                  </div>
                )}
                {log.responseModel && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#666666]">响应模型</span>
                      <button
                        type="button"
                        onClick={() => onCopy(log.responseModel!, '已复制响应模型')}
                        className="font-mono text-[#92400E] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{log.responseModel}</span>
                        <Copy className="w-3 h-3 text-[#92400E]" />
                      </button>
                    </div>
                    <p className="text-[11px] text-[#666666] pt-1.5 border-t border-[#EAEAEA] leading-relaxed">
                      上游返回的模型名与请求模型存在差异，模型别名或日期版本均可能导致该提示。
                    </p>
                  </>
                )}
              </div>
            </section>
          )}

          {/* 4. 退款详情 */}
          {log.refundDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">退款详情</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">任务 ID</span>
                  <span className="font-mono text-[#1A1A1A]">{log.refundDetail.taskId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">退回金额</span>
                  <span className="font-mono font-semibold text-[#166534]">
                    +{formatUsdCost(log.cost)}
                  </span>
                </div>
                <p className="text-[#555555] pt-1.5 border-t border-[#EAEAEA]">
                  {log.refundDetail.reason}
                </p>
              </div>
            </section>
          )}

          {/* 5. 额度调整详情 */}
          {log.quotaAdjustDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">额度调整详情</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">调整方式</span>
                  <span className="font-medium text-[#1A1A1A]">{log.quotaAdjustDetail.method}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#666666]">变动数额</span>
                  <span className="font-mono font-semibold text-[#166534]">
                    +${log.quotaAdjustDetail.amount.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-[#EAEAEA]">
                  <span className="text-[#666666]">调整前后额度</span>
                  <span className="font-mono text-[#1A1A1A]">
                    ${log.quotaAdjustDetail.beforeQuota.toFixed(2)} → $
                    {log.quotaAdjustDetail.afterQuota.toFixed(2)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 6. 登录信息 */}
          {log.loginInfo && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">登录信息</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#666666]">登录方式</span>
                  <span className="text-[#1A1A1A]">{log.loginInfo.method}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">IP 地址</span>
                  <span className="font-mono text-[#1A1A1A]">{log.loginInfo.ip}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">客户端</span>
                  <span className="text-[#1A1A1A]">{log.loginInfo.client}</span>
                </div>
              </div>
            </section>
          )}

          {/* 7. Token 明细 */}
          {hasTokens && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">Token 明细</h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">输入 Token</div>
                  <div className="mt-1 font-mono font-semibold text-[#1A1A1A]">
                    {(log.inputTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">输出 Token</div>
                  <div className="mt-1 font-mono font-semibold text-[#1A1A1A]">
                    {(log.outputTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">缓存读取 ↓</div>
                  <div className="mt-1 font-mono font-semibold text-[#1A1A1A]">
                    {(log.cacheReadTokens ?? 0).toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA]">
                  <div className="text-[11px] text-[#888888]">缓存写入 ↑</div>
                  <div className="mt-1 font-mono font-semibold text-[#1A1A1A]">
                    {(log.cacheWriteTokens ?? 0).toLocaleString()}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 8. 计费详情 */}
          {log.billingDetail && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">计费详情</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#666666]">计费模式</span>
                  <span className="font-medium text-[#1A1A1A]">{log.billingDetail.mode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">输入 / 输出单价（每百万 Token）</span>
                  <span className="font-mono text-[#1A1A1A]">
                    ${log.billingDetail.inputPricePerM} / ${log.billingDetail.outputPricePerM}
                  </span>
                </div>
                {log.billingDetail.cacheReadPricePerM !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-[#666666]">缓存读取单价（每百万 Token）</span>
                    <span className="font-mono text-[#1A1A1A]">
                      ${log.billingDetail.cacheReadPricePerM}
                    </span>
                  </div>
                )}
                {log.billingDetail.toolSurcharge && (
                  <div className="flex justify-between">
                    <span className="text-[#666666]">
                      工具调用附加费（{log.billingDetail.toolSurcharge.name} ×{' '}
                      {log.billingDetail.toolSurcharge.count}）
                    </span>
                    <span className="font-mono text-[#1A1A1A]">
                      +${log.billingDetail.toolSurcharge.cost}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-[#EAEAEA] font-semibold">
                  <span className="text-[#1A1A1A]">总费用</span>
                  <span className="font-mono text-[#1A1A1A]">{formatUsdCost(log.cost)}</span>
                </div>
              </div>
            </section>
          )}

          {/* 9. 订阅计费 */}
          {log.subscriptionBilling && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">订阅计费</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#666666]">订阅套餐</span>
                  <span className="font-medium text-[#1A1A1A]">
                    {log.subscriptionBilling.planName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">订阅实例</span>
                  <span className="font-mono text-[#1A1A1A]">
                    {log.subscriptionBilling.instanceId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">预扣费 / 结算差额 / 最终消耗</span>
                  <span className="font-mono text-[#1A1A1A]">
                    ${log.subscriptionBilling.preConsumed} /{' '}
                    {log.subscriptionBilling.settlementDiff} / $
                    {log.subscriptionBilling.finalConsumed}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-[#EAEAEA]">
                  <span className="text-[#666666]">订阅剩余额度</span>
                  <span className="font-mono font-semibold text-[#1A1A1A]">
                    ${log.subscriptionBilling.remainingQuota.toFixed(4)}
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 10. 流状态异常 */}
          {log.streamError && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#991B1B]">流状态异常</h4>
              <div className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] space-y-1.5 text-xs text-[#991B1B]">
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
                <p className="pt-1.5 border-t border-[#FECACA] leading-relaxed">
                  {log.streamError.detail}
                </p>
              </div>
            </section>
          )}

          {/* 11. 请求处理 */}
          {log.processedPlugins && log.processedPlugins.length > 0 && (
            <section className="space-y-2">
              <h4 className="text-xs font-semibold text-[#555555]">请求处理</h4>
              <div className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] text-xs text-[#333333]">
                已执行站点处理插件：{log.processedPlugins.join('、')}
              </div>
            </section>
          )}

          {/* 12. 内容 */}
          {log.content && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[#555555]">内容</h4>
                <button
                  type="button"
                  onClick={handleCopyContent}
                  className="inline-flex items-center gap-1 text-xs text-[#333333] hover:text-[#1A1A1A] hover:underline cursor-pointer"
                >
                  {copiedContent ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#166534]" />
                      <span className="text-[#166534]">已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>复制内容</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] text-xs font-mono text-[#1A1A1A] whitespace-pre-wrap break-words leading-relaxed">
                {log.content}
              </pre>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-[#555555] text-xs font-medium cursor-pointer"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportLogsModalProps {
  open: boolean;
  defaultStart: string;
  defaultEnd: string;
  activeFilterSummary: string[];
  onClose: () => void;
  onExport: (startMs: number, endMs: number) => void;
}

const MAX_EXPORT_SPAN_DAYS = 365;

export const ExportLogsModal: React.FC<ExportLogsModalProps> = ({
  open,
  defaultStart,
  defaultEnd,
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
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] bg-white rounded-md border border-[#EAEAEA] shadow-xl overflow-hidden text-[#1A1A1A]"
      >
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#1A1A1A]">导出使用日志</h3>
            <p className="text-xs text-[#666666] mt-0.5">
              导出为 CSV 文件（按时间从新到旧排列，「隐藏」模式不影响导出原文）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-[#666666] hover:bg-[#F5F5F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs">
          <div className="space-y-1.5">
            <label className="block font-semibold text-[#333333]">起始时间</label>
            <input
              type="datetime-local"
              step="1"
              value={startVal}
              onChange={(e) => setStartVal(e.target.value)}
              className="w-full h-9 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs font-mono tabular-nums outline-none focus:border-[#1A1A1A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-semibold text-[#333333]">结束时间</label>
            <input
              type="datetime-local"
              step="1"
              value={endVal}
              onChange={(e) => setEndVal(e.target.value)}
              className="w-full h-9 px-3 rounded-md bg-white border border-[#E0E0E0] text-xs font-mono tabular-nums outline-none focus:border-[#1A1A1A]"
            />
          </div>

          {errorMsg && (
            <div className="px-3.5 py-2.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeFilterSummary.length > 0 && (
            <div className="p-3 rounded-md bg-[#F8F9FA] border border-[#EAEAEA] text-xs text-[#666666] space-y-1">
              <div className="font-semibold text-[#333333]">当前生效的附加筛选条件将同步应用：</div>
              <div>{activeFilterSummary.join(' · ')}</div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[#EAEAEA] bg-[#FAFAFA] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-8 px-4 rounded-md bg-white border border-[#EAEAEA] hover:bg-[#F5F5F5] text-[#555555] text-xs font-medium cursor-pointer"
          >
            取消
          </button>
          <button
            type="button"
            disabled={Boolean(errorMsg)}
            onClick={() => {
              if (!errorMsg) onExport(startMs, endMs);
            }}
            className="h-8 px-4 rounded-md bg-[#1A1A1A] hover:bg-[#333333] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>导出 CSV</span>
          </button>
        </div>
      </div>
    </div>
  );
};
