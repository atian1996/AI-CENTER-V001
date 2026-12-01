import React, { useEffect, useMemo, useState } from 'react';
import {
  CertificationItem,
  CertificationLevel,
  CertificationSystemId,
  TrainingClassFrontendStatus,
  TrainingClassItem,
  TrainingClassMode
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  formatDateToDayDot,
  getFrontendClassStatus
} from '../../utils/trainingClassUtils';
import { CertificationDetailView } from './CertificationDetailView';
import { TrainingClassDetailView } from './TrainingClassDetailView';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  MapPin,
  RotateCcw
} from 'lucide-react';

type PrimaryTabType = 'systems' | 'classes';
type SystemFilterValue = 'all' | CertificationSystemId;
type LevelFilterValue = 'all' | CertificationLevel;
type ModeFilterValue = 'all' | TrainingClassMode;
type RegStatusFilterValue = 'all' | TrainingClassFrontendStatus;

const LEVEL_OPTIONS: { value: LevelFilterValue; label: string }[] = [
  { value: 'all', label: '全部等级' },
  { value: '初级', label: '初级' },
  { value: '中级', label: '中级' },
  { value: '高级', label: '高级' }
];

const MODE_OPTIONS: { value: ModeFilterValue; label: string }[] = [
  { value: 'all', label: '全部方式' },
  { value: '线上', label: '线上' },
  { value: '线下', label: '线下' }
];

const REG_STATUS_OPTIONS: { value: TrainingClassFrontendStatus; label: string }[] = [
  { value: '未开始', label: '未开始' },
  { value: '报名中', label: '报名中' },
  { value: '已结束', label: '已结束' }
];

const CLASSES_PAGE_SIZE = 10;

export const TrainingCertificationView: React.FC = () => {
  const {
    trainingSystems,
    trainingCourses,
    trainingClasses,
    pendingTrainingClassId,
    setPendingTrainingClassId
  } = useApp();

  // 一级页面顶部 Tab：培训班次（默认） / 课程体系
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabType>('classes');

  // Tab 1（课程体系）筛选状态
  const [selectedSystem, setSelectedSystem] = useState<SystemFilterValue>('all');
  const [selectedLevel, setSelectedLevel] = useState<LevelFilterValue>('all');

  // Tab 2（培训班次）筛选与分页状态
  const [selectedMode, setSelectedMode] = useState<ModeFilterValue>('all');
  const [selectedRegStatus, setSelectedRegStatus] = useState<RegStatusFilterValue>('all');
  const [classPage, setClassPage] = useState<number>(1);

  // 二级详情页面状态（支持课程详情与班次详情互相跳转及精准返回）
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [returnToCourseId, setReturnToCourseId] = useState<string | null>(null);

  // 支持从首页「近期开班计划」等外部入口直达指定培训班次详情页
  useEffect(() => {
    if (!pendingTrainingClassId) return;
    setPrimaryTab('classes');
    setSelectedCourseId(null);
    setReturnToCourseId(null);
    setSelectedClassId(pendingTrainingClassId);
    setPendingTrainingClassId(null);
  }, [pendingTrainingClassId, setPendingTrainingClassId]);

  const selectedCourse = useMemo<CertificationItem | null>(
    () => (selectedCourseId ? trainingCourses.find((c) => c.id === selectedCourseId) || null : null),
    [selectedCourseId, trainingCourses]
  );

  const selectedClass = useMemo<TrainingClassItem | null>(
    () => (selectedClassId ? trainingClasses.find((c) => c.id === selectedClassId) || null : null),
    [selectedClassId, trainingClasses]
  );

  // 前台仅展示状态为「公开」的课程体系及其下的「公开」课程
  const visibleSystems = useMemo(
    () => trainingSystems.filter((sys) => sys.status !== 'hidden'),
    [trainingSystems]
  );

  const visibleSystemIds = useMemo(
    () => new Set(visibleSystems.map((s) => s.id)),
    [visibleSystems]
  );

  const visibleCourses = useMemo(
    () =>
      trainingCourses.filter(
        (c) => c.status !== 'hidden' && visibleSystemIds.has(c.systemId)
      ),
    [trainingCourses, visibleSystemIds]
  );

  const systemCounts = useMemo(() => {
    const counts: Record<string, number> = { all: visibleCourses.length };
    for (const sys of visibleSystems) {
      counts[sys.id] = visibleCourses.filter((c) => c.systemId === sys.id).length;
    }
    return counts;
  }, [visibleSystems, visibleCourses]);

  const filteredCourses = useMemo(() => {
    return visibleCourses.filter((course) => {
      if (selectedSystem !== 'all' && course.systemId !== selectedSystem) return false;
      if (selectedLevel !== 'all' && course.level !== selectedLevel) return false;
      return true;
    });
  }, [visibleCourses, selectedSystem, selectedLevel]);

  // Tab 2：公开且未逻辑删除的培训班次与筛选逻辑（后台“已停止”与“已结束”在前台统一归类为“已结束”）
  const visibleClasses = useMemo(
    () => trainingClasses.filter((cls) => !cls.isDeleted && cls.status !== 'hidden'),
    [trainingClasses]
  );

  const modeCounts = useMemo(() => {
    const base =
      selectedRegStatus === 'all'
        ? visibleClasses
        : visibleClasses.filter((c) => getFrontendClassStatus(c) === selectedRegStatus);
    return {
      all: base.length,
      线上: base.filter((c) => c.mode === '线上').length,
      线下: base.filter((c) => c.mode === '线下').length
    };
  }, [visibleClasses, selectedRegStatus]);

  const filteredClasses = useMemo(() => {
    return visibleClasses.filter((cls) => {
      if (selectedMode !== 'all' && cls.mode !== selectedMode) return false;
      if (selectedRegStatus !== 'all' && getFrontendClassStatus(cls) !== selectedRegStatus) {
        return false;
      }
      return true;
    });
  }, [visibleClasses, selectedMode, selectedRegStatus]);

  const totalClassPages = Math.max(1, Math.ceil(filteredClasses.length / CLASSES_PAGE_SIZE));
  const safeClassPage = Math.min(classPage, totalClassPages);
  const paginatedClasses = useMemo(() => {
    const start = (safeClassPage - 1) * CLASSES_PAGE_SIZE;
    return filteredClasses.slice(start, start + CLASSES_PAGE_SIZE);
  }, [filteredClasses, safeClassPage]);

  const activeSystemMeta = useMemo(() => {
    if (selectedSystem === 'all') {
      return { name: '全部课程体系' };
    }
    return visibleSystems.find((s) => s.id === selectedSystem) ?? { name: '全部课程体系' };
  }, [selectedSystem, visibleSystems]);

  const activeClassHeaderTitle = useMemo(() => {
    const parts: string[] = [];
    if (selectedMode !== 'all') parts.push(`${selectedMode}班次`);
    if (selectedRegStatus !== 'all') parts.push(selectedRegStatus);
    return parts.length > 0 ? parts.join(' · ') : '全部培训班次';
  }, [selectedMode, selectedRegStatus]);

  const hasActiveCourseFilter = selectedSystem !== 'all' || selectedLevel !== 'all';
  const hasActiveClassFilter = selectedMode !== 'all' || selectedRegStatus !== 'all';

  const handleResetCourseFilters = () => {
    setSelectedSystem('all');
    setSelectedLevel('all');
  };

  const handleResetClassFilters = () => {
    setSelectedMode('all');
    setSelectedRegStatus('all');
    setClassPage(1);
  };

  const handleSelectMode = (mode: ModeFilterValue) => {
    setSelectedMode(mode);
    setClassPage(1);
  };

  const handleToggleRegStatus = (status: TrainingClassFrontendStatus) => {
    setSelectedRegStatus((prev) => (prev === status ? 'all' : status));
    setClassPage(1);
  };

  // 进入班次详情页（优先级高于课程详情，支持从课程详情页跳转至相关班次）
  if (selectedClass) {
    const returnCourse = returnToCourseId
      ? trainingCourses.find((c) => c.id === returnToCourseId) || null
      : null;

    return (
      <TrainingClassDetailView
        trainingClass={selectedClass}
        backLabel={returnCourse ? '返回课程详情' : '返回培训班次'}
        onBack={() => {
          setSelectedClassId(null);
          if (returnToCourseId) {
            setSelectedCourseId(returnToCourseId);
            setReturnToCourseId(null);
          } else {
            setPrimaryTab('classes');
          }
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
        onBackToClassList={() => {
          setSelectedClassId(null);
          setSelectedCourseId(null);
          setReturnToCourseId(null);
          setPrimaryTab('classes');
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
        onBackToCourseList={() => {
          setSelectedClassId(null);
          setSelectedCourseId(null);
          setReturnToCourseId(null);
          setPrimaryTab('systems');
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
        onSelectCourse={(courseId) => {
          setSelectedClassId(null);
          setReturnToCourseId(null);
          setSelectedCourseId(courseId);
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
      />
    );
  }

  // 进入课程二级详情页面
  if (selectedCourse) {
    return (
      <CertificationDetailView
        certification={selectedCourse}
        onBack={() => {
          setSelectedCourseId(null);
          setPrimaryTab('systems');
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
        onSelectSystem={(sysId) => {
          setSelectedCourseId(null);
          setPrimaryTab('systems');
          setSelectedSystem(sysId);
          setSelectedLevel('all');
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
        onSelectClass={(classId) => {
          setReturnToCourseId(selectedCourse.id);
          setSelectedCourseId(null);
          setSelectedClassId(classId);
          window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        }}
      />
    );
  }

  const systemNamesSummary = visibleSystems
    .map((s) => s.shortName || s.name.replace('体系', '').trim())
    .slice(0, 6)
    .join('、');

  return (
    <div className="w-full max-w-[1320px] mx-auto pb-16 pt-2 antialiased">
      {/* Page Title Header + 居中极简 Tab 栏 */}
      <header className="border-b border-[var(--border-light)]">
        <div className="space-y-2 pb-7">
          <h1 className="text-[32px] font-semibold tracking-[-0.5px] text-[var(--text-main)] leading-tight">
            AI 核心课程培训中心
          </h1>
          <p className="text-[14px] text-[var(--text-sub)] leading-[1.6]">
            {visibleSystems.length > 0
              ? `覆盖 ${systemNamesSummary} 等 ${visibleSystems.length} 大实战课程体系，打通“学、练、做、用”全链路，助你快速构建高价值的 AI 工程实战能力。`
              : '打通“学、练、做、用”全链路，助你快速构建高价值的 AI 工程实战能力。'}
          </p>
        </div>

        {/* 极简居中 Tab 切换栏：培训班次 / 课程体系 */}
        <div
          role="tablist"
          aria-label="课程培训模块切换"
          className="flex items-center justify-center gap-10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === 'classes'}
            onClick={() => setPrimaryTab('classes')}
            className={`relative pb-3.5 text-[15px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              primaryTab === 'classes'
                ? 'text-[#1A1A1A] font-semibold'
                : 'text-[#666666] font-normal hover:text-[#1A1A1A]'
            }`}
          >
            <span>培训班次</span>
            {primaryTab === 'classes' && (
              <span
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 bottom-[-1px] w-8 h-[2px] bg-[#1A1A1A]"
              />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === 'systems'}
            onClick={() => setPrimaryTab('systems')}
            className={`relative pb-3.5 text-[15px] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              primaryTab === 'systems'
                ? 'text-[#1A1A1A] font-semibold'
                : 'text-[#666666] font-normal hover:text-[#1A1A1A]'
            }`}
          >
            <span>课程体系</span>
            {primaryTab === 'systems' && (
              <span
                aria-hidden="true"
                className="absolute left-1/2 -translate-x-1/2 bottom-[-1px] w-8 h-[2px] bg-[#1A1A1A]"
              />
            )}
          </button>
        </div>
      </header>

      {/* ================================================================
          Tab 1：课程体系（左侧课程体系/等级筛选 + 右侧课程列表）
         ================================================================ */}
      {primaryTab === 'systems' && (
        <div className="flex flex-col md:flex-row items-start gap-8 xl:gap-12 pt-8">
          {/* Left Sidebar: 课程体系 + 课程等级 */}
          <aside className="w-full md:w-[228px] lg:w-[236px] shrink-0 md:sticky md:top-24 md:self-start md:max-h-[calc(100vh-7rem)] md:overflow-y-auto space-y-8">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-main)] mb-3 px-3">
                课程体系
              </h2>
              <nav
                aria-label="课程体系筛选"
                className="flex flex-row md:flex-col gap-0.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0"
              >
                <button
                  type="button"
                  onClick={() => setSelectedSystem('all')}
                  className={`w-auto md:w-full h-[40px] flex items-center justify-between gap-3 px-3 text-[14px] text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 border-l-[3px] bg-transparent ${
                    selectedSystem === 'all'
                      ? 'border-[var(--border-dark)] text-[var(--text-main)] font-semibold'
                      : 'border-transparent text-[var(--text-sub)] font-normal hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <span>全部课程体系</span>
                  <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                    {systemCounts.all}
                  </span>
                </button>

                {visibleSystems.map((sys) => {
                  const isActive = selectedSystem === sys.id;
                  return (
                    <button
                      key={sys.id}
                      type="button"
                      onClick={() => setSelectedSystem(sys.id)}
                      className={`w-auto md:w-full h-[40px] flex items-center justify-between gap-3 px-3 text-[14px] text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 border-l-[3px] bg-transparent ${
                        isActive
                          ? 'border-[var(--border-dark)] text-[var(--text-main)] font-semibold'
                          : 'border-transparent text-[var(--text-sub)] font-normal hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span className="truncate">{sys.name}</span>
                      <span className="text-[12px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {systemCounts[sys.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Level Filter */}
            <div className="pt-6 border-t border-[var(--border-light)]">
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="text-[12px] font-semibold text-[var(--text-sub)]">
                  课程等级
                </h3>
                {hasActiveCourseFilter && (
                  <button
                    type="button"
                    onClick={handleResetCourseFilters}
                    className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-main)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>重置</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 md:grid-cols-2 gap-2">
                {LEVEL_OPTIONS.map((opt) => {
                  const isActive = selectedLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedLevel(opt.value)}
                      className={`px-3 py-1.5 rounded-[4px] text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'border-[var(--text-main)] bg-[var(--text-main)] text-[#FFFFFF]'
                          : 'border-[var(--border-light)] bg-transparent text-[var(--text-sub)] hover:border-[var(--border-dark)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Content Area: 课程列表 */}
          <section className="flex-1 min-w-0 w-full">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-light)]">
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
                {activeSystemMeta.name}
              </h2>
              <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                共 {filteredCourses.length} 门课程
              </span>
            </div>

            {filteredCourses.length > 0 ? (
              <div className="bg-[var(--bg-card)] rounded-[6px] border border-[var(--border-light)] mt-4 divide-y divide-[var(--border-light)]">
                {filteredCourses.map((course) => (
                  <article
                    key={course.id}
                    className="p-6 transition-colors hover:bg-[var(--bg-page)]/50"
                  >
                    <div className="flex flex-col xl:flex-row items-start gap-6 xl:gap-10">
                      <div className="flex-1 min-w-0 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                          <h3 className="text-[18px] font-semibold text-[var(--text-main)] tracking-tight leading-snug">
                            {course.name}
                          </h3>
                          <span className="text-[12px] text-[var(--text-sub)] shrink-0">
                            所属体系：{course.systemName}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[12px] font-medium border border-[var(--border-dark)] bg-transparent text-[var(--text-main)] whitespace-nowrap">
                            {course.level}
                          </span>
                          {course.customTags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[12px] font-normal border border-[var(--border-dark)] bg-transparent text-[var(--text-main)] whitespace-nowrap"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <p className="text-[14px] leading-[1.6] text-[var(--text-sub)]">
                          {course.briefIntro}
                        </p>

                        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="text-[12px] text-[var(--text-sub)]">
                            <span className="text-[var(--text-muted)] mr-2">适用人群</span>
                            <span className="text-[var(--text-main)] font-medium">
                              {course.targetAudience}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedCourseId(course.id)}
                            className="px-4 py-2 rounded-[4px] bg-[var(--brand-color)] hover:opacity-80 text-[#FFFFFF] text-[13px] font-medium inline-flex items-center gap-1.5 transition-opacity cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
                          >
                            <span>查看课程详情</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="w-full xl:w-[340px] shrink-0 pt-4 xl:pt-0 xl:pl-8 border-t xl:border-t-0 xl:border-l border-[var(--border-light)]">
                        <div className="text-[12px] font-semibold text-[var(--text-main)] mb-3">
                          核心能力
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                          {course.coreCapabilities.map((capability) => (
                            <div
                              key={capability}
                              className="flex items-start gap-2 text-[14px] leading-[1.5] text-[var(--text-sub)]"
                            >
                              <Check
                                className="w-4 h-4 text-[var(--text-main)] shrink-0 mt-0.5"
                                strokeWidth={1.8}
                              />
                              <span className="truncate" title={capability}>
                                {capability}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="mt-4 bg-[var(--bg-card)] border border-[var(--border-light)] rounded-[6px] py-16 px-6 text-center space-y-3">
                <div className="text-[16px] font-semibold text-[var(--text-main)]">
                  暂无匹配的课程
                </div>
                <p className="text-[14px] text-[var(--text-sub)] max-w-md mx-auto">
                  当前筛选条件下未找到对应的实战课程，您可以清空筛选或切换其他课程体系查看。
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleResetCourseFilters}
                    className="px-4 py-2 rounded-[4px] bg-[var(--brand-color)] hover:opacity-80 text-[#FFFFFF] text-[13px] font-medium transition-opacity cursor-pointer"
                  >
                    查看全部课程
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================
          Tab 2：培训班次（左侧培训方式/报名状态筛选 + 右侧极简列表流）
         ================================================================ */}
      {primaryTab === 'classes' && (
        <div className="flex flex-col md:flex-row items-start gap-8 xl:gap-12 pt-8">
          {/* Left Sidebar: 培训方式 + 报名状态 */}
          <aside className="w-full md:w-[228px] lg:w-[236px] shrink-0 md:sticky md:top-24 md:self-start md:max-h-[calc(100vh-7rem)] md:overflow-y-auto space-y-8">
            {/* 培训方式：全部、线上、线下 */}
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--text-main)] mb-3 px-3">
                培训方式
              </h2>
              <nav
                aria-label="培训方式筛选"
                className="flex flex-row md:flex-col gap-0.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0"
              >
                {MODE_OPTIONS.map((opt) => {
                  const isActive = selectedMode === opt.value;
                  const count =
                    opt.value === 'all'
                      ? modeCounts.all
                      : opt.value === '线上'
                        ? modeCounts.线上
                        : modeCounts.线下;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectMode(opt.value)}
                      className={`w-auto md:w-full h-[40px] flex items-center justify-between gap-3 px-3 text-[14px] text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 border-l-[3px] bg-transparent ${
                        isActive
                          ? 'border-[var(--border-dark)] text-[var(--text-main)] font-semibold'
                          : 'border-transparent text-[var(--text-sub)] font-normal hover:text-[var(--text-main)] hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="text-[12px] text-[var(--text-muted)] tabular-nums shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* 报名状态：未开始、报名中、已结束（再次点击可取消筛选回到全部） */}
            <div className="pt-6 border-t border-[var(--border-light)]">
              <div className="flex items-center justify-between mb-3 px-1">
                <h3 className="text-[12px] font-semibold text-[var(--text-sub)]">
                  报名状态
                </h3>
                {hasActiveClassFilter && (
                  <button
                    type="button"
                    onClick={handleResetClassFilters}
                    className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-main)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>重置</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 md:grid-cols-2 gap-2">
                {REG_STATUS_OPTIONS.map((opt) => {
                  const isActive = selectedRegStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleToggleRegStatus(opt.value)}
                      className={`px-3 py-1.5 rounded-[4px] text-[12px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'border-[#1A1A1A] bg-[#1A1A1A] text-[#FFFFFF]'
                          : 'border-[var(--border-light)] bg-transparent text-[var(--text-sub)] hover:border-[var(--border-dark)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Content Area: 极简班次列表流（非卡片堆叠，1px #EAEAEA 分隔） */}
          <section className="flex-1 min-w-0 w-full">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-light)]">
              <h2 className="text-[16px] font-semibold text-[var(--text-main)]">
                {activeClassHeaderTitle}
              </h2>
              <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                共 {filteredClasses.length} 个班次
              </span>
            </div>

            {paginatedClasses.length > 0 ? (
              <>
                <div className="bg-[var(--bg-card)] border-b border-[#EAEAEA] divide-y divide-[#EAEAEA]">
                  {paginatedClasses.map((cls) => {
                    const frontendStatus = getFrontendClassStatus(cls);
                    const remaining = Math.max(0, cls.capacity - cls.enrolled);
                    const isFull = remaining === 0;
                    const isScarce = remaining > 0 && remaining <= 5;
                    const isEnded = frontendStatus === '已结束';
                    const isUpcoming = frontendStatus === '未开始';
                    const isDimmed = isEnded || (frontendStatus === '报名中' && isFull);

                    // 状态标签严格遵循映射规则：未开始 / 报名中 / 已满员 / 已结束
                    const statusBadge = isUpcoming
                      ? { label: '未开始', className: 'bg-[#FEFCE8] text-[#B7791F]' }
                      : isEnded
                        ? { label: '已结束', className: 'bg-[#F5F5F5] text-[#999999]' }
                        : isFull
                          ? { label: '已满员', className: 'bg-[#F1F3F5] text-[#666666]' }
                          : { label: '报名中', className: 'bg-[#F0F7F4] text-[#2E7D32]' };

                    return (
                      <article
                        key={cls.id}
                        onClick={() => {
                          setReturnToCourseId(null);
                          setSelectedClassId(cls.id);
                        }}
                        className="px-5 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-colors hover:bg-[#F8F9FA] cursor-pointer"
                      >
                        {/* 左侧内容：满员或已结束时整体文字透明度降为 0.5 */}
                        <div
                          className={`flex-1 min-w-0 space-y-2.5 transition-opacity ${
                            isDimmed ? 'opacity-50' : ''
                          }`}
                        >
                          <h3 className="text-[16px] font-semibold text-[#1A1A1A] leading-snug">
                            {cls.name}
                          </h3>

                          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-y-1.5 gap-x-6 text-[13px] text-[#666666] tabular-nums">
                            <div className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                              <span>
                                报名时间：{formatDateToDayDot(cls.registrationStart)} -{' '}
                                {formatDateToDayDot(cls.registrationEnd)}
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                              <span>
                                培训时间：{formatDateToDayDot(cls.trainingStart)} -{' '}
                                {formatDateToDayDot(cls.trainingEnd)}
                              </span>
                            </div>
                          </div>

                          <div className="pt-1 flex flex-wrap items-center gap-2.5 text-[12px]">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#F1F3F5] text-[#333333] font-medium whitespace-nowrap">
                              {cls.city ? `${cls.mode} · ${cls.city}` : cls.mode}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-[4px] font-medium whitespace-nowrap ${statusBadge.className}`}
                            >
                              {statusBadge.label}
                            </span>
                            {cls.city && (
                              <span className="inline-flex items-center gap-1 text-[#666666] ml-0.5 whitespace-nowrap">
                                <MapPin className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                                <span>{cls.city}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 右侧内容：剩余席位分流展示（替代价格）+ 白底细边框「查看详情」按钮 */}
                        <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-3 shrink-0 sm:min-w-[136px]">
                          {isEnded ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-[#F5F5F5] text-[#999999] text-[13px] font-medium whitespace-nowrap">
                              已结束
                            </span>
                          ) : isFull ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-[#F1F3F5] text-[#666666] text-[13px] font-medium whitespace-nowrap">
                              已满员
                            </span>
                          ) : isScarce ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-[4px] bg-[#FDF2F2] text-[#C0392B] text-[13px] font-medium tabular-nums whitespace-nowrap">
                              仅剩 {remaining} 席
                            </span>
                          ) : (
                            <span className="text-[13px] font-medium text-[#666666] tabular-nums whitespace-nowrap">
                              余位 {remaining} 席
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReturnToCourseId(null);
                              setSelectedClassId(cls.id);
                            }}
                            className={`px-4 py-1.5 rounded-[4px] bg-[#FFFFFF] border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isDimmed
                                ? 'border-[#EAEAEA] text-[#666666] hover:border-[#1A1A1A] hover:text-[#1A1A1A]'
                                : 'border-[#1A1A1A]/25 hover:border-[#1A1A1A] text-[#1A1A1A]'
                            }`}
                          >
                            查看详情
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* 底部分页：极简 [ 上一页 ] 1 / N [ 下一页 ] */}
                <div className="pt-6 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    disabled={safeClassPage <= 1}
                    onClick={() => {
                      setClassPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
                    }}
                    className={`px-3.5 py-1.5 rounded-[4px] text-[13px] border transition-colors whitespace-nowrap ${
                      safeClassPage <= 1
                        ? 'bg-[#FFFFFF] border-[#EAEAEA] text-[#CCCCCC] cursor-not-allowed'
                        : 'bg-[#FFFFFF] border-[#EAEAEA] hover:border-[#1A1A1A] text-[#1A1A1A] cursor-pointer'
                    }`}
                  >
                    上一页
                  </button>

                  <span className="text-[13px] text-[#666666] tabular-nums select-none">
                    <span className="font-semibold text-[#1A1A1A]">{safeClassPage}</span>
                    {' / '}
                    {totalClassPages}
                  </span>

                  <button
                    type="button"
                    disabled={safeClassPage >= totalClassPages}
                    onClick={() => {
                      setClassPage((p) => Math.min(totalClassPages, p + 1));
                      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
                    }}
                    className={`px-3.5 py-1.5 rounded-[4px] text-[13px] border transition-colors whitespace-nowrap ${
                      safeClassPage >= totalClassPages
                        ? 'bg-[#FFFFFF] border-[#EAEAEA] text-[#CCCCCC] cursor-not-allowed'
                        : 'bg-[#FFFFFF] border-[#EAEAEA] hover:border-[#1A1A1A] text-[#1A1A1A] cursor-pointer'
                    }`}
                  >
                    下一页
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 bg-[var(--bg-card)] border border-[var(--border-light)] rounded-[6px] py-16 px-6 text-center space-y-3">
                <div className="text-[16px] font-semibold text-[var(--text-main)]">
                  暂无匹配的培训班次
                </div>
                <p className="text-[14px] text-[var(--text-sub)] max-w-md mx-auto">
                  当前筛选条件下未找到对应的培训班次，您可以清空筛选查看全部开放与往期班次。
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleResetClassFilters}
                    className="px-4 py-2 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-medium transition-colors cursor-pointer"
                  >
                    查看全部班次
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
