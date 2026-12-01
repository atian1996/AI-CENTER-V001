import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import {
  CertificationItem,
  TrainingClassEducation,
  TrainingClassEnrollmentProfile,
  TrainingClassIdentity,
  TrainingClassItem
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  formatClassPrice,
  formatDateToDayDot,
  getFrontendClassStatus,
  sanitizeMarkdown
} from '../../utils/trainingClassUtils';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';

const IDENTITY_OPTIONS: TrainingClassIdentity[] = [
  '学生',
  '企业员工',
  '高校教师',
  '个人开发者',
  '其他'
];

const EDUCATION_OPTIONS: TrainingClassEducation[] = [
  '专科',
  '本科',
  '硕士',
  '博士及以上',
  '其他'
];

const GOAL_OPTIONS: string[] = [
  '学习前沿技术',
  '考取认证证书',
  '寻找接单机会',
  '公司安排培训',
  '其他'
];

interface EnrollmentFormState {
  realName: string;
  email: string;
  identity: TrainingClassIdentity | '';
  organization: string;
  education: TrainingClassEducation | '';
  majorOrRole: string;
  goals: string[];
}

interface EnrollmentFormErrors {
  realName?: string;
  email?: string;
  identity?: string;
}

const EMPTY_ENROLL_FORM: EnrollmentFormState = {
  realName: '',
  email: '',
  identity: '',
  organization: '',
  education: '',
  majorOrRole: '',
  goals: []
};

interface TrainingClassDetailViewProps {
  trainingClass: TrainingClassItem;
  onBack: () => void;
  onBackToClassList: () => void;
  onBackToCourseList: () => void;
  onSelectCourse: (courseId: string) => void;
  backLabel?: string;
}

interface ClassTocItem {
  id: string;
  label: string;
}

const CLASS_TOC_ITEMS: ClassTocItem[] = [
  { id: 'section-class-content', label: '培训内容' },
  { id: 'section-class-exam', label: '考试内容' },
  { id: 'section-class-registration', label: '报名事宜' },
  { id: 'section-class-other', label: '其他信息' }
];

/**
 * 纯白底极简 Markdown 排版组件（与课程详情页排版保持一致）
 */
const PURE_WHITE_MARKDOWN_COMPONENTS: Components = {
  h2: ({ children }) => (
    <h3 className="text-[18px] font-semibold text-[#1a1a1a] tracking-tight mt-7 mb-3 first:mt-0">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="text-[16px] font-semibold text-[#1a1a1a] tracking-tight mt-6 mb-2.5 first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="text-[14.5px] font-normal text-[#333333] leading-[1.8] mb-3.5 last:mb-0">
      {children}
    </p>
  ),
  ul: ({ children }) => (
    <ul className="space-y-2 my-3 pl-5 list-disc marker:text-[#999999] text-[14.5px] text-[#333333] leading-[1.75]">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="space-y-2 my-3 pl-5 list-decimal marker:text-[#666666] text-[14.5px] text-[#333333] leading-[1.75]">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-[#1a1a1a]">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-4 px-4 py-3 bg-[#ffffff] border border-[#eaeaea] rounded-[6px] text-[14px] text-[#666666]">
      {children}
    </blockquote>
  ),
  code: ({ children }) => (
    <code className="px-1.5 py-0.5 rounded-[4px] bg-[#f7f7f7] border border-[#eaeaea] text-[#1a1a1a] font-mono text-[13px]">
      {children}
    </code>
  ),
  hr: () => <hr className="my-6 border-t border-[#eaeaea]" />
};

export const TrainingClassDetailView: React.FC<TrainingClassDetailViewProps> = ({
  trainingClass,
  onBack,
  onBackToClassList,
  onBackToCourseList,
  onSelectCourse,
  backLabel
}) => {
  const {
    setActiveTab,
    trainingCourses,
    enrolledTrainingClassIds,
    savedEnrollmentProfile,
    enrollTrainingClass
  } = useApp();

  const [activeSectionId, setActiveSectionId] = useState<string>('section-class-content');
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [enrollSuccess, setEnrollSuccess] = useState(false);
  const [enrollSubmitError, setEnrollSubmitError] = useState<string | null>(null);
  const [enrollForm, setEnrollForm] = useState<EnrollmentFormState>(EMPTY_ENROLL_FORM);
  const [enrollFieldErrors, setEnrollFieldErrors] = useState<EnrollmentFormErrors>({});

  const isEnrolled = enrolledTrainingClassIds.includes(trainingClass.id);
  const frontendStatus = getFrontendClassStatus(trainingClass);
  const isUpcoming = frontendStatus === '未开始';
  const isRegistrationOpen = frontendStatus === '报名中';
  const isEnded = frontendStatus === '已结束';
  const remainingSeats = Math.max(0, trainingClass.capacity - trainingClass.enrolled);
  const isFull = remainingSeats === 0;
  const isScarce = remainingSeats > 0 && remainingSeats <= 5;
  const formattedPrice = formatClassPrice(trainingClass.price);

  const statusBadge = isUpcoming
    ? { label: '未开始', className: 'bg-[#FEFCE8] text-[#B7791F]' }
    : isEnded
      ? { label: '已结束', className: 'bg-[#F5F5F5] text-[#999999]' }
      : isFull
        ? { label: '已满员', className: 'bg-[#F1F3F5] text-[#666666]' }
        : { label: '报名中', className: 'bg-[#F0F7F4] text-[#2E7D32]' };

  // 切换班次时回到顶部并重置状态
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setActiveSectionId('section-class-content');
    setEnrollSubmitError(null);
    setEnrollSuccess(false);
    setEnrollFieldErrors({});
    setConfirmModalOpen(false);
  }, [trainingClass.id]);

  // ScrollSpy：监听页面滚动，自动高亮左侧 Sticky 目录当前阅读章节（与课程详情页一致）
  useEffect(() => {
    const sectionIds = CLASS_TOC_ITEMS.map((item) => item.id);

    const handleScroll = () => {
      const scrollThreshold = 156;
      let currentActive = sectionIds[0];

      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
      if (nearBottom && sectionIds.length > 0) {
        setActiveSectionId(sectionIds[sectionIds.length - 1]);
        return;
      }

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= scrollThreshold) {
          currentActive = id;
        }
      }
      setActiveSectionId(currentActive);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [trainingClass.id]);

  const handleJumpToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    setActiveSectionId(sectionId);
    const headerOffset = 96;
    const targetTop = target.getBoundingClientRect().top + window.scrollY - headerOffset;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: 'smooth'
    });
  };

  // 从课程库按顺序解析本班次包含的课程
  const includedCourses = useMemo<CertificationItem[]>(() => {
    const courseMap = new Map(trainingCourses.map((c) => [c.id, c]));
    return trainingClass.courseIds
      .map((id) => courseMap.get(id))
      .filter((c): c is CertificationItem => Boolean(c));
  }, [trainingClass.courseIds, trainingCourses]);

  // 计算总课时摘要
  const totalHoursCount = useMemo(() => {
    return includedCourses.reduce((sum, course) => {
      const match = course.courseHours.match(/\d+/);
      return sum + (match ? parseInt(match[0], 10) : 0);
    }, 0);
  }, [includedCourses]);

  const handleOpenConfirmModal = () => {
    setEnrollSubmitError(null);
    setEnrollSuccess(false);
    setEnrollFieldErrors({});
    // 如果用户以前填写过报名信息，自动回填全部字段
    if (savedEnrollmentProfile) {
      setEnrollForm({
        realName: savedEnrollmentProfile.realName || '',
        email: savedEnrollmentProfile.email || '',
        identity: savedEnrollmentProfile.identity || '',
        organization: savedEnrollmentProfile.organization || '',
        education: savedEnrollmentProfile.education || '',
        majorOrRole: savedEnrollmentProfile.majorOrRole || '',
        goals: Array.isArray(savedEnrollmentProfile.goals)
          ? [...savedEnrollmentProfile.goals]
          : []
      });
    } else {
      setEnrollForm(EMPTY_ENROLL_FORM);
    }
    setConfirmModalOpen(true);
  };

  const handleCloseConfirmModal = () => {
    setConfirmModalOpen(false);
    setEnrollSubmitError(null);
    setEnrollSuccess(false);
    setEnrollFieldErrors({});
  };

  const toggleGoalOption = (goal: string) => {
    setEnrollForm((prev) => ({
      ...prev,
      goals: prev.goals.includes(goal)
        ? prev.goals.filter((g) => g !== goal)
        : [...prev.goals, goal]
    }));
  };

  const handleConfirmEnroll = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const errors: EnrollmentFormErrors = {};
    const trimmedName = enrollForm.realName.trim();
    const trimmedEmail = enrollForm.email.trim();

    if (!trimmedName) {
      errors.realName = '请输入真实姓名';
    }
    if (!trimmedEmail) {
      errors.email = '请输入常用邮箱';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = '请输入有效的电子邮箱地址';
    }
    if (!enrollForm.identity) {
      errors.identity = '请选择个人身份';
    }

    setEnrollFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    const payload: TrainingClassEnrollmentProfile = {
      realName: trimmedName,
      email: trimmedEmail,
      identity: enrollForm.identity as TrainingClassIdentity,
      organization: enrollForm.organization.trim(),
      education: enrollForm.education,
      majorOrRole: enrollForm.majorOrRole.trim(),
      goals: [...enrollForm.goals]
    };

    const result = enrollTrainingClass(trainingClass.id, payload);
    if (!result.ok) {
      setEnrollSubmitError(
        result.error || '抱歉，该班次名额刚刚被抢空，请选择其他班次。'
      );
      return;
    }
    setEnrollSubmitError(null);
    setEnrollSuccess(true);
  };

  const modeLocationLabel = trainingClass.city
    ? `${trainingClass.mode} · ${trainingClass.city}`
    : trainingClass.mode;

  return (
    <div className="w-auto min-h-[calc(100vh-140px)] bg-[#ffffff] text-[#1a1a1a] -mx-8 px-8 -my-6 py-8 sm:py-10 font-sans antialiased">
      {/* 1200px 居中主内容容器，与课程详情页视觉规范完全对齐 */}
      <div className="w-full max-w-[1200px] mx-auto">
        {/* 模块一：顶部极简面包屑与返回操作 */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <nav
            aria-label="面包屑导航"
            className="flex flex-wrap items-center gap-2 text-[13px] text-[#666666]"
          >
            <button
              type="button"
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
              }}
              className="text-[#666666] hover:text-[#1a1a1a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              首页
            </button>
            <span className="text-[#cccccc]" aria-hidden="true">/</span>
            <button
              type="button"
              onClick={onBackToCourseList}
              className="text-[#666666] hover:text-[#1a1a1a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              课程培训
            </button>
            <span className="text-[#cccccc]" aria-hidden="true">/</span>
            <button
              type="button"
              onClick={onBackToClassList}
              className="text-[#666666] hover:text-[#1a1a1a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              培训班次
            </button>
            <span className="text-[#cccccc]" aria-hidden="true">/</span>
            <span className="text-[#1a1a1a] font-medium">{trainingClass.name}</span>
          </nav>

          {backLabel && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[13px] text-[#666666] hover:text-[#1a1a1a] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>

        {/* ================================================================
            模块二：头部班次摘要与报名行动大卡片（Hero Card）
           ================================================================ */}
        <section className="w-full bg-[#ffffff] border border-[#eaeaea] rounded-[6px] p-7 sm:p-9 lg:p-10">
          {/* 1. 卡片上半部分（横向满宽） */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-[12px] font-medium bg-[#F1F3F5] text-[#333333] whitespace-nowrap">
                {modeLocationLabel}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-[4px] text-[12px] font-medium whitespace-nowrap ${statusBadge.className}`}
              >
                {statusBadge.label}
              </span>
            </div>

            <h1 className="text-[26px] sm:text-[32px] font-semibold text-[#1a1a1a] tracking-tight leading-[1.3]">
              {trainingClass.name}
            </h1>
          </div>

          {/* 2. 卡片下半部分（左右分栏：左侧 2x2 核心信息，右侧价格/席位/报名行动区） */}
          <div className="mt-8 pt-8 border-t border-[#eaeaea] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* 左侧：核心信息 2x2 网格 */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div
                aria-label="班次核心信息"
                className="grid grid-cols-1 sm:grid-cols-2 border border-[#eaeaea] rounded-[6px] bg-[#ffffff] overflow-hidden"
              >
                <div className="p-4 sm:p-5 border-b border-[#eaeaea] sm:border-r">
                  <div className="text-[12px] text-[#999999] mb-1.5">报名起止时间</div>
                  <div className="text-[14.5px] font-semibold text-[#1a1a1a] tabular-nums">
                    {formatDateToDayDot(trainingClass.registrationStart)} -{' '}
                    {formatDateToDayDot(trainingClass.registrationEnd)}
                  </div>
                </div>

                <div className="p-4 sm:p-5 border-b border-[#eaeaea]">
                  <div className="text-[12px] text-[#999999] mb-1.5">培训起止时间</div>
                  <div className="text-[14.5px] font-semibold text-[#1a1a1a] tabular-nums">
                    {formatDateToDayDot(trainingClass.trainingStart)} -{' '}
                    {formatDateToDayDot(trainingClass.trainingEnd)}
                  </div>
                </div>

                <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-[#eaeaea]">
                  <div className="text-[12px] text-[#999999] mb-1.5">培训地点</div>
                  <div className="text-[14.5px] font-semibold text-[#1a1a1a]">
                    <span>{trainingClass.city || '-'}</span>
                    <span className="ml-1.5 text-[12.5px] font-normal text-[#666666]">
                      （{trainingClass.mode === '线下' ? '线下授课' : '线上直播授课'}）
                    </span>
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="text-[12px] text-[#999999] mb-1.5">课程配置</div>
                  <div className="text-[14.5px] font-semibold text-[#1a1a1a] tabular-nums">
                    {includedCourses.length} 门课程
                    {totalHoursCount > 0 && (
                      <span className="ml-1.5 text-[12.5px] font-normal text-[#666666]">
                        （共 {totalHoursCount} 课时）
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {trainingClass.feeDescription && (
                <p className="text-[13px] text-[#666666] leading-[1.7]">
                  <span className="text-[#999999] mr-2">费用说明</span>
                  {trainingClass.feeDescription}
                </p>
              )}
            </div>

            {/* 右侧：价格、剩余席位与报名主行动区（细竖线分隔） */}
            <div className="lg:col-span-5 lg:pl-10 lg:border-l border-[#eaeaea] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12px] text-[#999999]">培训费用</span>
                  <span
                    className={`text-[12px] font-medium ${
                      isUpcoming
                        ? 'text-[#B7791F]'
                        : isRegistrationOpen && !isFull
                          ? 'text-[#2E7D32]'
                          : 'text-[#999999]'
                    }`}
                  >
                    {statusBadge.label}
                  </span>
                </div>

                <div className="text-[36px] font-semibold text-[#1a1a1a] tracking-tight tabular-nums leading-none">
                  {formattedPrice}
                </div>

                {/* 价格下方动态剩余席位提示 */}
                <div className="pt-1 flex flex-wrap items-center gap-2 text-[13px] tabular-nums">
                  {isFull ? (
                    <span className="text-[#999999]">
                      剩余席位：0 / {trainingClass.capacity} 席（已满员）
                    </span>
                  ) : isScarce ? (
                    <>
                      <span className="font-medium text-[#C0392B]">
                        剩余席位：{remainingSeats} / {trainingClass.capacity} 席
                      </span>
                      <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FDF2F2] text-[#C0392B] text-[11px] font-medium whitespace-nowrap">
                        名额紧张
                      </span>
                    </>
                  ) : (
                    <span className="text-[#666666]">
                      剩余席位：{remainingSeats} / {trainingClass.capacity} 席
                    </span>
                  )}
                </div>
              </div>

              {/* 主操作按钮（严格映射：报名未开始 / 立即报名 / 名额已满 / 报名已截止） */}
              <div className="space-y-2.5">
                {isEnrolled ? (
                  <>
                    <div className="w-full py-3 px-4 rounded-[4px] bg-[#F0F7F4] border border-[#2E7D32]/25 text-[#2E7D32] text-[14px] font-semibold flex items-center justify-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>已提交报名</span>
                    </div>
                    <p className="text-[12px] text-[#666666] leading-[1.6] text-center">
                      平台已为您预留席位，运营人员将在 1-2 个工作日内联系您确认后续事宜。
                    </p>
                  </>
                ) : isUpcoming ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 px-5 rounded-[4px] bg-[#EAEAEA] text-[#999999] text-[15px] font-medium cursor-not-allowed whitespace-nowrap"
                  >
                    报名未开始
                  </button>
                ) : isEnded ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 px-5 rounded-[4px] bg-[#EAEAEA] text-[#999999] text-[15px] font-medium cursor-not-allowed whitespace-nowrap"
                  >
                    报名已截止
                  </button>
                ) : isFull ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 px-5 rounded-[4px] bg-[#EAEAEA] text-[#999999] text-[15px] font-medium cursor-not-allowed whitespace-nowrap"
                  >
                    名额已满
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleOpenConfirmModal}
                    className="w-full py-3 px-5 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[15px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    立即报名
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            模块三：主内容区与左侧 Sticky 悬浮章节目录（与课程详情页保持完全一致）
           ================================================================ */}
        <div className="mt-14 sm:mt-16 flex flex-col md:flex-row items-start gap-8 lg:gap-10 xl:gap-14">
          {/* 左侧侧边章节目录（向下滚动时保持 Sticky 吸附不动） */}
          <aside className="w-full md:w-[228px] lg:w-[240px] shrink-0 md:sticky md:top-24 md:self-start md:max-h-[calc(100vh-7rem)] md:overflow-y-auto space-y-6">
            <nav
              aria-label="班次详情章节目录"
              className="relative flex flex-row md:flex-col gap-1 md:gap-0.5 overflow-x-auto md:overflow-visible pb-2 md:pb-0 md:border-r md:border-[#eaeaea]"
            >
              {CLASS_TOC_ITEMS.map((item) => {
                const isActive = activeSectionId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleJumpToSection(item.id)}
                    className={`relative text-left py-2.5 pl-2 pr-4 transition-colors cursor-pointer whitespace-nowrap md:whitespace-normal shrink-0 text-[14px] leading-snug ${
                      isActive
                        ? 'text-[#1a1a1a] font-semibold'
                        : 'text-[#666666] hover:text-[#1a1a1a] font-normal'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'section-class-content' && (
                      <span className="ml-1.5 text-[12px] text-[#999999] font-normal tabular-nums">
                        {includedCourses.length}
                      </span>
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="hidden md:block absolute top-1.5 bottom-1.5 right-[-1px] w-[2px] bg-[#1a1a1a]"
                      />
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="md:hidden absolute left-2 right-4 bottom-0 h-[2px] bg-[#1a1a1a]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* 右侧宽主内容区（垂直平铺 4 大章节，支持平滑锚点跳转与滚动高亮） */}
          <div className="flex-1 min-w-0 w-full space-y-14 sm:space-y-16">
            {/* 区块一：培训内容 */}
            <section id="section-class-content" className="scroll-mt-24">
              <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#eaeaea]">
                <h2 className="text-[24px] font-semibold text-[#1a1a1a] tracking-tight">
                  培训内容
                </h2>
                <span className="text-[12px] text-[#999999]">
                  点击任意课程可查看完整课程大纲
                </span>
              </div>

              <div className="pt-6 space-y-4">
                <div className="text-[13.5px] text-[#666666]">
                  本班次共包含{' '}
                  <strong className="font-semibold text-[#1a1a1a] tabular-nums">
                    {includedCourses.length}
                  </strong>{' '}
                  门课程库核心课程
                  {totalHoursCount > 0 && (
                    <>
                      ，合计{' '}
                      <strong className="font-semibold text-[#1a1a1a] tabular-nums">
                        {totalHoursCount}
                      </strong>{' '}
                      课时
                    </>
                  )}
                </div>

                {includedCourses.length > 0 ? (
                  <div className="border border-[#eaeaea] rounded-[6px] bg-[#ffffff] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#eaeaea] text-[12px] font-semibold text-[#666666]">
                            <th className="py-3.5 px-4 w-[64px] whitespace-nowrap">序号</th>
                            <th className="py-3.5 px-4 w-[132px] whitespace-nowrap">课程体系</th>
                            <th className="py-3.5 px-4 min-w-[200px] whitespace-nowrap">课程名称</th>
                            <th className="py-3.5 px-4 w-[92px] whitespace-nowrap">课时数量</th>
                            <th className="py-3.5 px-4 min-w-[220px]">课程简介</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eaeaea] text-[14px]">
                          {includedCourses.map((course, idx) => (
                            <tr
                              key={course.id}
                              onClick={() => onSelectCourse(course.id)}
                              className="group hover:bg-[#F8F9FA] transition-colors cursor-pointer align-top"
                            >
                              <td className="py-4 px-4 text-[13px] text-[#999999] font-medium tabular-nums">
                                {String(idx + 1).padStart(2, '0')}
                              </td>
                              <td className="py-4 px-4 text-[13px] text-[#666666] whitespace-nowrap">
                                {course.systemName}
                              </td>
                              <td className="py-4 px-4">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectCourse(course.id);
                                  }}
                                  className="text-left font-semibold text-[#1a1a1a] group-hover:underline underline-offset-4 inline-flex items-start gap-1.5 cursor-pointer leading-snug"
                                >
                                  <span>{course.name}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-[#999999] group-hover:text-[#1a1a1a] shrink-0 mt-1 transition-colors" />
                                </button>
                              </td>
                              <td className="py-4 px-4 text-[13px] text-[#1a1a1a] font-medium tabular-nums whitespace-nowrap">
                                {course.courseHours}
                              </td>
                              <td className="py-4 px-4 text-[13px] text-[#666666] leading-[1.65]">
                                {course.briefIntro}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="border border-[#eaeaea] rounded-[6px] py-12 px-6 text-center text-[14px] text-[#666666]">
                    该班次暂未关联课程库课程。
                  </div>
                )}
              </div>
            </section>

            {/* 区块二：考试内容 */}
            <section id="section-class-exam" className="scroll-mt-24">
              <h2 className="text-[24px] font-semibold text-[#1a1a1a] tracking-tight pb-4 border-b border-[#eaeaea]">
                考试内容
              </h2>
              <div className="pt-6 bg-[#ffffff]">
                {trainingClass.examContentMarkdown?.trim() ? (
                  <ReactMarkdown components={PURE_WHITE_MARKDOWN_COMPONENTS}>
                    {sanitizeMarkdown(trainingClass.examContentMarkdown)}
                  </ReactMarkdown>
                ) : (
                  <p className="text-[14px] text-[#999999]">暂无考试内容说明。</p>
                )}
              </div>
            </section>

            {/* 区块三：报名事宜 */}
            <section id="section-class-registration" className="scroll-mt-24">
              <h2 className="text-[24px] font-semibold text-[#1a1a1a] tracking-tight pb-4 border-b border-[#eaeaea]">
                报名事宜
              </h2>
              <div className="pt-6 bg-[#ffffff]">
                {trainingClass.registrationInfoMarkdown?.trim() ? (
                  <ReactMarkdown components={PURE_WHITE_MARKDOWN_COMPONENTS}>
                    {sanitizeMarkdown(trainingClass.registrationInfoMarkdown)}
                  </ReactMarkdown>
                ) : (
                  <p className="text-[14px] text-[#999999]">暂无报名事宜说明。</p>
                )}
              </div>
            </section>

            {/* 区块四：其他信息 */}
            <section id="section-class-other" className="scroll-mt-24">
              <h2 className="text-[24px] font-semibold text-[#1a1a1a] tracking-tight pb-4 border-b border-[#eaeaea]">
                其他信息
              </h2>
              <div className="pt-6 bg-[#ffffff]">
                {trainingClass.otherInfoMarkdown?.trim() ? (
                  <ReactMarkdown components={PURE_WHITE_MARKDOWN_COMPONENTS}>
                    {sanitizeMarkdown(trainingClass.otherInfoMarkdown)}
                  </ReactMarkdown>
                ) : (
                  <p className="text-[14px] text-[#999999]">暂无其他补充信息。</p>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* 报名信息采集弹窗（宽 500px，纯白底，无阴影，极简黑白灰风格） */}
      {confirmModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-black/45 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="enroll-confirm-title"
            onClick={handleCloseConfirmModal}
          >
            <div
              className="w-full max-w-[500px] max-h-[90vh] flex flex-col bg-[#FFFFFF] border border-[#EAEAEA] rounded-[6px] shadow-none overflow-hidden text-[#1A1A1A]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 弹窗头部 */}
              <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between gap-4 shrink-0">
                <div className="min-w-0">
                  <h2
                    id="enroll-confirm-title"
                    className="text-[16px] font-semibold text-[#1A1A1A]"
                  >
                    {enrollSuccess
                      ? '报名成功'
                      : enrollSubmitError
                        ? '名额提示'
                        : '填写报名信息'}
                  </h2>
                  {!enrollSuccess && !enrollSubmitError && (
                    <p className="text-[12px] text-[#666666] mt-0.5 truncate">
                      {trainingClass.name}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCloseConfirmModal}
                  aria-label="关闭弹窗"
                  className="p-1 text-[#999999] hover:text-[#1A1A1A] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 弹窗正文：成功态 / 并发满员错误态 / 报名信息表单 */}
              {enrollSuccess ? (
                <>
                  <div className="px-6 py-8 bg-[#FFFFFF]">
                    <p className="text-[14.5px] text-[#1A1A1A] leading-[1.8]">
                      ✅ 报名成功。我们已收到您的信息，运营人员将在 1-2 个工作日内通过邮件或电话与您联系。
                    </p>
                  </div>
                  <div className="px-6 py-4 border-t border-[#EAEAEA] flex items-center justify-end bg-[#FFFFFF] shrink-0">
                    <button
                      type="button"
                      onClick={handleCloseConfirmModal}
                      className="px-5 py-2 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      确认
                    </button>
                  </div>
                </>
              ) : enrollSubmitError ? (
                <>
                  <div className="px-6 py-6 bg-[#FFFFFF]">
                    <div className="px-4 py-3.5 rounded-[4px] bg-[#FDF2F2] border border-[#C0392B]/20 text-[14px] text-[#C0392B] leading-[1.7]">
                      {enrollSubmitError}
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-[#EAEAEA] flex items-center justify-end gap-3 bg-[#FFFFFF] shrink-0">
                    <button
                      type="button"
                      onClick={handleCloseConfirmModal}
                      className="px-4 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] hover:border-[#1A1A1A] text-[#666666] hover:text-[#1A1A1A] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      关闭
                    </button>
                    <button
                      type="button"
                      disabled
                      className="px-5 py-2 rounded-[4px] bg-[#EAEAEA] text-[#999999] text-[13px] font-medium cursor-not-allowed whitespace-nowrap"
                    >
                      名额已满
                    </button>
                  </div>
                </>
              ) : (
                <form
                  onSubmit={handleConfirmEnroll}
                  noValidate
                  className="flex flex-col min-h-0 flex-1"
                >
                  <div className="px-6 py-5 overflow-y-auto space-y-4 bg-[#FFFFFF]">
                    {/* 1. 真实姓名（必填） */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="enroll-real-name"
                        className="block text-[13px] font-medium text-[#1A1A1A]"
                      >
                        真实姓名 <span className="text-[#C0392B]">*</span>
                      </label>
                      <input
                        id="enroll-real-name"
                        type="text"
                        value={enrollForm.realName}
                        onChange={(e) => {
                          setEnrollForm((prev) => ({ ...prev, realName: e.target.value }));
                          if (enrollFieldErrors.realName) {
                            setEnrollFieldErrors((prev) => ({ ...prev, realName: undefined }));
                          }
                        }}
                        placeholder="请输入真实姓名（用于证书制作）"
                        className={`w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border text-[13.5px] text-[#1A1A1A] placeholder:text-[#999999] outline-none transition-colors ${
                          enrollFieldErrors.realName
                            ? 'border-[#C0392B]'
                            : 'border-[#EAEAEA] focus:border-[#1A1A1A]'
                        }`}
                      />
                      {enrollFieldErrors.realName && (
                        <p className="text-[12px] text-[#C0392B]">{enrollFieldErrors.realName}</p>
                      )}
                    </div>

                    {/* 2. 邮箱（必填） */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="enroll-email"
                        className="block text-[13px] font-medium text-[#1A1A1A]"
                      >
                        邮箱 <span className="text-[#C0392B]">*</span>
                      </label>
                      <input
                        id="enroll-email"
                        type="email"
                        value={enrollForm.email}
                        onChange={(e) => {
                          setEnrollForm((prev) => ({ ...prev, email: e.target.value }));
                          if (enrollFieldErrors.email) {
                            setEnrollFieldErrors((prev) => ({ ...prev, email: undefined }));
                          }
                        }}
                        placeholder="请输入常用邮箱"
                        className={`w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border text-[13.5px] text-[#1A1A1A] placeholder:text-[#999999] outline-none transition-colors ${
                          enrollFieldErrors.email
                            ? 'border-[#C0392B]'
                            : 'border-[#EAEAEA] focus:border-[#1A1A1A]'
                        }`}
                      />
                      {enrollFieldErrors.email && (
                        <p className="text-[12px] text-[#C0392B]">{enrollFieldErrors.email}</p>
                      )}
                    </div>

                    {/* 3. 个人身份（下拉单选，必填） + 5. 学历（下拉单选，选填） */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="enroll-identity"
                          className="block text-[13px] font-medium text-[#1A1A1A]"
                        >
                          个人身份 <span className="text-[#C0392B]">*</span>
                        </label>
                        <select
                          id="enroll-identity"
                          value={enrollForm.identity}
                          onChange={(e) => {
                            setEnrollForm((prev) => ({
                              ...prev,
                              identity: e.target.value as TrainingClassIdentity | ''
                            }));
                            if (enrollFieldErrors.identity) {
                              setEnrollFieldErrors((prev) => ({ ...prev, identity: undefined }));
                            }
                          }}
                          className={`w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border text-[13.5px] outline-none transition-colors ${
                            enrollForm.identity ? 'text-[#1A1A1A]' : 'text-[#999999]'
                          } ${
                            enrollFieldErrors.identity
                              ? 'border-[#C0392B]'
                              : 'border-[#EAEAEA] focus:border-[#1A1A1A]'
                          }`}
                        >
                          <option value="">请选择个人身份</option>
                          {IDENTITY_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className="text-[#1A1A1A]">
                              {opt}
                            </option>
                          ))}
                        </select>
                        {enrollFieldErrors.identity && (
                          <p className="text-[12px] text-[#C0392B]">
                            {enrollFieldErrors.identity}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="enroll-education"
                          className="block text-[13px] font-medium text-[#1A1A1A]"
                        >
                          学历 <span className="text-[12px] font-normal text-[#999999]">（选填）</span>
                        </label>
                        <select
                          id="enroll-education"
                          value={enrollForm.education}
                          onChange={(e) =>
                            setEnrollForm((prev) => ({
                              ...prev,
                              education: e.target.value as TrainingClassEducation | ''
                            }))
                          }
                          className={`w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] text-[13.5px] outline-none transition-colors ${
                            enrollForm.education ? 'text-[#1A1A1A]' : 'text-[#999999]'
                          }`}
                        >
                          <option value="">请选择学历</option>
                          {EDUCATION_OPTIONS.map((opt) => (
                            <option key={opt} value={opt} className="text-[#1A1A1A]">
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* 4. 所在学校/单位（选填） */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="enroll-organization"
                        className="block text-[13px] font-medium text-[#1A1A1A]"
                      >
                        所在学校/单位{' '}
                        <span className="text-[12px] font-normal text-[#999999]">（选填）</span>
                      </label>
                      <input
                        id="enroll-organization"
                        type="text"
                        value={enrollForm.organization}
                        onChange={(e) =>
                          setEnrollForm((prev) => ({ ...prev, organization: e.target.value }))
                        }
                        placeholder="请输入所在学校或单位全称"
                        className="w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] text-[13.5px] text-[#1A1A1A] placeholder:text-[#999999] outline-none transition-colors"
                      />
                    </div>

                    {/* 6. 专业/岗位（选填） */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="enroll-major-role"
                        className="block text-[13px] font-medium text-[#1A1A1A]"
                      >
                        专业/岗位{' '}
                        <span className="text-[12px] font-normal text-[#999999]">（选填）</span>
                      </label>
                      <input
                        id="enroll-major-role"
                        type="text"
                        value={enrollForm.majorOrRole}
                        onChange={(e) =>
                          setEnrollForm((prev) => ({ ...prev, majorOrRole: e.target.value }))
                        }
                        placeholder="如：计算机科学与技术、AI算法工程师"
                        className="w-full px-3 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] focus:border-[#1A1A1A] text-[13.5px] text-[#1A1A1A] placeholder:text-[#999999] outline-none transition-colors"
                      />
                    </div>

                    {/* 7. 报名诉求（复选框，选填） */}
                    <div className="space-y-2 pt-0.5">
                      <div className="text-[13px] font-medium text-[#1A1A1A]">
                        报名诉求{' '}
                        <span className="text-[12px] font-normal text-[#999999]">（选填，可多选）</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {GOAL_OPTIONS.map((goal) => {
                          const checked = enrollForm.goals.includes(goal);
                          return (
                            <label
                              key={goal}
                              className={`flex items-center gap-2 px-3 py-2 rounded-[4px] border text-[13px] cursor-pointer select-none transition-colors ${
                                checked
                                  ? 'border-[#1A1A1A] bg-[#F8F9FA] text-[#1A1A1A] font-medium'
                                  : 'border-[#EAEAEA] bg-[#FFFFFF] text-[#666666] hover:border-[#CCCCCC] hover:text-[#1A1A1A]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleGoalOption(goal)}
                                className="w-3.5 h-3.5 accent-[#1A1A1A] cursor-pointer shrink-0"
                              />
                              <span className="truncate">{goal}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* 弹窗底部按钮：[ 取消 ]（白底细边框）/ [ 确认提交 ]（纯黑底白字） */}
                  <div className="px-6 py-4 border-t border-[#EAEAEA] flex items-center justify-end gap-3 bg-[#FFFFFF] shrink-0">
                    <button
                      type="button"
                      onClick={handleCloseConfirmModal}
                      className="px-4 py-2 rounded-[4px] bg-[#FFFFFF] border border-[#EAEAEA] hover:border-[#1A1A1A] text-[#666666] hover:text-[#1A1A1A] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-[4px] bg-[#1A1A1A] hover:bg-[#333333] text-[#FFFFFF] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      确认提交
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
