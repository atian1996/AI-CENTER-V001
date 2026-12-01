import React, { useMemo, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import {
  CompetitionItem,
  TrainingClassAdminStatus,
  TrainingClassItem,
  TrainingClassMode
} from '../../../types';
import { getAdminClassStatus } from '../../../utils/trainingClassUtils';
import {
  Trophy,
  Calendar,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Search,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const PICKER_PAGE_SIZE = 10;

const getCompStatusBadge = (status: CompetitionItem['status']) => {
  if (status === 'ongoing') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        进行中
      </span>
    );
  }
  if (status === 'unstarted') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        未开始
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
      已结束
    </span>
  );
};

const getPickerStatusDot = (status: CompetitionItem['status']) => {
  if (status === 'ongoing') {
    return (
      <span className="inline-flex items-center gap-2 text-slate-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
        <span>进行中</span>
      </span>
    );
  }
  if (status === 'unstarted') {
    return (
      <span className="inline-flex items-center gap-2 text-slate-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
        <span>未开始</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-slate-400 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0" />
      <span>已结束</span>
    </span>
  );
};

const getClassStatusBadge = (status: TrainingClassAdminStatus) => {
  if (status === '报名中') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        报名中
      </span>
    );
  }
  if (status === '未开始') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        未开始
      </span>
    );
  }
  if (status === '已停止') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-300 border border-rose-500/25 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
        已停止
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 text-slate-400 border border-slate-700 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
      已结束
    </span>
  );
};

const getClassPickerStatusDot = (status: TrainingClassAdminStatus) => {
  if (status === '报名中') {
    return (
      <span className="inline-flex items-center gap-2 text-slate-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span>报名中</span>
      </span>
    );
  }
  if (status === '未开始') {
    return (
      <span className="inline-flex items-center gap-2 text-slate-200 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
        <span>未开始</span>
      </span>
    );
  }
  if (status === '已停止') {
    return (
      <span className="inline-flex items-center gap-2 text-rose-300 whitespace-nowrap">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
        <span>已停止</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2 text-slate-400 whitespace-nowrap">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-500 shrink-0" />
      <span>已结束</span>
    </span>
  );
};

const renderClassQuotaStatus = (cls: TrainingClassItem) => {
  const remaining = Math.max(0, cls.capacity - cls.enrolled);
  const isFull = remaining === 0;
  const isScarce = !isFull && remaining <= 5;

  return (
    <div className="inline-flex items-center gap-2 whitespace-nowrap font-mono tabular-nums">
      <span className="text-slate-200">
        {cls.enrolled} / {cls.capacity}
      </span>
      {isFull ? (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30">
          已满员
        </span>
      ) : isScarce ? (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25">
          仅剩 {remaining} 席
        </span>
      ) : (
        <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
          余位 {remaining} 席
        </span>
      )}
    </div>
  );
};

const getCompetitionCreatedAt = (comp: CompetitionItem, idx: number): string => {
  if (comp.createdAt) return comp.createdAt;
  const datePart = (comp.startTime || '2026-10-01 00:00:00').slice(0, 10);
  const hh = String(10 + (idx % 8)).padStart(2, '0');
  const mm = String(12 + ((idx * 7) % 45)).padStart(2, '0');
  const ss = String(15 + ((idx * 13) % 40)).padStart(2, '0');
  return `${datePart} ${hh}:${mm}:${ss}`;
};

export const HomeConfigAdminView: React.FC = () => {
  const {
    competitions,
    homeFeaturedCompetitionIds,
    setHomeFeaturedCompetitionIds,
    trainingClasses,
    homeFeaturedClassIds,
    setHomeFeaturedClassIds,
    showToast
  } = useApp();

  // ==========================================
  // 区块一：近期热门赛事选择器弹窗状态（1页10条，支持翻页/状态筛选/名称搜索/多选导入）
  // ==========================================
  const [compPickerOpen, setCompPickerOpen] = useState(false);
  const [compPickerSearch, setCompPickerSearch] = useState('');
  const [compPickerStatus, setCompPickerStatus] = useState<'all' | CompetitionItem['status']>('all');
  const [pickerSelectedIds, setPickerSelectedIds] = useState<string[]>([]);
  const [pickerPage, setPickerPage] = useState<number>(1);

  // ==========================================
  // 区块二：近期开班计划（从班次管理选择导入）弹窗状态
  // ==========================================
  const [classPickerOpen, setClassPickerOpen] = useState(false);
  const [classPickerSearch, setClassPickerSearch] = useState('');
  const [classPickerMode, setClassPickerMode] = useState<'all' | TrainingClassMode>('all');
  const [classPickerStatus, setClassPickerStatus] = useState<'all' | TrainingClassAdminStatus>('all');
  const [classPickerSelectedIds, setClassPickerSelectedIds] = useState<string[]>([]);
  const [classPickerPage, setClassPickerPage] = useState<number>(1);

  // ==========================================
  // 区块一：已选赛事计算与操作
  // ==========================================
  const configuredCompetitions = useMemo(() => {
    const map = new Map(competitions.map((c) => [c.id, c]));
    return homeFeaturedCompetitionIds
      .map((id) => map.get(id))
      .filter((c): c is CompetitionItem => Boolean(c));
  }, [competitions, homeFeaturedCompetitionIds]);

  const filteredPickerCompetitions = useMemo(() => {
    const q = compPickerSearch.trim().toLowerCase();
    return competitions.filter((comp) => {
      if (compPickerStatus !== 'all' && comp.status !== compPickerStatus) return false;
      if (q && !comp.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [competitions, compPickerSearch, compPickerStatus]);

  const pickerTotalPages = Math.max(
    1,
    Math.ceil(filteredPickerCompetitions.length / PICKER_PAGE_SIZE)
  );
  const safePickerPage = Math.min(pickerPage, pickerTotalPages);
  const paginatedPickerCompetitions = useMemo(() => {
    const start = (safePickerPage - 1) * PICKER_PAGE_SIZE;
    return filteredPickerCompetitions.slice(start, start + PICKER_PAGE_SIZE);
  }, [filteredPickerCompetitions, safePickerPage]);

  const allCurrentPageSelected =
    paginatedPickerCompetitions.length > 0 &&
    paginatedPickerCompetitions.every((c) => pickerSelectedIds.includes(c.id));

  const toggleSelectCurrentPageAll = () => {
    const pageIds = paginatedPickerCompetitions.map((c) => c.id);
    if (allCurrentPageSelected) {
      const pageSet = new Set(pageIds);
      setPickerSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setPickerSelectedIds((prev) => {
        const merged = [...prev];
        for (const id of pageIds) {
          if (!merged.includes(id)) merged.push(id);
        }
        return merged;
      });
    }
  };

  const openCompetitionPicker = () => {
    setPickerSelectedIds([...homeFeaturedCompetitionIds]);
    setCompPickerSearch('');
    setCompPickerStatus('all');
    setPickerPage(1);
    setCompPickerOpen(true);
  };

  const togglePickerCompetition = (compId: string) => {
    setPickerSelectedIds((prev) =>
      prev.includes(compId) ? prev.filter((id) => id !== compId) : [...prev, compId]
    );
  };

  const handleConfirmCompetitionPicker = () => {
    setHomeFeaturedCompetitionIds(pickerSelectedIds);
    setCompPickerOpen(false);
    showToast(`已成功导入 ${pickerSelectedIds.length} 场赛事至首页展示列表`);
  };

  const moveFeaturedCompetition = (index: number, direction: 'up' | 'down') => {
    setHomeFeaturedCompetitionIds((prev) => {
      const next = [...prev];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
  };

  const removeFeaturedCompetition = (compId: string, title: string) => {
    setHomeFeaturedCompetitionIds((prev) => prev.filter((id) => id !== compId));
    showToast(`已将赛事「${title}」从首页展示中移除`);
  };

  // ==========================================
  // 区块二：班次管理数据源、筛选与操作
  // ==========================================
  const activeTrainingClasses = useMemo(
    () => trainingClasses.filter((cls) => !cls.isDeleted),
    [trainingClasses]
  );

  const configuredClasses = useMemo(() => {
    const map = new Map(activeTrainingClasses.map((cls) => [cls.id, cls]));
    return homeFeaturedClassIds
      .map((id) => map.get(id))
      .filter((cls): cls is TrainingClassItem => Boolean(cls));
  }, [activeTrainingClasses, homeFeaturedClassIds]);

  const filteredPickerClasses = useMemo(() => {
    const q = classPickerSearch.trim().toLowerCase();
    return activeTrainingClasses.filter((cls) => {
      if (classPickerMode !== 'all' && cls.mode !== classPickerMode) return false;
      const adminStatus = getAdminClassStatus(cls);
      if (classPickerStatus !== 'all' && adminStatus !== classPickerStatus) return false;
      if (q && !cls.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [activeTrainingClasses, classPickerSearch, classPickerMode, classPickerStatus]);

  const classPickerTotalPages = Math.max(
    1,
    Math.ceil(filteredPickerClasses.length / PICKER_PAGE_SIZE)
  );
  const safeClassPickerPage = Math.min(classPickerPage, classPickerTotalPages);
  const paginatedPickerClasses = useMemo(() => {
    const start = (safeClassPickerPage - 1) * PICKER_PAGE_SIZE;
    return filteredPickerClasses.slice(start, start + PICKER_PAGE_SIZE);
  }, [filteredPickerClasses, safeClassPickerPage]);

  const allCurrentClassPageSelected =
    paginatedPickerClasses.length > 0 &&
    paginatedPickerClasses.every((cls) => classPickerSelectedIds.includes(cls.id));

  const toggleSelectCurrentClassPageAll = () => {
    const pageIds = paginatedPickerClasses.map((cls) => cls.id);
    if (allCurrentClassPageSelected) {
      const pageSet = new Set(pageIds);
      setClassPickerSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    } else {
      setClassPickerSelectedIds((prev) => {
        const merged = [...prev];
        for (const id of pageIds) {
          if (!merged.includes(id)) merged.push(id);
        }
        return merged;
      });
    }
  };

  const openClassPicker = () => {
    setClassPickerSelectedIds(configuredClasses.map((cls) => cls.id));
    setClassPickerSearch('');
    setClassPickerMode('all');
    setClassPickerStatus('all');
    setClassPickerPage(1);
    setClassPickerOpen(true);
  };

  const togglePickerClass = (classId: string) => {
    setClassPickerSelectedIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const handleConfirmClassPicker = () => {
    setHomeFeaturedClassIds(classPickerSelectedIds);
    setClassPickerOpen(false);
    showToast(`已成功导入 ${classPickerSelectedIds.length} 期班次至首页近期开班计划`);
  };

  const moveFeaturedClass = (index: number, direction: 'up' | 'down') => {
    setHomeFeaturedClassIds((prev) => {
      const validIds = prev.filter((id) => activeTrainingClasses.some((c) => c.id === id));
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= validIds.length) return prev;
      [validIds[index], validIds[targetIndex]] = [validIds[targetIndex], validIds[index]];
      return validIds;
    });
  };

  const removeFeaturedClass = (classId: string, name: string) => {
    setHomeFeaturedClassIds((prev) => prev.filter((id) => id !== classId));
    showToast(`已将班次「${name}」从首页近期开班计划中移除`);
  };

  return (
    <div className="space-y-6">
      {/* ========================================================
          区块一：近期热门赛事配置
         ======================================================== */}
      <section className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-black text-white">近期热门赛事配置</h2>
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-mono tabular-nums">
                  当前展示 {configuredCompetitions.length} 场
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                从赛事发布列表中选择需要在首页第二栏展示的热门赛事，并支持通过上移 / 下移调整前台展示顺序。
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCompetitionPicker}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>选择赛事</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-bold uppercase text-[11px]">
                <th className="py-3.5 px-4 w-20">展示排序</th>
                <th className="py-3.5 px-4 min-w-[260px]">赛事名称</th>
                <th className="py-3.5 px-4 min-w-[140px]">主办方</th>
                <th className="py-3.5 px-4 min-w-[100px]">赛事状态</th>
                <th className="py-3.5 px-4 min-w-[190px]">赛事时间</th>
                <th className="py-3.5 px-4 text-right min-w-[200px]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {configuredCompetitions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <Trophy className="w-8 h-8 mx-auto mb-2 opacity-35" />
                    <p className="text-sm font-bold text-slate-300">暂未配置首页展示赛事</p>
                    <p className="text-xs mt-1">请点击右上角「选择赛事」从已发布赛事中挑选展示</p>
                  </td>
                </tr>
              ) : (
                configuredCompetitions.map((comp, index) => (
                  <tr key={comp.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 text-indigo-300 font-mono font-bold text-[11px] tabular-nums">
                        {index + 1}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-white text-[13px] leading-snug">
                        {comp.title}
                      </div>
                      {comp.introduction?.awards?.[0]?.reward && (
                        <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-md">
                          主奖激励：{comp.introduction.awards[0].reward}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                      {comp.organizer}
                    </td>

                    <td className="py-3.5 px-4">{getCompStatusBadge(comp.status)}</td>

                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {comp.startTime.slice(0, 10)} ~ {comp.endTime.slice(0, 10)}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveFeaturedCompetition(index, 'up')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition ${
                            index === 0
                              ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                          }`}
                        >
                          <ArrowUp className="w-3 h-3" />
                          <span>上移</span>
                        </button>

                        <button
                          type="button"
                          disabled={index === configuredCompetitions.length - 1}
                          onClick={() => moveFeaturedCompetition(index, 'down')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition ${
                            index === configuredCompetitions.length - 1
                              ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                          }`}
                        >
                          <ArrowDown className="w-3 h-3" />
                          <span>下移</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => removeFeaturedCompetition(comp.id, comp.title)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>移除</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================
          区块二：近期开班计划配置（与赛事配置一致的选择导入模式）
         ======================================================== */}
      <section className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-sm font-black text-white">近期开班计划配置</h2>
                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-mono tabular-nums">
                  当前展示 {configuredClasses.length} 期
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                从班次管理列表中选择需要在首页第二栏展示的近期开班计划，并支持通过上移 / 下移调整前台展示顺序。
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openClassPicker}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>选择班次</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-bold uppercase text-[11px]">
                <th className="py-3.5 px-4 w-20">展示排序</th>
                <th className="py-3.5 px-4 min-w-[260px]">班次名称</th>
                <th className="py-3.5 px-4 min-w-[120px]">培训方式</th>
                <th className="py-3.5 px-4 min-w-[190px]">报名时间</th>
                <th className="py-3.5 px-4 min-w-[100px]">当前状态</th>
                <th className="py-3.5 px-4 min-w-[155px]">名额状态</th>
                <th className="py-3.5 px-4 text-right min-w-[200px]">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-slate-300">
              {configuredClasses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <Calendar className="w-8 h-8 mx-auto mb-2 opacity-35" />
                    <p className="text-sm font-bold text-slate-300">暂未配置首页展示班次</p>
                    <p className="text-xs mt-1">请点击右上角「选择班次」从班次管理列表中挑选导入</p>
                  </td>
                </tr>
              ) : (
                configuredClasses.map((cls, index) => {
                  const adminStatus = getAdminClassStatus(cls);
                  return (
                    <tr key={cls.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 text-indigo-300 font-mono font-bold text-[11px] tabular-nums">
                          {index + 1}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-[13px] leading-snug">
                          {cls.name}
                        </div>
                        {cls.city && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            地点：{cls.city}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                            cls.mode === '线上'
                              ? 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                              : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                          }`}
                        >
                          {cls.mode}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                        {cls.registrationStart.slice(0, 10)} ~ {cls.registrationEnd.slice(0, 10)}
                      </td>

                      <td className="py-3.5 px-4">{getClassStatusBadge(adminStatus)}</td>

                      <td className="py-3.5 px-4">{renderClassQuotaStatus(cls)}</td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => moveFeaturedClass(index, 'up')}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition ${
                              index === 0
                                ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                            }`}
                          >
                            <ArrowUp className="w-3 h-3" />
                            <span>上移</span>
                          </button>

                          <button
                            type="button"
                            disabled={index === configuredClasses.length - 1}
                            onClick={() => moveFeaturedClass(index, 'down')}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition ${
                              index === configuredClasses.length - 1
                                ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                            }`}
                          >
                            <ArrowDown className="w-3 h-3" />
                            <span>下移</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeFeaturedClass(cls.id, cls.name)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>移除</span>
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
      </section>

      {/* ========================================================
          弹窗一：从赛事发布中选择首页展示赛事（标准暗色表格，1页10条，支持翻页/状态筛选/名称搜索/多选导入）
         ======================================================== */}
      {compPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCompPickerOpen(false)}
        >
          <div
            className="w-full max-w-6xl rounded-2xl bg-[#182032] border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 弹窗标题栏 */}
            <div className="px-6 py-4 border-b border-slate-700/70 flex items-center justify-between shrink-0 bg-[#141b2b]">
              <div>
                <h3 className="text-sm font-black text-white">选择赛事导入</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  勾选需要展示在首页第二栏「近期热门赛事」的赛事，支持跨页多选，点击确定完成导入
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompPickerOpen(false)}
                className="text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 筛选与搜索区：按赛事名称搜索 + 按赛事状态筛选 */}
            <div className="px-6 py-3.5 border-b border-slate-700/70 bg-[#161e2e] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={compPickerSearch}
                    onChange={(e) => {
                      setCompPickerSearch(e.target.value);
                      setPickerPage(1);
                    }}
                    placeholder="按赛事名称搜索..."
                    className="w-full pl-9 pr-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">赛事状态：</span>
                  <select
                    value={compPickerStatus}
                    onChange={(e) => {
                      setCompPickerStatus(e.target.value as 'all' | CompetitionItem['status']);
                      setPickerPage(1);
                    }}
                    className="px-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-slate-100 font-medium outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">全部状态</option>
                    <option value="unstarted">未开始</option>
                    <option value="ongoing">进行中</option>
                    <option value="ended">已结束</option>
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-400 font-mono tabular-nums">
                共 {filteredPickerCompetitions.length} 条赛事 · 每页 {PICKER_PAGE_SIZE} 条
              </div>
            </div>

            {/* 赛事数据表格 */}
            <div className="flex-1 overflow-auto bg-[#1b2333]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[#222b3e] border-b border-slate-700/80 text-slate-300">
                  <tr>
                    <th className="py-3.5 px-4 w-12">
                      <input
                        type="checkbox"
                        checked={allCurrentPageSelected}
                        onChange={toggleSelectCurrentPageAll}
                        aria-label="全选当前页赛事"
                        className="w-3.5 h-3.5 rounded border-slate-600 bg-transparent accent-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4 font-medium min-w-[210px] border-r border-slate-700/40">
                      赛事名称
                    </th>
                    <th className="py-3.5 px-4 font-medium min-w-[190px]">赛事时间</th>
                    <th className="py-3.5 px-4 font-medium min-w-[110px]">赛事状态</th>
                    <th className="py-3.5 px-4 font-medium min-w-[160px]">主办方</th>
                    <th className="py-3.5 px-4 font-medium min-w-[88px]">状态</th>
                    <th className="py-3.5 px-4 font-medium min-w-[165px]">创建时间</th>
                    <th className="py-3.5 px-4 font-medium min-w-[90px]">创建者</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-slate-200">
                  {paginatedPickerCompetitions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400">
                        暂无符合筛选条件的赛事数据
                      </td>
                    </tr>
                  ) : (
                    paginatedPickerCompetitions.map((comp, rowIdx) => {
                      const isSelected = pickerSelectedIds.includes(comp.id);
                      const globalIdx = (safePickerPage - 1) * PICKER_PAGE_SIZE + rowIdx;
                      const createdAt = getCompetitionCreatedAt(comp, globalIdx);
                      const creator = comp.creator || 'admin';
                      const visibilityLabel = comp.isInternalOnly ? '隐藏' : '公开';

                      return (
                        <tr
                          key={comp.id}
                          onClick={() => togglePickerCompetition(comp.id)}
                          className={`transition cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-500/12 hover:bg-indigo-500/18'
                              : 'hover:bg-[#232c40]'
                          }`}
                        >
                          <td
                            className="py-3.5 px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => togglePickerCompetition(comp.id)}
                              aria-label={`选择 ${comp.title}`}
                              className="w-3.5 h-3.5 rounded border-slate-600 bg-transparent accent-indigo-500 cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="font-medium text-slate-100">{comp.title}</span>
                          </td>

                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-300 leading-relaxed whitespace-nowrap">
                            <div>{comp.startTime} ~</div>
                            <div>{comp.endTime}</div>
                          </td>

                          <td className="py-3.5 px-4">{getPickerStatusDot(comp.status)}</td>

                          <td className="py-3.5 px-4 text-slate-300">{comp.organizer}</td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-200">
                            {visibilityLabel}
                          </td>

                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                            {createdAt}
                          </td>

                          <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                            {creator}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 底部翻页 + 多选确定导入操作栏 */}
            <div className="px-6 py-3.5 border-t border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 bg-[#141b2b]">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums mr-1">
                  第 {safePickerPage} / {pickerTotalPages} 页
                </span>
                <button
                  type="button"
                  disabled={safePickerPage <= 1}
                  onClick={() => setPickerPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>上一页</span>
                </button>

                {Array.from({ length: pickerTotalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPickerPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                      pageNum === safePickerPage
                        ? 'bg-indigo-600 text-white border border-indigo-500'
                        : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safePickerPage >= pickerTotalPages}
                  onClick={() => setPickerPage((p) => Math.min(pickerTotalPages, p + 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>下一页</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-3">
                <span className="text-xs text-slate-400 font-mono">
                  已选 <span className="text-indigo-400 font-bold">{pickerSelectedIds.length}</span> 项
                </span>
                <button
                  type="button"
                  onClick={() => setCompPickerOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCompetitionPicker}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          弹窗二：从班次管理中选择首页展示班次（标准暗色表格，1页10条，支持翻页/筛选/搜索/多选导入）
         ======================================================== */}
      {classPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setClassPickerOpen(false)}
        >
          <div
            className="w-full max-w-6xl rounded-2xl bg-[#182032] border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 弹窗标题栏 */}
            <div className="px-6 py-4 border-b border-slate-700/70 flex items-center justify-between shrink-0 bg-[#141b2b]">
              <div>
                <h3 className="text-sm font-black text-white">选择班次导入</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  勾选需要展示在首页第二栏「近期开班计划」的培训班次，数据同步自「班次管理」，支持跨页多选
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClassPickerOpen(false)}
                className="text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 筛选与搜索区：按班次名称搜索 + 按培训方式 / 当前状态筛选 */}
            <div className="px-6 py-3.5 border-b border-slate-700/70 bg-[#161e2e] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 flex-wrap">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={classPickerSearch}
                    onChange={(e) => {
                      setClassPickerSearch(e.target.value);
                      setClassPickerPage(1);
                    }}
                    placeholder="按班次名称搜索..."
                    className="w-full pl-9 pr-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">培训方式：</span>
                  <select
                    value={classPickerMode}
                    onChange={(e) => {
                      setClassPickerMode(e.target.value as 'all' | TrainingClassMode);
                      setClassPickerPage(1);
                    }}
                    className="px-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-slate-100 font-medium outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">全部方式</option>
                    <option value="线上">线上</option>
                    <option value="线下">线下</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 whitespace-nowrap">当前状态：</span>
                  <select
                    value={classPickerStatus}
                    onChange={(e) => {
                      setClassPickerStatus(e.target.value as 'all' | TrainingClassAdminStatus);
                      setClassPickerPage(1);
                    }}
                    className="px-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-xs text-slate-100 font-medium outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="all">全部状态</option>
                    <option value="未开始">未开始</option>
                    <option value="报名中">报名中</option>
                    <option value="已停止">已停止</option>
                    <option value="已结束">已结束</option>
                  </select>
                </div>
              </div>

              <div className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                共 {filteredPickerClasses.length} 条班次 · 每页 {PICKER_PAGE_SIZE} 条
              </div>
            </div>

            {/* 班次数据表格：班次名称、培训方式、报名时间、当前状态、名额状态 */}
            <div className="flex-1 overflow-auto bg-[#1b2333]">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[#222b3e] border-b border-slate-700/80 text-slate-300">
                  <tr>
                    <th className="py-3.5 px-4 w-12">
                      <input
                        type="checkbox"
                        checked={allCurrentClassPageSelected}
                        onChange={toggleSelectCurrentClassPageAll}
                        aria-label="全选当前页班次"
                        className="w-3.5 h-3.5 rounded border-slate-600 bg-transparent accent-indigo-500 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4 font-medium min-w-[260px] border-r border-slate-700/40">
                      班次名称
                    </th>
                    <th className="py-3.5 px-4 font-medium min-w-[130px]">培训方式</th>
                    <th className="py-3.5 px-4 font-medium min-w-[200px]">报名时间</th>
                    <th className="py-3.5 px-4 font-medium min-w-[110px]">当前状态</th>
                    <th className="py-3.5 px-4 font-medium min-w-[165px]">名额状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50 text-slate-200">
                  {paginatedPickerClasses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400">
                        暂无符合筛选条件的班次数据
                      </td>
                    </tr>
                  ) : (
                    paginatedPickerClasses.map((cls) => {
                      const isSelected = classPickerSelectedIds.includes(cls.id);
                      const adminStatus = getAdminClassStatus(cls);

                      return (
                        <tr
                          key={cls.id}
                          onClick={() => togglePickerClass(cls.id)}
                          className={`transition cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-500/12 hover:bg-indigo-500/18'
                              : 'hover:bg-[#232c40]'
                          }`}
                        >
                          <td
                            className="py-3.5 px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => togglePickerClass(cls.id)}
                              aria-label={`选择 ${cls.name}`}
                              className="w-3.5 h-3.5 rounded border-slate-600 bg-transparent accent-indigo-500 cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-100 leading-snug">
                              {cls.name}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                                cls.mode === '线上'
                                  ? 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                                  : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                              }`}
                            >
                              {cls.city ? `${cls.mode} · ${cls.city}` : cls.mode}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-300 leading-relaxed whitespace-nowrap">
                            <div>{cls.registrationStart} ~</div>
                            <div>{cls.registrationEnd}</div>
                          </td>

                          <td className="py-3.5 px-4">{getClassPickerStatusDot(adminStatus)}</td>

                          <td className="py-3.5 px-4">{renderClassQuotaStatus(cls)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* 底部翻页 + 多选确定导入操作栏 */}
            <div className="px-6 py-3.5 border-t border-slate-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 bg-[#141b2b]">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums mr-1">
                  第 {safeClassPickerPage} / {classPickerTotalPages} 页
                </span>
                <button
                  type="button"
                  disabled={safeClassPickerPage <= 1}
                  onClick={() => setClassPickerPage((p) => Math.max(1, p - 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>上一页</span>
                </button>

                {Array.from({ length: classPickerTotalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setClassPickerPage(pageNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                      pageNum === safeClassPickerPage
                        ? 'bg-indigo-600 text-white border border-indigo-500'
                        : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={safeClassPickerPage >= classPickerTotalPages}
                  onClick={() => setClassPickerPage((p) => Math.min(classPickerTotalPages, p + 1))}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>下一页</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-3">
                <span className="text-xs text-slate-400 font-mono">
                  已选{' '}
                  <span className="text-indigo-400 font-bold">{classPickerSelectedIds.length}</span>{' '}
                  项
                </span>
                <button
                  type="button"
                  onClick={() => setClassPickerOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClassPicker}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  确定
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
