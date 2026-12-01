import React, { useMemo, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { AigcRaceWorkItem, CompetitionItem } from '../../../types';
import { formatNow } from '../../../utils/syncedStorage';
import {
  Trophy,
  Search,
  Edit3,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Trash2,
  Award,
  Sparkles,
  Plus,
  X,
  Save,
  Film,
  Users
} from 'lucide-react';

const STATUS_LABELS: Record<CompetitionItem['status'], { label: string; cls: string }> = {
  ongoing: { label: '进行中', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  unstarted: { label: '未开始', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  ended: { label: '已结束', cls: 'bg-slate-700/60 text-slate-300 border-slate-600' }
};

const WORK_STATUS_BADGE: Record<AigcRaceWorkItem['status'], string> = {
  通过: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  待审核: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  不通过: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
};

export const CompetitionAdminView: React.FC = () => {
  const {
    competitions,
    setCompetitions,
    aigcRaceWorks,
    auditAigcRaceWork,
    deleteAigcRaceWork,
    requestConfirm,
    showToast,
    addAuditLog,
    exitAdminMode,
    openCompetitionDetail
  } = useApp();

  const [activeTab, setActiveTab] = useState<'competitions' | 'aigc_works'>('competitions');

  // 赛事筛选与编辑状态
  const [compSearch, setCompSearch] = useState('');
  const [compStatusFilter, setCompStatusFilter] = useState<'all' | CompetitionItem['status']>('all');
  const [editingComp, setEditingComp] = useState<CompetitionItem | null>(null);
  const [editCompForm, setEditCompForm] = useState({
    title: '',
    organizer: '',
    status: 'ongoing' as CompetitionItem['status'],
    startTime: '',
    endTime: '',
    summary: ''
  });

  // AIGC 作品筛选与审核弹窗
  const [workSearch, setWorkSearch] = useState('');
  const [workStatusFilter, setWorkStatusFilter] = useState<'全部' | AigcRaceWorkItem['status']>('全部');
  const [workThemeFilter, setWorkThemeFilter] = useState<string>('全部');
  const [reviewingWork, setReviewingWork] = useState<AigcRaceWorkItem | null>(null);
  const [reviewForm, setReviewForm] = useState<{
    status: AigcRaceWorkItem['status'];
    reviewScore: string;
    reviewComment: string;
  }>({
    status: '通过',
    reviewScore: '88',
    reviewComment: ''
  });

  const filteredCompetitions = useMemo(() => {
    const q = compSearch.trim().toLowerCase();
    return competitions.filter((c) => {
      if (compStatusFilter !== 'all' && c.status !== compStatusFilter) return false;
      if (q) {
        const hitTitle = (c.title || '').toLowerCase().includes(q);
        const hitOrg = (c.organizer || '').toLowerCase().includes(q);
        const hitTags = (c.typeTags || []).some((t) => t.toLowerCase().includes(q));
        if (!hitTitle && !hitOrg && !hitTags) return false;
      }
      return true;
    });
  }, [competitions, compSearch, compStatusFilter]);

  const workThemes = useMemo(() => {
    const set = new Set<string>();
    aigcRaceWorks.forEach((w) => {
      if (w.theme) set.add(w.theme);
    });
    return ['全部', ...Array.from(set)];
  }, [aigcRaceWorks]);

  const filteredWorks = useMemo(() => {
    const q = workSearch.trim().toLowerCase();
    return aigcRaceWorks.filter((w) => {
      if (workStatusFilter !== '全部' && w.status !== workStatusFilter) return false;
      if (workThemeFilter !== '全部' && w.theme !== workThemeFilter) return false;
      if (q) {
        const hitTitle = (w.title || '').toLowerCase().includes(q);
        const hitAuthor = (w.author || '').toLowerCase().includes(q);
        const hitTools = (w.aiTools || '').toLowerCase().includes(q);
        if (!hitTitle && !hitAuthor && !hitTools) return false;
      }
      return true;
    });
  }, [aigcRaceWorks, workSearch, workStatusFilter, workThemeFilter]);

  const pendingWorksCount = useMemo(
    () => aigcRaceWorks.filter((w) => w.status === '待审核').length,
    [aigcRaceWorks]
  );

  const openEditCompetition = (comp: CompetitionItem) => {
    setEditingComp(comp);
    setEditCompForm({
      title: comp.title,
      organizer: comp.organizer,
      status: comp.status,
      startTime: comp.startTime,
      endTime: comp.endTime,
      summary: comp.introduction?.summary || ''
    });
  };

  const handleSaveCompetition = () => {
    if (!editingComp) return;
    if (!editCompForm.title.trim()) {
      showToast('请输入赛事标题');
      return;
    }
    if (editCompForm.startTime && editCompForm.endTime && editCompForm.endTime < editCompForm.startTime) {
      showToast('结束时间必须晚于开始时间');
      return;
    }
    setCompetitions((prev) =>
      prev.map((c) =>
        c.id === editingComp.id
          ? {
              ...c,
              title: editCompForm.title.trim(),
              organizer: editCompForm.organizer.trim() || c.organizer,
              status: editCompForm.status,
              startTime: editCompForm.startTime.trim() || c.startTime,
              endTime: editCompForm.endTime.trim() || c.endTime,
              introduction: {
                ...c.introduction,
                summary: editCompForm.summary.trim() || c.introduction.summary
              }
            }
          : c
      )
    );
    addAuditLog('赛事管理', '更新赛事配置', `${editCompForm.title.trim()} (${STATUS_LABELS[editCompForm.status].label})`);
    showToast(`赛事【${editCompForm.title.trim()}】配置已更新并同步至前台`);
    setEditingComp(null);
  };

  const handleQuickStatusChange = (comp: CompetitionItem, nextStatus: CompetitionItem['status']) => {
    if (comp.status === nextStatus) return;
    setCompetitions((prev) =>
      prev.map((c) => (c.id === comp.id ? { ...c, status: nextStatus } : c))
    );
    addAuditLog('赛事管理', '切换赛事状态', `${comp.title} -> ${STATUS_LABELS[nextStatus].label}`);
    showToast(`赛事【${comp.title}】状态已切换为「${STATUS_LABELS[nextStatus].label}」`);
  };

  const handleCreateQuickCompetition = () => {
    const newId = `comp-${Date.now()}`;
    const newComp: CompetitionItem = {
      id: newId,
      title: '2026 年度 AI 创新应用挑战赛',
      organizer: 'AI运营中心赛事组委会',
      organizerBadge: '官方主办',
      coverImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=80',
      bannerImage: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=1600&auto=format&fit=crop&q=80',
      startTime: formatNow(),
      endTime: '2026-12-31 23:59:59',
      status: 'unstarted',
      typeTags: ['AIGC生成赛'],
      tags: ['AIGC', '多模态', '视频生成'],
      viewsCount: 0,
      createdAt: formatNow(),
      creator: '管理员',
      introduction: {
        summary: '聚焦 AIGC 与多模态内容生成技术落地，面向全球开发者与创作者征集先锋作品。',
        schedule: [
          { stage: '报名与作品提交', time: '2026-12-01 ~ 2026-12-20', desc: '线上提交 AIGC 原创作品与工具链说明' },
          { stage: '专家评审与公示', time: '2026-12-21 ~ 2026-12-31', desc: '由专家评委与大众热度综合评定获奖名单' }
        ],
        awards: [
          { rank: '特等奖', reward: '¥30,000 + 算力卡', quota: '1 队' },
          { rank: '一等奖', reward: '¥15,000 + 证书', quota: '2 队' }
        ],
        evaluationStandards: ['创意独特性与叙事深度 (40%)', 'AI 工具链完成度与画面质量 (40%)', '传播热度与展示规范 (20%)'],
        organizingCommittee: [{ role: '主办单位', name: 'AI运营中心赛事组委会' }]
      },
      tracks: []
    };
    setCompetitions((prev) => [newComp, ...prev]);
    addAuditLog('赛事管理', '新建赛事', newComp.title);
    showToast(`已创建新赛事【${newComp.title}】，可点击编辑完善详情`);
    openEditCompetition(newComp);
  };

  const openReviewModal = (work: AigcRaceWorkItem) => {
    setReviewingWork(work);
    setReviewForm({
      status: work.status === '待审核' ? '通过' : work.status,
      reviewScore: String(work.reviewScore || 88),
      reviewComment: work.reviewComment || ''
    });
  };

  const handleSubmitReview = () => {
    if (!reviewingWork) return;
    const scoreNum = Number(reviewForm.reviewScore);
    if (Number.isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      showToast('专家评分需在 0 ~ 100 之间');
      return;
    }
    if (reviewForm.status === '不通过' && !reviewForm.reviewComment.trim()) {
      showToast('驳回作品时请填写具体审核意见');
      return;
    }
    const comment =
      reviewForm.reviewComment.trim() ||
      (reviewForm.status === '通过' ? '审核通过，作品质量与主题契合度优秀。' : '作品已更新评审意见。');
    auditAigcRaceWork(reviewingWork.id, reviewForm.status, comment, scoreNum);
    setReviewingWork(null);
  };

  const handleDeleteWork = (work: AigcRaceWorkItem) => {
    requestConfirm({
      title: '确认删除该参赛作品？',
      message: `删除作品【${work.title}】（作者：${work.author}）后，将同步从前台作品阅览大厅及选手我的作品列表移除，此操作不可撤销。`,
      confirmText: '确认删除',
      variant: 'danger',
      onConfirm: () => {
        deleteAigcRaceWork(work.id);
        addAuditLog('赛事管理', '删除 AIGC 参赛作品', work.title, '告警');
      }
    });
  };

  const openStandaloneAigcHall = (compId: string, tab: string = 'gallery') => {
    const url = `${window.location.origin}${window.location.pathname}?view=aigc-race&compId=${encodeURIComponent(compId)}&tab=${tab}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* 顶部指标卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">全部赛事活动</div>
            <div className="text-2xl font-black text-white mt-1 font-mono">{competitions.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Trophy className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">进行中赛事</div>
            <div className="text-2xl font-black text-emerald-400 mt-1 font-mono">
              {competitions.filter((c) => c.status === 'ongoing').length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">AIGC 参赛作品总数</div>
            <div className="text-2xl font-black text-white mt-1 font-mono">{aigcRaceWorks.length}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Film className="w-5 h-5" />
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">待审核作品</div>
            <div className="text-2xl font-black text-amber-400 mt-1 font-mono">{pendingWorksCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tab 切换与快捷操作 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            onClick={() => setActiveTab('competitions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'competitions'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>赛事列表与状态管理</span>
          </button>
          <button
            onClick={() => setActiveTab('aigc_works')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'aigc_works'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>AIGC 作品审核与评分</span>
            {pendingWorksCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-mono">
                {pendingWorksCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openStandaloneAigcHall(competitions[0]?.id || 'comp-01', 'gallery')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>打开 AIGC 作品大厅</span>
          </button>
          {activeTab === 'competitions' && (
            <button
              onClick={handleCreateQuickCompetition}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>新建赛事</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: 赛事列表与状态管理 */}
      {activeTab === 'competitions' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={compSearch}
                onChange={(e) => setCompSearch(e.target.value)}
                placeholder="搜索赛事名称、主办方或赛道标签..."
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center gap-2">
              {(['all', 'ongoing', 'unstarted', 'ended'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setCompStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    compStatusFilter === st
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st === 'all' ? '全部状态' : STATUS_LABELS[st].label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-bold text-[11px]">
                  <th className="py-3 px-4 min-w-[240px]">赛事名称与主办方</th>
                  <th className="py-3 px-3 min-w-[140px]">赛道模式</th>
                  <th className="py-3 px-3 min-w-[190px]">赛程周期</th>
                  <th className="py-3 px-3 min-w-[120px]">状态切换</th>
                  <th className="py-3 px-3 text-right min-w-[80px]">浏览量</th>
                  <th className="py-3 px-4 text-center min-w-[170px]">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredCompetitions.map((comp) => {
                  const statusMeta = STATUS_LABELS[comp.status] || STATUS_LABELS.ongoing;
                  return (
                    <tr key={comp.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={comp.coverImage}
                            alt={comp.title}
                            className="w-12 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-white line-clamp-1">{comp.title}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                              <Users className="w-3 h-3 text-slate-500" />
                              <span>{comp.organizer}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {(comp.typeTags || []).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-medium"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[11px] text-slate-300">
                        <div>{comp.startTime}</div>
                        <div className="text-slate-500">~ {comp.endTime}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <select
                          value={comp.status}
                          onChange={(e) =>
                            handleQuickStatusChange(comp, e.target.value as CompetitionItem['status'])
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border outline-none cursor-pointer bg-slate-950 ${statusMeta.cls}`}
                        >
                          <option value="unstarted" className="bg-slate-900 text-slate-200">
                            未开始
                          </option>
                          <option value="ongoing" className="bg-slate-900 text-slate-200">
                            进行中
                          </option>
                          <option value="ended" className="bg-slate-900 text-slate-200">
                            已结束
                          </option>
                        </select>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-slate-300">
                        {(comp.viewsCount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditCompetition(comp)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1 cursor-pointer transition"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>编辑</span>
                          </button>
                          <button
                            onClick={() => {
                              exitAdminMode();
                              openCompetitionDetail(comp.id);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 font-bold flex items-center gap-1 cursor-pointer transition"
                          >
                            <Eye className="w-3 h-3" />
                            <span>前台预览</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredCompetitions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      未找到符合条件的赛事记录
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: AIGC 作品审核与评分 */}
      {activeTab === 'aigc_works' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-6 space-y-5">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={workSearch}
                onChange={(e) => setWorkSearch(e.target.value)}
                placeholder="搜索作品名称、参赛者或 AI 工具链..."
                className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={workThemeFilter}
                onChange={(e) => setWorkThemeFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 font-bold outline-none"
              >
                {workThemes.map((t) => (
                  <option key={t} value={t}>
                    命题：{t}
                  </option>
                ))}
              </select>

              {(['全部', '待审核', '通过', '不通过'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setWorkStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    workStatusFilter === st
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-bold text-[11px]">
                  <th className="py-3 px-4 min-w-[240px]">参赛作品</th>
                  <th className="py-3 px-3 min-w-[100px]">所属命题</th>
                  <th className="py-3 px-3 min-w-[100px]">参赛者</th>
                  <th className="py-3 px-3 min-w-[130px]">提交时间</th>
                  <th className="py-3 px-3 text-right min-w-[80px]">专家评分</th>
                  <th className="py-3 px-3 min-w-[90px]">审核状态</th>
                  <th className="py-3 px-4 text-center min-w-[170px]">评审操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredWorks.map((work) => (
                  <tr key={work.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={work.coverImage}
                          alt={work.title}
                          className="w-14 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-white line-clamp-1">{work.title}</div>
                          <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {work.aiTools}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px] font-medium">
                        {work.theme}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-medium text-slate-200">{work.author}</td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-400">
                      {work.submitTime}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-amber-300">
                      {work.reviewScore ? work.reviewScore.toFixed(1) : '--'}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-bold ${WORK_STATUS_BADGE[work.status]}`}
                      >
                        {work.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => openReviewModal(work)}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>审核评分</span>
                        </button>
                        <button
                          onClick={() => handleDeleteWork(work)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 cursor-pointer transition"
                          title="删除作品"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredWorks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500">
                      暂无符合筛选条件的参赛作品
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 赛事编辑弹窗 */}
      {editingComp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-400" />
                <span>编辑赛事基础信息与赛程</span>
              </h3>
              <button
                onClick={() => setEditingComp(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold mb-1.5">赛事名称 *</label>
                <input
                  type="text"
                  value={editCompForm.title}
                  onChange={(e) => setEditCompForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">主办方</label>
                  <input
                    type="text"
                    value={editCompForm.organizer}
                    onChange={(e) => setEditCompForm((f) => ({ ...f, organizer: e.target.value }))}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">当前状态</label>
                  <select
                    value={editCompForm.status}
                    onChange={(e) =>
                      setEditCompForm((f) => ({
                        ...f,
                        status: e.target.value as CompetitionItem['status']
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500"
                  >
                    <option value="unstarted">未开始</option>
                    <option value="ongoing">进行中</option>
                    <option value="ended">已结束</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">开始时间</label>
                  <input
                    type="text"
                    value={editCompForm.startTime}
                    onChange={(e) => setEditCompForm((f) => ({ ...f, startTime: e.target.value }))}
                    placeholder="YYYY-MM-DD HH:mm:ss"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">结束时间</label>
                  <input
                    type="text"
                    value={editCompForm.endTime}
                    onChange={(e) => setEditCompForm((f) => ({ ...f, endTime: e.target.value }))}
                    placeholder="YYYY-MM-DD HH:mm:ss"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1.5">赛事简介</label>
                <textarea
                  rows={3}
                  value={editCompForm.summary}
                  onChange={(e) => setEditCompForm((f) => ({ ...f, summary: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingComp(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleSaveCompetition}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>保存并同步</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AIGC 作品审核与评分弹窗 */}
      {reviewingWork && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                <span>评审作品：{reviewingWork.title}</span>
              </h3>
              <button
                onClick={() => setReviewingWork(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div className="flex gap-4 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <img
                  src={reviewingWork.coverImage}
                  alt={reviewingWork.title}
                  className="w-28 h-20 rounded-lg object-cover border border-slate-700 shrink-0"
                />
                <div className="space-y-1 min-w-0">
                  <div className="text-slate-200 font-bold">
                    命题：{reviewingWork.theme} · 作者：{reviewingWork.author}
                  </div>
                  <div className="text-slate-400 line-clamp-2">{reviewingWork.summary}</div>
                  <div className="text-[11px] text-indigo-300 font-mono">
                    工具链：{reviewingWork.aiTools}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">审核结论</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, status: '通过' }))}
                      className={`py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        reviewForm.status === '通过'
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>通过</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, status: '不通过' }))}
                      className={`py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        reviewForm.status === '不通过'
                          ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>不通过</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1.5">专家综合评分 (0-100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={reviewForm.reviewScore}
                    onChange={(e) => setReviewForm((f) => ({ ...f, reviewScore: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1.5">
                  审核评语 {reviewForm.status === '不通过' && <span className="text-rose-400">*</span>}
                </label>
                <textarea
                  rows={3}
                  value={reviewForm.reviewComment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, reviewComment: e.target.value }))}
                  placeholder="填写评语或修改建议，将同步展示于选手「我的作品」查看弹窗中..."
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-3">
              <button
                onClick={() => setReviewingWork(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                onClick={handleSubmitReview}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>提交评审结果</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
