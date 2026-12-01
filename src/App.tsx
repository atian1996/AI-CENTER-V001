import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { initTheme } from './utils/themeManager';
import { Header } from './components/common/Header';
import { HomeView } from './components/home/HomeView';
import { TrainingCertificationView } from './components/training/TrainingCertificationView';
import { PremiumTrialView } from './components/trial/PremiumTrialView';
import { MarketplaceView } from './components/marketplace/MarketplaceView';
import { TasksView } from './components/tasks/TasksView';
import { ComputeView } from './components/compute/ComputeView';
import { CreativeView } from './components/creative/CreativeView';
import { CommunityView } from './components/community/CommunityView';
import { WorkspaceView } from './components/workspace/WorkspaceView';
import { AdminLayout } from './components/admin/AdminLayout';

import { GlobalSearchModal } from './components/common/GlobalSearchModal';
import { CreateBlankAppModal } from './components/modals/CreateBlankAppModal';
import { CreateComputeModal } from './components/modals/CreateComputeModal';
import { RechargeModal } from './components/modals/RechargeModal';
import { InstanceDetailModal } from './components/compute/InstanceDetailModal';
import { ComputeHistoryModal } from './components/compute/ComputeHistoryModal';
import { AgentSandboxModal } from './components/modals/AgentSandboxModal';
import { AgentDetailViewModal } from './components/marketplace/AgentDetailViewModal';
import { SubscribeModal } from './components/marketplace/SubscribeModal';
import { QuotaExhaustedModal } from './components/marketplace/QuotaExhaustedModal';
import { ModelTryoutModal } from './components/modals/ModelTryoutModal';
import { ModelDetailModal } from './components/modals/ModelDetailModal';
import { DatasetDetailModal } from './components/modals/DatasetDetailModal';
import { SkillDetailModal } from './components/modals/SkillDetailModal';
import { ModelCompareBar } from './components/modals/ModelCompareBar';
import { Toast } from './components/common/Toast';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { AuthPage } from './components/auth/AuthPage';
import { InviteFriendsModal } from './components/modals/InviteFriendsModal';
import { AgentTrialPageView } from './components/marketplace/AgentTrialPageView';
import { ScreencastPlayerView } from './components/admin/screencast/ScreencastPlayerView';
import { OpcCommunityNetworkPage } from './components/opc/OpcCommunityNetworkPage';
import { StandalonePageHeader } from './components/common/StandalonePageHeader';
import { AigcRaceStandalonePage } from './components/creative/AigcRaceStandalonePage';

const AppContent: React.FC = () => {
  const { 
    activeTab, 
    tabResetKey,
    isAdminMode,
    agents,
    setAgents,
    detailModalAgent, 
    setDetailModalAgent, 
    subscribeModalAgent, 
    setSubscribeModalAgent,
    quotaModalAgent,
    setQuotaModalAgent,
    subscriptions,
    setSubscriptions,
    payPerTokenAgents,
    setPayPerTokenAgents,
    trialCountLeft,
    setTrialCountLeft,
    detailModel,
    setDetailModel,
    detailDataset,
    setDetailDataset,
    detailSkill,
    setDetailSkill,
    setTryoutModel,
    publishTaskModalOpen,
    setPublishTaskModalOpen,
    isAuthModalOpen,
    setAuthModalMode,
    setIsAuthModalOpen,
    showToast
  } = useApp();

  // Ensure persisted data-theme attribute is synced on mount
  React.useEffect(() => {
    initTheme();
    const params = new URLSearchParams(window.location.search);
    const authParam = params.get('auth');
    if (authParam === 'login' || authParam === 'register') {
      setAuthModalMode(authParam);
      setIsAuthModalOpen(true);
    }
  }, [setAuthModalMode, setIsAuthModalOpen]);

  // Scroll to top whenever activeTab changes or menu is clicked
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, [activeTab, tabResetKey, isAdminMode]);

  // Check if trial mode is requested via URL search parameters
  const queryParams = new URLSearchParams(window.location.search);
  const trialId = queryParams.get('trial');
  if (trialId) {
    const trialAgent = agents.find(a => a.id === trialId);
    if (trialAgent) {
      return (
        <div className="min-h-screen w-full bg-slate-50 text-slate-800 font-sans">
          <AgentTrialPageView agent={trialAgent} />
          {subscribeModalAgent && (
            <SubscribeModal
              agent={subscribeModalAgent}
              isOpen={!!subscribeModalAgent}
              onClose={() => setSubscribeModalAgent(null)}
              currentTrialLeft={trialCountLeft}
              onSuccess={(newSub) => {
                setSubscriptions(prev => ({ ...prev, [newSub.agentId]: newSub }));
                setAgents(prev => prev.map(a => a.id === newSub.agentId ? { ...a, isPurchased: true } : a));
              }}
            />
          )}
          <ConfirmDialog />
          <Toast />
        </div>
      );
    }
  }

  // 投屏模式：在新标签页全屏展示 AI生态看板 或 算力运营中心（不包含 TAB 按钮，自动轮播）
  const screencastType = queryParams.get('screencast');
  if (screencastType === 'ecosystem' || screencastType === 'compute-ops') {
    return (
      <div className="min-h-screen w-full bg-[#0a0f1d] text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
        <ScreencastPlayerView type={screencastType} />
        <ConfirmDialog />
        <Toast />
      </div>
    );
  }

  // 独立注册登录页：全屏 100vh 极简双栏页面（替代弹窗）
  if (isAuthModalOpen) {
    return (
      <>
        <AuthPage />
        <ConfirmDialog />
        <Toast />
      </>
    );
  }

  // 独立窗口模式：在新浏览器窗口单独打开 OPC 生态社区与政策网络页面
  const standalonePage = queryParams.get('standalone');
  if (standalonePage === 'opc-network') {
    return (
      <>
        <OpcCommunityNetworkPage />
        <ConfirmDialog />
        <Toast />
      </>
    );
  }

  // 独立窗口模式：在新浏览器窗口打开 AIGC生成赛 比赛详情与作品阅览大厅
  if (standalonePage === 'aigc-race') {
    return (
      <>
        <AigcRaceStandalonePage />
        <ConfirmDialog />
        <Toast />
      </>
    );
  }

  // 独立窗口模式：在新浏览器窗口单独打开 AI 集市页面（配与 OPC 社区网络一致的独立顶栏）
  if (standalonePage === 'marketplace') {
    return (
      <div className="min-h-screen w-full bg-[var(--bg-page)] text-[var(--text-main)] font-sans flex flex-col">
        <StandalonePageHeader pageTitle="AI 集市" maxWidthClass="max-w-[1320px]" />
        <main className="flex-1 w-full max-w-[1920px] mx-auto px-8 py-8 overflow-x-clip">
          <MarketplaceView />
        </main>

        <CreateBlankAppModal />
        <RechargeModal />
        {detailModalAgent && (
          <AgentDetailViewModal
            agent={detailModalAgent}
            isOpen={!!detailModalAgent}
            onClose={() => setDetailModalAgent(null)}
            onOpenSubscribeModal={(ag) => setSubscribeModalAgent(ag)}
            onOpenQuotaModal={(ag) => setQuotaModalAgent(ag)}
            userSubscription={subscriptions[detailModalAgent.id]}
            isPayPerTokenMode={!!payPerTokenAgents[detailModalAgent.id]}
            trialCountLeft={trialCountLeft}
            setTrialCountLeft={setTrialCountLeft}
            setPayPerTokenMode={(enabled) => {
              setPayPerTokenAgents(prev => ({ ...prev, [detailModalAgent.id]: enabled }));
            }}
          />
        )}
        {subscribeModalAgent && (
          <SubscribeModal
            agent={subscribeModalAgent}
            isOpen={!!subscribeModalAgent}
            onClose={() => setSubscribeModalAgent(null)}
            currentTrialLeft={trialCountLeft}
            onSuccess={(newSub) => {
              setSubscriptions(prev => ({ ...prev, [newSub.agentId]: newSub }));
              setAgents(prev => prev.map(a => a.id === newSub.agentId ? { ...a, isPurchased: true } : a));
            }}
          />
        )}
        {quotaModalAgent && (
          <QuotaExhaustedModal
            agent={quotaModalAgent}
            isOpen={!!quotaModalAgent}
            onClose={() => setQuotaModalAgent(null)}
            onSelectPayPerToken={() => {
              setPayPerTokenAgents(prev => ({ ...prev, [quotaModalAgent.id]: true }));
              showToast('已开启“按 Token 扣费”继续使用模式！');
              const ag = quotaModalAgent;
              setQuotaModalAgent(null);
              setDetailModalAgent(ag);
            }}
            onSelectSubscribe={() => {
              const ag = quotaModalAgent;
              setQuotaModalAgent(null);
              setSubscribeModalAgent(ag);
            }}
          />
        )}
        <AgentSandboxModal />
        <ModelTryoutModal />
        <ModelDetailModal
          model={detailModel}
          isOpen={!!detailModel}
          onClose={() => setDetailModel(null)}
          onOpenTryout={(model) => setTryoutModel(model)}
        />
        <DatasetDetailModal
          dataset={detailDataset}
          isOpen={!!detailDataset}
          onClose={() => setDetailDataset(null)}
        />
        <SkillDetailModal
          skill={detailSkill}
          isOpen={!!detailSkill}
          onClose={() => setDetailSkill(null)}
        />
        <ModelCompareBar />
        <ConfirmDialog />
        <Toast />
      </div>
    );
  }

  // 如果处于后台管理模式，渲染后台左侧导航专属界面
  if (isAdminMode) {
    return (
      <div className="admin-dark-shell min-h-screen w-full bg-slate-950 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
        <AdminLayout />

        {/* Global Modals & Toast */}
        <GlobalSearchModal />
        <CreateBlankAppModal />
        <CreateComputeModal />
        <RechargeModal />
        <InstanceDetailModal />
        <ComputeHistoryModal />
        
        {/* Global Agent & Model Preview Modals */}
        {detailModalAgent && (
          <AgentDetailViewModal
            agent={detailModalAgent}
            isOpen={!!detailModalAgent}
            onClose={() => setDetailModalAgent(null)}
            onOpenSubscribeModal={(ag) => setSubscribeModalAgent(ag)}
            onOpenQuotaModal={(ag) => setQuotaModalAgent(ag)}
            userSubscription={subscriptions[detailModalAgent.id]}
            isPayPerTokenMode={!!payPerTokenAgents[detailModalAgent.id]}
            trialCountLeft={trialCountLeft}
            setTrialCountLeft={setTrialCountLeft}
            setPayPerTokenMode={(enabled) => {
              setPayPerTokenAgents(prev => ({ ...prev, [detailModalAgent.id]: enabled }));
            }}
          />
        )}

        {subscribeModalAgent && (
          <SubscribeModal
            agent={subscribeModalAgent}
            isOpen={!!subscribeModalAgent}
            onClose={() => setSubscribeModalAgent(null)}
            currentTrialLeft={trialCountLeft}
            onSuccess={(newSub) => {
              setSubscriptions(prev => ({ ...prev, [newSub.agentId]: newSub }));
              setAgents(prev => prev.map(a => a.id === newSub.agentId ? { ...a, isPurchased: true } : a));
            }}
          />
        )}

        {quotaModalAgent && (
          <QuotaExhaustedModal
            agent={quotaModalAgent}
            isOpen={!!quotaModalAgent}
            onClose={() => setQuotaModalAgent(null)}
            onSelectPayPerToken={() => {
              setPayPerTokenAgents(prev => ({ ...prev, [quotaModalAgent.id]: true }));
              showToast('已开启“按 Token 扣费”继续使用模式！');
              const ag = quotaModalAgent;
              setQuotaModalAgent(null);
              setDetailModalAgent(ag);
            }}
            onSelectSubscribe={() => {
              const ag = quotaModalAgent;
              setQuotaModalAgent(null);
              setSubscribeModalAgent(ag);
            }}
          />
        )}

        <AgentSandboxModal />
        <ModelTryoutModal />

        <ModelDetailModal
          model={detailModel}
          isOpen={!!detailModel}
          onClose={() => setDetailModel(null)}
          onOpenTryout={(model) => setTryoutModel(model)}
        />
        <DatasetDetailModal
          dataset={detailDataset}
          isOpen={!!detailDataset}
          onClose={() => setDetailDataset(null)}
        />
        <SkillDetailModal
          skill={detailSkill}
          isOpen={!!detailSkill}
          onClose={() => setDetailSkill(null)}
        />

        <ConfirmDialog />
        {/* Toast Component */}
        <Toast />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[var(--bg-page)] text-[var(--text-primary)] font-sans selection:bg-indigo-500 selection:text-white flex flex-col bg-tech-grid relative transition-colors duration-200">
      {/* Subtle Top Ambient Glow Background */}
      <div className="theme-ambient-decor pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1920px] h-[500px] bg-gradient-to-b from-indigo-100/40 via-cyan-50/30 to-transparent blur-3xl -z-10 transition-opacity duration-200" />

      {/* Top Header */}
      <Header />

      {/* Main Container tailored for 1920x1080 resolution (use overflow-x-clip to preserve descendant position:sticky) */}
      <main className="flex-1 w-full max-w-[1920px] mx-auto px-8 py-6 overflow-x-clip">
        {activeTab === 'home' && <HomeView key={`home-${tabResetKey.home}`} />}
        {activeTab === 'training' && <TrainingCertificationView key={`training-${tabResetKey.training}`} />}
        {activeTab === 'trial' && <PremiumTrialView key={`trial-${tabResetKey.trial}`} />}
        {activeTab === 'marketplace' && <MarketplaceView key={`marketplace-${tabResetKey.marketplace}`} />}
        {activeTab === 'tasks' && <TasksView key={`tasks-${tabResetKey.tasks}`} />}
        {activeTab === 'compute' && <ComputeView key={`compute-${tabResetKey.compute}`} />}
        {activeTab === 'creative' && <CreativeView key={`creative-${tabResetKey.creative}`} />}
        {activeTab === 'community' && <CommunityView key={`community-${tabResetKey.community}`} />}
        {activeTab === 'workspace' && <WorkspaceView key={`workspace-${tabResetKey.workspace}`} />}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-md py-6 text-center text-xs text-[var(--text-secondary)] transition-colors duration-200">
        <div className="max-w-[1920px] mx-auto px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="font-medium text-[var(--text-secondary)]">
            © 2026 <span className="font-bold text-[var(--brand-primary)]">AI运营中心</span> (AI Operations Center) - 全场景一站式 AI 应用 + 社区 + 算力 综合平台
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[var(--text-muted)]">
            <span>· 开发者 API</span>
            <span>· 隐私政策</span>
            <span>· 社区规范</span>
          </div>
        </div>
      </footer>

      {/* Global Modals & Overlays */}
      <GlobalSearchModal />
      <CreateBlankAppModal />
      <CreateComputeModal />
      <RechargeModal />
      <InstanceDetailModal />
      <ComputeHistoryModal />
      
      {/* Global Agent Modals */}
      {detailModalAgent && (
        <AgentDetailViewModal
          agent={detailModalAgent}
          isOpen={!!detailModalAgent}
          onClose={() => setDetailModalAgent(null)}
          onOpenSubscribeModal={(ag) => setSubscribeModalAgent(ag)}
          onOpenQuotaModal={(ag) => setQuotaModalAgent(ag)}
          userSubscription={subscriptions[detailModalAgent.id]}
          isPayPerTokenMode={!!payPerTokenAgents[detailModalAgent.id]}
          trialCountLeft={trialCountLeft}
          setTrialCountLeft={setTrialCountLeft}
          setPayPerTokenMode={(enabled) => {
            setPayPerTokenAgents(prev => ({ ...prev, [detailModalAgent.id]: enabled }));
          }}
        />
      )}

      {subscribeModalAgent && (
        <SubscribeModal
          agent={subscribeModalAgent}
          isOpen={!!subscribeModalAgent}
          onClose={() => setSubscribeModalAgent(null)}
          currentTrialLeft={trialCountLeft}
          onSuccess={(newSub) => {
            setSubscriptions(prev => ({ ...prev, [newSub.agentId]: newSub }));
            setAgents(prev => prev.map(a => a.id === newSub.agentId ? { ...a, isPurchased: true } : a));
          }}
        />
      )}

      {quotaModalAgent && (
        <QuotaExhaustedModal
          agent={quotaModalAgent}
          isOpen={!!quotaModalAgent}
          onClose={() => setQuotaModalAgent(null)}
          onSelectPayPerToken={() => {
            setPayPerTokenAgents(prev => ({ ...prev, [quotaModalAgent.id]: true }));
            showToast('已开启“按 Token 扣费”继续使用模式！');
            const ag = quotaModalAgent;
            setQuotaModalAgent(null);
            setDetailModalAgent(ag);
          }}
          onSelectSubscribe={() => {
            const ag = quotaModalAgent;
            setQuotaModalAgent(null);
            setSubscribeModalAgent(ag);
          }}
        />
      )}

      <AgentSandboxModal />
      <ModelTryoutModal />
      <ModelDetailModal
        model={detailModel}
        isOpen={!!detailModel}
        onClose={() => setDetailModel(null)}
        onOpenTryout={(model) => setTryoutModel(model)}
      />
      <DatasetDetailModal
        dataset={detailDataset}
        isOpen={!!detailDataset}
        onClose={() => setDetailDataset(null)}
      />
      <SkillDetailModal
        skill={detailSkill}
        isOpen={!!detailSkill}
        onClose={() => setDetailSkill(null)}
      />
      <ModelCompareBar />
      <InviteFriendsModal />
      <ConfirmDialog />
      <Toast />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
