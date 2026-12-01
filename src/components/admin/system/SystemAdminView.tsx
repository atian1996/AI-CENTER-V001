import React, { useMemo, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { PlatformSystemConfig } from '../../../types';
import { formatTodayDate } from '../../../utils/syncedStorage';
import {
  Settings,
  ShieldCheck,
  Download,
  Save,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Bell,
  Lock,
  FileJson,
  FileSpreadsheet,
  RotateCcw
} from 'lucide-react';

export const SystemAdminView: React.FC = () => {
  const { systemConfig, setSystemConfig, auditLogs, addAuditLog, showToast } = useApp();

  const [draftConfig, setDraftConfig] = useState<PlatformSystemConfig>(systemConfig);
  const [logSearch, setLogSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('全部');

  const modules = useMemo(() => {
    const set = new Set<string>();
    auditLogs.forEach((l) => set.add(l.module));
    return ['全部', ...Array.from(set)];
  }, [auditLogs]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (moduleFilter !== '全部' && log.module !== moduleFilter) return false;
      if (q) {
        const hit =
          log.operator.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q) ||
          log.target.toLowerCase().includes(q) ||
          log.module.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [auditLogs, logSearch, moduleFilter]);

  const handleSaveConfig = () => {
    if (draftConfig.newUserBonusAmount < 0 || Number.isNaN(draftConfig.newUserBonusAmount)) {
      showToast('新用户注册赠送金额不能为负数');
      return;
    }
    setSystemConfig(draftConfig);
    addAuditLog(
      '系统管理',
      '更新平台审核与运营策略',
      `社区先审后发:${draftConfig.requirePostAudit ? '开' : '关'} / 任务审核:${draftConfig.requireTaskAudit ? '开' : '关'} / 资产审核:${draftConfig.requireAssetAudit ? '开' : '关'}`
    );
    showToast('系统策略配置已保存并立即生效');
  };

  const handleResetDraft = () => {
    setDraftConfig(systemConfig);
    showToast('已恢复当前生效配置');
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = ['ID', '时间', '操作人', '所属模块', '操作动作', '目标对象', '执行结果', '来源IP'];
    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((l) =>
      [l.id, l.time, l.operator, l.module, l.action, l.target, l.result, l.ip].map(escapeCsv).join(',')
    );
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    triggerDownload(
      new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }),
      `audit-logs-${formatTodayDate()}.csv`
    );
    addAuditLog('系统管理', '导出审计日志 (CSV)', `共 ${filteredLogs.length} 条记录`);
    showToast(`已导出 ${filteredLogs.length} 条审计日志 (CSV)`);
  };

  const handleExportJson = () => {
    const jsonContent = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        total: filteredLogs.length,
        configSnapshot: systemConfig,
        logs: filteredLogs
      },
      null,
      2
    );
    triggerDownload(
      new Blob([jsonContent], { type: 'application/json;charset=utf-8;' }),
      `audit-logs-${formatTodayDate()}.json`
    );
    addAuditLog('系统管理', '导出审计日志 (JSON)', `共 ${filteredLogs.length} 条记录`);
    showToast(`已导出 ${filteredLogs.length} 条审计日志 (JSON)`);
  };

  const toggleItems: {
    key: keyof Pick<
      PlatformSystemConfig,
      'requirePostAudit' | 'requireTaskAudit' | 'requireAssetAudit' | 'allowPublicRegistration' | 'announcementEnabled' | 'maintenanceMode'
    >;
    title: string;
    desc: string;
    danger?: boolean;
  }[] = [
    {
      key: 'requirePostAudit',
      title: '社区发帖先审后发',
      desc: '开启后，用户在前台发布的新帖默认进入「待审核」队列，需在社区管理审核通过后展示'
    },
    {
      key: 'requireTaskAudit',
      title: '任务大厅发布审核',
      desc: '开启后，雇主新发布的悬赏任务默认进入「审核中」状态，经管理员初审后上架大厅'
    },
    {
      key: 'requireAssetAudit',
      title: '数据集 / Skill 上传审核',
      desc: '开启后，用户提交的开源数据集与 Skill 扩展包需经合规审核通过后方可上架集市'
    },
    {
      key: 'allowPublicRegistration',
      title: '开放新用户自助注册',
      desc: '控制前台注册入口是否对外部开发者开放自助创建账号'
    },
    {
      key: 'announcementEnabled',
      title: '启用全站公告横幅',
      desc: '控制是否在前台顶部展示运营通知或算力维护提醒'
    },
    {
      key: 'maintenanceMode',
      title: '平台只读维护模式',
      desc: '紧急升级时可启用，提示用户平台正在维护升级',
      danger: true
    }
  ];

  return (
    <div className="space-y-6">
      {/* 1. 平台策略与审核开关 */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-indigo-400" />
              <span>平台审核策略与全局运行参数</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              以下开关与前台社区发帖、任务发布、资产审核等核心业务流实时联动
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleResetDraft}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>重置修改</span>
            </button>
            <button
              onClick={handleSaveConfig}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shadow-sm shadow-indigo-600/20"
            >
              <Save className="w-3.5 h-3.5" />
              <span>保存配置</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {toggleItems.map((item) => {
            const enabled = Boolean(draftConfig[item.key]);
            return (
              <div
                key={item.key}
                className={`p-4 rounded-xl border transition flex items-start justify-between gap-4 ${
                  item.danger && enabled
                    ? 'bg-rose-950/20 border-rose-500/40'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    {item.danger ? (
                      <Lock className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                    <span>{item.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraftConfig((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                    enabled
                      ? item.danger
                        ? 'bg-rose-600'
                        : 'bg-indigo-600'
                      : 'bg-slate-700'
                  }`}
                  aria-label={item.title}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transform transition ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              <span>全站公告文案</span>
            </label>
            <input
              type="text"
              value={draftConfig.platformAnnouncement}
              onChange={(e) =>
                setDraftConfig((prev) => ({ ...prev, platformAnnouncement: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              新用户注册赠金（元）
            </label>
            <input
              type="number"
              min={0}
              value={draftConfig.newUserBonusAmount}
              onChange={(e) =>
                setDraftConfig((prev) => ({
                  ...prev,
                  newUserBonusAmount: Number(e.target.value)
                }))
              }
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* 2. 操作审计日志与真实导出 */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-400" />
              <span>平台安全操作审计日志</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              记录管理员配置变更、内容审核与资源调度关键操作，支持实时筛选与 CSV / JSON 导出
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>导出 CSV</span>
            </button>
            <button
              onClick={handleExportJson}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <FileJson className="w-3.5 h-3.5 text-indigo-400" />
              <span>导出 JSON</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="搜索操作人、动作或目标对象..."
              className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {modules.map((mod) => (
              <button
                key={mod}
                onClick={() => setModuleFilter(mod)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  moduleFilter === mod
                    ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-bold text-[11px]">
                <th className="py-3 px-4 min-w-[155px]">操作时间</th>
                <th className="py-3 px-3 min-w-[95px]">操作人</th>
                <th className="py-3 px-3 min-w-[95px]">所属模块</th>
                <th className="py-3 px-3 min-w-[140px]">操作动作</th>
                <th className="py-3 px-3 min-w-[200px]">目标对象</th>
                <th className="py-3 px-3 min-w-[80px]">执行结果</th>
                <th className="py-3 px-4 min-w-[100px]">来源 IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{log.time}</td>
                  <td className="py-3 px-3 font-bold text-slate-200">{log.operator}</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[11px]">
                      {log.module}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-white font-medium">{log.action}</td>
                  <td className="py-3 px-3 text-slate-300">{log.target}</td>
                  <td className="py-3 px-3">
                    {log.result === '成功' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        成功
                      </span>
                    )}
                    {log.result === '告警' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-bold">
                        <AlertTriangle className="w-3 h-3" />
                        告警
                      </span>
                    )}
                    {log.result === '失败' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[11px] font-bold">
                        <XCircle className="w-3 h-3" />
                        失败
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-400">{log.ip}</td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    暂无匹配的审计日志记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
