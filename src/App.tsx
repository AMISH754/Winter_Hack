import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { EnvelopeCardModal } from './components/EnvelopeCardModal';
import { LoginPage } from './components/LoginPage';
import { SuspendConfirmModal, ToastStack } from './components/Modals';
import { Navbar } from './components/Navbar';
import { OverviewView } from './components/OverviewView';
import { PaperTearTransition } from './components/TactileZine';
import { WorkspacesView } from './components/WorkspacesView';
import type { NewStockFormState } from './components/workspaces/CentrePortal';
import type { NewRequestFormState } from './components/workspaces/ShelterPortal';
import { HERO_DYNAMIC_PHRASES, STEP_FUNCTIONS_STAGES } from './data/seedData';
import { apiRequest, getStoredToken, setStoredToken } from './lib/apiClient';
import type {
  AuditLog,
  CurrentUser,
  EnvelopeCardData,
  InventoryItem,
  LiveMetrics,
  MatchResult,
  PickupTask,
  PlatformUser,
  RoleId,
  StepFunctionsStage,
  SupplyRequest,
  TearState,
  ToastItem,
  ViewId,
} from './types';

const ROLE_DASHBOARD_PATH: Record<RoleId, string> = {
  centre: '/donation-centre/dashboard',
  shelter: '/shelter/dashboard',
  volunteer: '/volunteer/dashboard',
  admin: '/admin/dashboard',
};

const ROLE_LABEL: Record<RoleId, string> = {
  centre: 'Donation Centre',
  shelter: 'Shelter / NGO',
  volunteer: 'Volunteer',
  admin: 'Administrator',
};

function parseRoute(pathname: string): { view: ViewId; requiredRole: RoleId | null } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'overview', requiredRole: null };
  if (clean === '/login') return { view: 'login', requiredRole: null };
  if (clean === '/analytics') return { view: 'analytics', requiredRole: null };
  if (clean === '/donation-centre/dashboard') return { view: 'dashboard', requiredRole: 'centre' };
  if (clean === '/shelter/dashboard') return { view: 'dashboard', requiredRole: 'shelter' };
  if (clean === '/volunteer/dashboard') return { view: 'dashboard', requiredRole: 'volunteer' };
  if (clean === '/admin/dashboard') return { view: 'dashboard', requiredRole: 'admin' };
  return { view: 'overview', requiredRole: null };
}

function pushPath(path: string, replace = false) {
  if (window.location.pathname === path) return;
  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [authChecking, setAuthChecking] = useState<boolean>(() => Boolean(getStoredToken()));
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [dataLoading, setDataLoading] = useState<boolean>(false);

  // Visual Motion & Transition States
  const [tearState, setTearState] = useState<TearState>({ active: false, color: '#FBFBE9', label: '' });
  const [currentBand, setCurrentBand] = useState<number>(0);
  const [heroPhraseIdx, setHeroPhraseIdx] = useState<number>(0);
  const [envelopeCard, setEnvelopeCard] = useState<EnvelopeCardData | null>(null);
  const [slidePaused, setSlidePaused] = useState<boolean>(false);
  const [pipelinePlaying, setPipelinePlaying] = useState<boolean>(true);
  const [activePieIdx, setActivePieIdx] = useState<number | null>(null);
  const [selectedStage, setSelectedStage] = useState<StepFunctionsStage>(STEP_FUNCTIONS_STAGES[0]);

  // Live Backend-Backed State
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requests, setRequests] = useState<SupplyRequest[]>([]);
  const [tasks, setTasks] = useState<PickupTask[]>([]);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [summaryMetrics, setSummaryMetrics] = useState<LiveMetrics>({
    totalStock: 0,
    totalReserved: 0,
    totalDistributed: 0,
    activeRequests: 0,
    verifiedVolunteers: 0,
    totalUsers: 0,
    fulfillmentRate: 0,
  });

  // UI Modals & Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmSuspendUser, setConfirmSuspendUser] = useState<PlatformUser | null>(null);

  // Forms & Filters
  const [newStock, setNewStock] = useState<NewStockFormState>({
    centreId: '',
    category: 'Blankets',
    quantity: 25,
    condition: 'New',
    description: '',
  });
  const [newReq, setNewReq] = useState<NewRequestFormState>({
    shelterName: '',
    category: 'Blankets',
    quantity: 30,
    priority: 'Critical',
    requiredBy: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    peopleServed: 100,
    notes: '',
  });
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [taskSearch, setTaskSearch] = useState<string>('');
  const [auditSearch, setAuditSearch] = useState<string>('');

  const bandRefs = useRef<(HTMLElement | null)[]>([]);

  // Toast helper
  const addToast = useCallback((title: string, message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Paper tear helper
  const triggerPaperTear = useCallback((callback: () => void, color = '#FBFBE9', label = '') => {
    setTearState({ active: true, color, label });
    setTimeout(callback, 160);
    setTimeout(() => {
      setTearState({ active: false, color: '#FBFBE9', label: '' });
    }, 640);
  }, []);

  // Sync browser back/forward buttons
  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Hero cycling headline & workflow stage pulse
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroPhraseIdx((prev) => (prev + 1) % HERO_DYNAMIC_PHRASES.length);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!pipelinePlaying) return;
    const interval = setInterval(() => {
      setSelectedStage((prev) => STEP_FUNCTIONS_STAGES[prev.step % STEP_FUNCTIONS_STAGES.length]);
    }, 1800);
    return () => clearInterval(interval);
  }, [pipelinePlaying]);

  // Fetch live data scoped strictly by authenticated role
  const refreshDashboardData = useCallback(
    async (user: CurrentUser | null) => {
      if (!user) return;
      setDataLoading(true);
      try {
        const promises: Promise<void>[] = [];

        promises.push(
          apiRequest<LiveMetrics>('GET', '/analytics/summary').then((r) => {
            if (r.payload.ok && r.payload.data) setSummaryMetrics(r.payload.data);
          })
        );

        promises.push(
          apiRequest<InventoryItem[]>('GET', '/inventory').then((r) => {
            if (r.payload.ok && r.payload.data) setInventory(r.payload.data);
          })
        );

        if (user.role === 'shelter' || user.role === 'centre' || user.role === 'admin') {
          promises.push(
            apiRequest<SupplyRequest[]>('GET', '/requests').then((r) => {
              if (r.payload.ok && r.payload.data) setRequests(r.payload.data);
            })
          );
        }

        if (user.role === 'volunteer' || user.role === 'centre' || user.role === 'admin') {
          promises.push(
            apiRequest<PickupTask[]>('GET', '/tasks').then((r) => {
              if (r.payload.ok && r.payload.data) setTasks(r.payload.data);
            })
          );
        }

        if (user.role === 'admin') {
          promises.push(
            apiRequest<PlatformUser[]>('GET', '/admin/users').then((r) => {
              if (r.payload.ok && r.payload.data) setUsers(r.payload.data);
            })
          );
          promises.push(
            apiRequest<AuditLog[]>('GET', '/admin/audit-logs').then((r) => {
              if (r.payload.ok && r.payload.data) setAuditLogs(r.payload.data);
            })
          );
        }

        await Promise.all(promises);
      } catch {
        addToast('Connection Issue', 'Could not refresh live data from the server.', 'error');
      } finally {
        setDataLoading(false);
      }
    },
    [addToast]
  );

  // Restore session on initial load / refresh
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    apiRequest<{
      user: { sub: string; name: string; email: string; role: RoleId; orgId: string; verified: boolean };
    }>('GET', '/auth/me', undefined, token)
      .then((res) => {
        if (res.payload.ok && res.payload.data?.user) {
          const u = res.payload.data.user;
          const restored: CurrentUser = {
            id: u.sub,
            name: u.name,
            email: u.email,
            role: u.role,
            roleLabel: ROLE_LABEL[u.role],
            orgId: u.orgId,
            verified: u.verified,
          };
          setCurrentUser(restored);
          setNewReq((prev) => ({ ...prev, shelterName: prev.shelterName || u.name }));
          void refreshDashboardData(restored);
        } else {
          setStoredToken(null);
          setCurrentUser(null);
        }
      })
      .catch(() => {
        setStoredToken(null);
        setCurrentUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [refreshDashboardData]);

  // Enforce strict role-based route protection whenever pathname or auth state changes
  useEffect(() => {
    if (authChecking) return;
    const { view, requiredRole } = parseRoute(pathname);

    if ((view === 'dashboard' || view === 'analytics') && !currentUser) {
      pushPath('/login', true);
      setPathname('/login');
      return;
    }

    if (view === 'login' && currentUser) {
      const target = ROLE_DASHBOARD_PATH[currentUser.role];
      pushPath(target, true);
      setPathname(target);
      return;
    }

    if (view === 'dashboard' && requiredRole && currentUser && currentUser.role !== requiredRole) {
      const target = ROLE_DASHBOARD_PATH[currentUser.role];
      pushPath(target, true);
      setPathname(target);
      addToast('Access Denied', `Redirected to your ${currentUser.roleLabel} dashboard.`, 'warning');
    }
  }, [authChecking, pathname, currentUser, addToast]);

  const navigateView = useCallback(
    (view: ViewId) => {
      let targetPath = '/';
      if (view === 'login') targetPath = '/login';
      else if (view === 'analytics') targetPath = currentUser ? '/analytics' : '/login';
      else if (view === 'dashboard') {
        targetPath = currentUser ? ROLE_DASHBOARD_PATH[currentUser.role] : '/login';
      }
      triggerPaperTear(
        () => {
          pushPath(targetPath);
          setPathname(targetPath);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        },
        view === 'dashboard' ? '#FBFBE9' : '#EFD9FF',
        view === 'overview' ? 'overview' : view === 'login' ? 'sign in' : 'opening dashboard'
      );
    },
    [currentUser, triggerPaperTear]
  );

  const handleAuthenticated = useCallback(
    (user: CurrentUser) => {
      setCurrentUser(user);
      setNewReq((prev) => ({ ...prev, shelterName: user.name }));
      const target = ROLE_DASHBOARD_PATH[user.role];
      pushPath(target);
      setPathname(target);
      void refreshDashboardData(user);
    },
    [refreshDashboardData]
  );

  const handleLogout = useCallback(async () => {
    try {
      await apiRequest('POST', '/auth/logout');
    } catch {
      // Clear local session even if server unreachable
    }
    setStoredToken(null);
    setCurrentUser(null);
    setInventory([]);
    setRequests([]);
    setTasks([]);
    setUsers([]);
    setAuditLogs([]);
    pushPath('/login');
    setPathname('/login');
    addToast('Signed Out', 'Your session has been securely ended.', 'warning');
  }, [addToast]);

  const tearToBand = (bandIndex: number) => {
    const nextIdx = bandIndex % 4;
    const colors = ['#FBFBE9', '#EFD9FF', '#FBFBE9', '#EFD9FF'];
    const labels = ['welcome', 'live numbers', 'how it works', 'portals'];
    triggerPaperTear(
      () => {
        setCurrentBand(nextIdx);
        const el = bandRefs.current[nextIdx];
        if (el) el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
      },
      colors[nextIdx],
      `next section: ${labels[nextIdx]} ↓`
    );
  };

  // Match score preview helper (authoritative check also enforced on backend)
  const computeMatchForRequest = useCallback(
    (req: SupplyRequest): MatchResult | null => {
      const matchingItems = inventory.filter((i) => i.category === req.category && i.available > 0);
      if (matchingItems.length === 0) return null;
      const scored = matchingItems.map((item) => {
        const coverageRatio = Math.min(1, item.available / req.quantity);
        const stockScore = Math.round(coverageRatio * 40);
        const distScore = Math.max(5, Math.min(25, Math.round(25 - req.distanceKm * 1.1)));
        const priorityScore = req.priority === 'Critical' ? 20 : req.priority === 'High' ? 16 : 12;
        const condScore = item.condition === 'New' ? 15 : item.condition === 'Like New' ? 12 : 9;
        return {
          item,
          totalScore: stockScore + distScore + priorityScore + condScore,
          factors: { stockScore, distScore, priorityScore, condScore },
          canFullyCover: item.available >= req.quantity,
        };
      });
      scored.sort((a, b) => b.totalScore - a.totalScore);
      return scored[0];
    },
    [inventory]
  );

  // Live API-connected handlers
  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(String(newStock.quantity), 10);
    if (isNaN(qty) || qty <= 0) {
      addToast('Validation Error', 'Quantity must be a positive number.', 'error');
      return;
    }
    const res = await apiRequest<InventoryItem>('POST', '/inventory', {
      category: newStock.category,
      quantity: qty,
      condition: newStock.condition,
      description: newStock.description.trim() || undefined,
    });
    if (!res.payload.ok) {
      addToast('Failed to Add Stock', res.payload.error || 'Could not register inventory.', 'error');
      return;
    }
    addToast('Inventory Added', `${qty} ${newStock.category} registered successfully.`, 'success');
    setNewStock({ ...newStock, quantity: 25, description: '' });
    await refreshDashboardData(currentUser);
  };

  const handleUpdateInventoryQty = async (itemId: string, nextAvailable: number) => {
    const res = await apiRequest<InventoryItem>('PUT', `/inventory/${itemId}`, { available: nextAvailable });
    if (!res.payload.ok) {
      addToast('Update Failed', res.payload.error || 'Could not update quantity.', 'error');
      return;
    }
    addToast('Inventory Updated', `Available stock updated to ${nextAvailable}.`, 'success');
    await refreshDashboardData(currentUser);
  };

  const handleApproveAllocation = async (req: SupplyRequest) => {
    const res = await apiRequest('POST', `/allocations/${req.id}/approve`, {});
    if (!res.payload.ok) {
      addToast('Cannot Approve', res.payload.error || 'Insufficient inventory or conflict.', 'error');
      await refreshDashboardData(currentUser);
      return;
    }
    addToast('Request Approved', `${req.quantity} ${req.category} reserved and pickup task created.`, 'success');
    await refreshDashboardData(currentUser);
  };

  const handleRejectRequest = async (req: SupplyRequest) => {
    const res = await apiRequest('POST', `/allocations/${req.id}/reject`, {});
    if (!res.payload.ok) {
      addToast('Reject Failed', res.payload.error || 'Unable to reject request.', 'error');
      return;
    }
    addToast('Request Rejected', `Request ${req.id} has been rejected.`, 'warning');
    await refreshDashboardData(currentUser);
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(String(newReq.quantity), 10);
    if (isNaN(qty) || qty <= 0) {
      addToast('Validation Error', 'Quantity must be greater than zero.', 'error');
      return;
    }
    const res = await apiRequest<SupplyRequest>('POST', '/requests', {
      shelterName: newReq.shelterName.trim() || currentUser?.name || undefined,
      peopleServed: parseInt(String(newReq.peopleServed), 10) || 100,
      category: newReq.category,
      quantity: qty,
      priority: newReq.priority,
      requiredBy: newReq.requiredBy,
      notes: newReq.notes.trim() || undefined,
    });
    if (!res.payload.ok) {
      addToast('Request Failed', res.payload.error || 'Unable to submit request.', 'error');
      return;
    }
    addToast('Request Submitted', `${qty} ${newReq.category} requested successfully.`, 'success');
    setNewReq({ ...newReq, quantity: 30, notes: '' });
    await refreshDashboardData(currentUser);
  };

  const handleConfirmReceipt = async (req: SupplyRequest) => {
    const res = await apiRequest('POST', `/deliveries/${req.id}/confirm`, {});
    if (!res.payload.ok) {
      addToast('Confirmation Failed', res.payload.error || 'Could not confirm receipt.', 'error');
      return;
    }
    addToast('Receipt Confirmed', `Request ${req.id} marked fulfilled and stock updated.`, 'success');
    await refreshDashboardData(currentUser);
  };

  const handleReportDiscrepancy = async (req: SupplyRequest, note: string) => {
    const res = await apiRequest('POST', `/deliveries/${req.id}/discrepancy`, { note });
    if (!res.payload.ok) {
      addToast('Report Failed', res.payload.error || 'Could not submit discrepancy.', 'error');
      return;
    }
    addToast('Discrepancy Reported', `Administrators have been notified for ${req.id}.`, 'warning');
    await refreshDashboardData(currentUser);
  };

  const handleClaimTask = async (task: PickupTask) => {
    const res = await apiRequest('POST', `/tasks/${task.id}/claim`, {});
    if (!res.payload.ok) {
      addToast('Unavailable', res.payload.error || 'Task was already accepted by another volunteer.', 'error');
      await refreshDashboardData(currentUser);
      return;
    }
    addToast('Task Accepted', `You are now assigned to ${task.id}.`, 'success');
    await refreshDashboardData(currentUser);
  };

  const handleProgressTask = async (task: PickupTask, nextStatus: string) => {
    const res = await apiRequest('POST', `/tasks/${task.id}/progress`, { nextStatus });
    if (!res.payload.ok) {
      addToast('Update Failed', res.payload.error || 'Could not update delivery status.', 'error');
      return;
    }
    addToast(`Status: ${nextStatus}`, `Task ${task.id} updated to ${nextStatus}.`, 'success');
    await refreshDashboardData(currentUser);
  };

  const handleCancelTask = async (task: PickupTask) => {
    const res = await apiRequest('POST', `/tasks/${task.id}/cancel`, {});
    if (!res.payload.ok) {
      addToast('Cancel Failed', res.payload.error || 'Could not release task.', 'error');
      return;
    }
    addToast('Task Released', `${task.id} is back in the available queue.`, 'warning');
    await refreshDashboardData(currentUser);
  };

  const handleConfirmSuspendToggle = async () => {
    if (!confirmSuspendUser) return;
    const nextStatus: PlatformUser['status'] = confirmSuspendUser.status === 'Active' ? 'Suspended' : 'Active';
    const res = await apiRequest('PUT', `/admin/users/${confirmSuspendUser.id}`, { status: nextStatus });
    if (!res.payload.ok) {
      addToast('Action Failed', res.payload.error || 'Could not update user status.', 'error');
      setConfirmSuspendUser(null);
      return;
    }
    addToast('Account Updated', `${confirmSuspendUser.name} is now ${nextStatus}.`, nextStatus === 'Suspended' ? 'warning' : 'success');
    setConfirmSuspendUser(null);
    await refreshDashboardData(currentUser);
  };

  // Analytics transformations
  const inventoryChartData = useMemo(() => {
    const map: Record<string, { category: string; Available: number; Reserved: number; Distributed: number }> = {};
    inventory.forEach((item) => {
      if (!map[item.category]) {
        map[item.category] = { category: item.category, Available: 0, Reserved: 0, Distributed: 0 };
      }
      map[item.category].Available += item.available || 0;
      map[item.category].Reserved += item.reserved || 0;
      map[item.category].Distributed += item.distributed || 0;
    });
    return Object.values(map);
  }, [inventory]);

  const priorityChartData = useMemo(() => {
    const counts: Record<string, number> = { Critical: 0, High: 0, Normal: 0, Low: 0 };
    requests.forEach((r) => {
      if (counts[r.priority] !== undefined) counts[r.priority] += 1;
    });
    return [
      { name: 'Critical', value: counts.Critical, color: '#FFB5E8' },
      { name: 'High', value: counts.High, color: '#FFAD49' },
      { name: 'Normal', value: counts.Normal, color: '#68D89B' },
      { name: 'Low', value: counts.Low, color: '#A8E4FF' },
    ].filter((d) => d.value > 0);
  }, [requests]);

  const efficiencyTrendData = useMemo(
    () => [
      { day: 'Mon', matched: 42, delivered: 38 },
      { day: 'Tue', matched: 68, delivered: 64 },
      { day: 'Wed', matched: 95, delivered: 91 },
      { day: 'Today', matched: summaryMetrics.totalReserved + summaryMetrics.totalDistributed, delivered: summaryMetrics.totalDistributed },
    ],
    [summaryMetrics]
  );

  // User-facing Overview sliding cards (zero AWS jargon)
  const slidingDispatchCards: EnvelopeCardData[] = useMemo(
    () => [
      {
        id: 'card-donors',
        kicker: 'DONATION CENTRES',
        title: 'TRACK WINTER STOCK',
        subtitle: 'Clear inventory in real time',
        badge: `${summaryMetrics.totalStock} READY`,
        tagColor: '#68D89B',
        letterBg: '#FBFBE9',
        envelopeBg: '#D8F5E5',
        pocketBg: '#BCEAD0',
        description:
          'Log donated blankets, jackets, and sweaters, review incoming shelter requests, and reserve stock safely without over-committing.',
        stats: [
          { label: 'AVAILABLE', value: `${summaryMetrics.totalStock}` },
          { label: 'RESERVED', value: `${summaryMetrics.totalReserved}` },
          { label: 'DELIVERED', value: `${summaryMetrics.totalDistributed}` },
        ],
        actionLabel: currentUser ? 'Go to My Dashboard' : 'Sign In as Donation Centre',
        targetView: currentUser ? 'dashboard' : 'login',
      },
      {
        id: 'card-shelters',
        kicker: 'SHELTERS & NGOS',
        title: 'REQUEST URGENT AID',
        subtitle: 'Priority matching & tracking',
        badge: `${summaryMetrics.activeRequests} OPEN`,
        tagColor: '#FFAD49',
        letterBg: '#FBFBE9',
        envelopeBg: '#FCE5C5',
        pocketBg: '#F5D3A3',
        description:
          'Submit winter supply requests by urgency, see matched donation centres, and confirm safe delivery straight to your shelter.',
        stats: [
          { label: 'ACTIVE', value: `${summaryMetrics.activeRequests}` },
          { label: 'RATE', value: `${summaryMetrics.fulfillmentRate}%` },
          { label: 'STATUS', value: 'LIVE' },
        ],
        actionLabel: currentUser ? 'Go to My Dashboard' : 'Sign In as Shelter / NGO',
        targetView: currentUser ? 'dashboard' : 'login',
      },
      {
        id: 'card-volunteers',
        kicker: 'VOLUNTEER NETWORK',
        title: 'DELIVER WARMTH',
        subtitle: 'Simple pickup to handoff',
        badge: `${summaryMetrics.verifiedVolunteers} ACTIVE`,
        tagColor: '#FFB5E8',
        letterBg: '#FBFBE9',
        envelopeBg: '#FCE0F3',
        pocketBg: '#F7C6E8',
        description:
          'Browse nearby pickup routes, accept assignments with zero duplicate pickups, and update progress from pickup to delivery.',
        stats: [
          { label: 'VOLUNTEERS', value: `${summaryMetrics.verifiedVolunteers}` },
          { label: 'DELIVERED', value: `${summaryMetrics.totalDistributed}` },
          { label: 'TRACKING', value: 'LIVE' },
        ],
        actionLabel: currentUser ? 'Go to My Dashboard' : 'Sign In as Volunteer',
        targetView: currentUser ? 'dashboard' : 'login',
      },
    ],
    [summaryMetrics, currentUser]
  );

  const handleEnvelopeAction = (card: EnvelopeCardData) => {
    setEnvelopeCard(null);
    if (card.targetView) navigateView(card.targetView);
  };

  const { view: activeView } = parseRoute(pathname);

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0E1110] text-[#F5F6F2] font-body flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-display font-bold text-2xl uppercase">
            BLANKET <span className="text-[#EFD9FF]">RUN</span>
          </div>
          <div className="text-xs text-[#68D89B] font-mono">Restoring your session...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0E1110] text-[#F5F6F2] font-body selection:bg-[#EFD9FF] selection:text-[#141716] relative overflow-x-hidden">
      <PaperTearTransition active={tearState.active} themeColor={tearState.color} label={tearState.label} />

      <EnvelopeCardModal
        card={envelopeCard}
        onClose={() => setEnvelopeCard(null)}
        onAction={handleEnvelopeAction}
      />

      <Navbar
        activeView={activeView}
        navigateView={navigateView}
        currentUser={currentUser}
        onLogout={handleLogout}
        liveMetrics={summaryMetrics}
      />

      {activeView === 'overview' && (
        <OverviewView
          bandRefs={bandRefs}
          currentBand={currentBand}
          tearToBand={tearToBand}
          heroPhraseIdx={heroPhraseIdx}
          navigateView={navigateView}
          setEnvelopeCard={setEnvelopeCard}
          slidingDispatchCards={slidingDispatchCards}
          liveMetrics={summaryMetrics}
          slidePaused={slidePaused}
          setSlidePaused={setSlidePaused}
          pipelinePlaying={pipelinePlaying}
          setPipelinePlaying={setPipelinePlaying}
          selectedStage={selectedStage}
          setSelectedStage={setSelectedStage}
          requests={requests}
          tasks={tasks}
          auditLogs={auditLogs}
        />
      )}

      {activeView === 'login' && (
        <LoginPage onAuthenticated={handleAuthenticated} addToast={addToast} />
      )}

      {activeView === 'dashboard' && currentUser && (
        <WorkspacesView
          currentUser={currentUser}
          loading={dataLoading}
          onRefresh={() => void refreshDashboardData(currentUser)}
          liveMetrics={summaryMetrics}
          requests={requests}
          inventory={inventory}
          computeMatchForRequest={computeMatchForRequest}
          handleApproveAllocation={(r) => void handleApproveAllocation(r)}
          handleRejectRequest={(r) => void handleRejectRequest(r)}
          newStock={newStock}
          setNewStock={setNewStock}
          handleAddStock={(e) => void handleAddStock(e)}
          handleUpdateInventoryQty={(id, qty) => void handleUpdateInventoryQty(id, qty)}
          newReq={newReq}
          setNewReq={setNewReq}
          handleCreateRequest={(e) => void handleCreateRequest(e)}
          handleConfirmReceipt={(r) => void handleConfirmReceipt(r)}
          handleReportDiscrepancy={(r, note) => void handleReportDiscrepancy(r, note)}
          tasks={tasks}
          maxDistance={maxDistance}
          setMaxDistance={setMaxDistance}
          taskSearch={taskSearch}
          setTaskSearch={setTaskSearch}
          handleClaimTask={(t) => void handleClaimTask(t)}
          handleProgressTask={(t, st) => void handleProgressTask(t, st)}
          handleCancelTask={(t) => void handleCancelTask(t)}
          users={users}
          setConfirmSuspendUser={setConfirmSuspendUser}
          auditLogs={auditLogs}
          auditSearch={auditSearch}
          setAuditSearch={setAuditSearch}
        />
      )}

      {activeView === 'analytics' && currentUser && (
        <AnalyticsView
          inventoryChartData={inventoryChartData}
          priorityChartData={priorityChartData}
          efficiencyTrendData={efficiencyTrendData}
          activePieIdx={activePieIdx}
          setActivePieIdx={setActivePieIdx}
          setEnvelopeCard={setEnvelopeCard}
          telemetryCard={slidingDispatchCards[0]}
        />
      )}

      <SuspendConfirmModal
        user={confirmSuspendUser}
        onCancel={() => setConfirmSuspendUser(null)}
        onConfirm={() => void handleConfirmSuspendToggle()}
      />

      <ToastStack toasts={toasts} />
    </div>
  );
}
