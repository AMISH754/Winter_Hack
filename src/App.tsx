import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { ConcurrencyView } from './components/ConcurrencyView';
import { EnvelopeCardModal } from './components/EnvelopeCardModal';
import { AuthModal, SuspendConfirmModal, ToastStack } from './components/Modals';
import { Navbar } from './components/Navbar';
import { OverviewView } from './components/OverviewView';
import { PaperTearTransition } from './components/TactileZine';
import { WorkflowView } from './components/WorkflowView';
import { WorkspacesView } from './components/WorkspacesView';
import type { NewStockFormState } from './components/workspaces/CentrePortal';
import type { NewRequestFormState } from './components/workspaces/ShelterPortal';
import {
  HERO_DYNAMIC_PHRASES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CENTRES,
  INITIAL_INVENTORY,
  INITIAL_REQUESTS,
  INITIAL_TASKS,
  INITIAL_USERS,
  STEP_FUNCTIONS_STAGES,
} from './data/seedData';
import type {
  AuditLog,
  CurrentUser,
  EnvelopeCardData,
  InventoryItem,
  LiveMetrics,
  MatchResult,
  PickupTask,
  PlatformUser,
  Race1State,
  Race2State,
  RoleId,
  StepFunctionsStage,
  SupplyRequest,
  TearState,
  ToastItem,
  ViewId,
} from './types';

export default function App() {
  // Navigation & Paper Tear State
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [activeRole, setActiveRole] = useState<RoleId>('centre');
  const [tearEnabled, setTearEnabled] = useState<boolean>(true);
  const [tearState, setTearState] = useState<TearState>({ active: false, color: '#FBFBE9', label: '' });
  const [currentBand, setCurrentBand] = useState<number>(0);

  // Kinetic Motion & Envelope Interactive States
  const [heroPhraseIdx, setHeroPhraseIdx] = useState<number>(0);
  const [envelopeCard, setEnvelopeCard] = useState<EnvelopeCardData | null>(null);
  const [slidePaused, setSlidePaused] = useState<boolean>(false);
  const [pipelinePlaying, setPipelinePlaying] = useState<boolean>(true);
  const [activePieIdx, setActivePieIdx] = useState<number | null>(null);

  // Live Application Data (Mirroring DynamoDB Single-Table)
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [requests, setRequests] = useState<SupplyRequest[]>(INITIAL_REQUESTS);
  const [tasks, setTasks] = useState<PickupTask[]>(INITIAL_TASKS);
  const [users, setUsers] = useState<PlatformUser[]>(INITIAL_USERS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(INITIAL_AUDIT_LOGS);

  // UI Modals & Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authMode] = useState<'login' | 'register'>('register');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authRole, setAuthRole] = useState<string>('Donation Centre');
  const [authStep, setAuthStep] = useState<number>(1);
  const [currentUser, setCurrentUser] = useState<CurrentUser>({
    name: 'Ops Lead (Demo)',
    role: 'Donation Centre',
    verified: true,
  });
  const [confirmSuspendUser, setConfirmSuspendUser] = useState<PlatformUser | null>(null);

  // Step Functions Selected Stage
  const [selectedStage, setSelectedStage] = useState<StepFunctionsStage>(STEP_FUNCTIONS_STAGES[4]);

  // Donation Centre Form State
  const [newStock, setNewStock] = useState<NewStockFormState>({
    centreId: 'CTR-001',
    category: 'Blankets',
    quantity: 25,
    condition: 'New',
    description: '',
  });

  // Shelter Form State
  const [newReq, setNewReq] = useState<NewRequestFormState>({
    shelterName: 'Hope Foundation Shelter',
    category: 'Blankets',
    quantity: 30,
    priority: 'Critical',
    requiredBy: '2026-12-19',
    peopleServed: 120,
    notes: '',
  });

  // Volunteer Filters
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [taskSearch, setTaskSearch] = useState<string>('');

  // Admin Audit Search
  const [auditSearch, setAuditSearch] = useState<string>('');

  // Concurrency Lab States
  const [race1State, setRace1State] = useState<Race1State>({
    running: false,
    done: false,
    stock: 100,
    reserved: 0,
    logA: 'Idle',
    logB: 'Idle',
    step: 0,
  });
  const [race2State, setRace2State] = useState<Race2State>({
    running: false,
    done: false,
    owner: null,
    logPriya: 'Idle',
    logRohan: 'Idle',
    step: 0,
  });

  // Band Refs for Overview "Tear to Next Part"
  const bandRefs = useRef<(HTMLElement | null)[]>([]);

  // Constantly Changing Hero Headline Timer
  useEffect(() => {
    const interval = setInterval(() => {
      setHeroPhraseIdx((prev) => (prev + 1) % HERO_DYNAMIC_PHRASES.length);
    }, 2600);
    return () => clearInterval(interval);
  }, []);

  // Auto-Flowing Step Functions Engine Pulse
  useEffect(() => {
    if (!pipelinePlaying) return;
    const interval = setInterval(() => {
      setSelectedStage((prev) => {
        const nextIdx = prev.step % STEP_FUNCTIONS_STAGES.length;
        return STEP_FUNCTIONS_STAGES[nextIdx];
      });
    }, 1800);
    return () => clearInterval(interval);
  }, [pipelinePlaying]);

  // Helper: Add Toast
  const addToast = useCallback((title: string, message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // Helper: Append Audit Log
  const logAudit = useCallback(
    (actor: string, role: string, operation: string, detail: string, status = 'SUCCESS') => {
      const now = new Date();
      const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`;
      const txId = 'ddb-tx-' + Math.random().toString(16).slice(2, 7);
      setAuditLogs((prev) => [
        { id: `AUD-${905 + prev.length}`, timestamp: ts, actor, role, operation, detail, txId, status },
        ...prev,
      ]);
    },
    []
  );

  // Signature Paper-Tear Trigger
  const triggerPaperTear = useCallback(
    (callback: () => void, color = '#FBFBE9', label = '') => {
      if (!tearEnabled) {
        callback();
        return;
      }
      setTearState({ active: true, color, label });
      setTimeout(() => {
        callback();
      }, 180);
      setTimeout(() => {
        setTearState({ active: false, color: '#FBFBE9', label: '' });
      }, 680);
    },
    [tearEnabled]
  );

  const navigateView = (view: ViewId, roleOverride: RoleId | null = null) => {
    const colorMap: Record<ViewId, string> = {
      overview: '#FBFBE9',
      workflow: '#EFD9FF',
      workspaces: '#FBFBE9',
      concurrency: '#EFD9FF',
      analytics: '#FBFBE9',
    };
    const labelMap: Record<ViewId, string> = {
      overview: 'mission overview ↓',
      workflow: 'step functions engine ↓',
      workspaces: roleOverride ? `entering ${roleOverride} portal ↓` : 'live workspaces ↓',
      concurrency: 'atomic concurrency lab ↓',
      analytics: 'live impact telemetry ↓',
    };
    triggerPaperTear(
      () => {
        setActiveView(view);
        if (roleOverride) setActiveRole(roleOverride);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      },
      colorMap[view] || '#FBFBE9',
      labelMap[view] || ''
    );
  };

  const switchRoleWithTear = (role: RoleId) => {
    if (role === activeRole) return;
    const labels: Record<RoleId, string> = {
      centre: 'donation centre portal ↓',
      shelter: 'shelter / ngo portal ↓',
      volunteer: 'volunteer dispatch ↓',
      admin: 'admin command center ↓',
    };
    triggerPaperTear(
      () => {
        setActiveRole(role);
      },
      role === 'shelter' || role === 'admin' ? '#EFD9FF' : '#FBFBE9',
      labels[role]
    );
  };

  const tearToBand = (bandIndex: number) => {
    const nextIdx = bandIndex % 5;
    const colors = ['#FBFBE9', '#FBFBE9', '#EFD9FF', '#FBFBE9', '#EFD9FF'];
    const labels = ['hero dispatch', 'the mission', 'live numbers', '10-stage engine', 'choose your portal'];
    triggerPaperTear(
      () => {
        setCurrentBand(nextIdx);
        const el = bandRefs.current[nextIdx];
        if (el) {
          el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' });
        }
      },
      colors[nextIdx],
      `tearing to: ${labels[nextIdx]} ↓`
    );
  };

  // Computed Live Metrics
  const liveMetrics: LiveMetrics = useMemo(() => {
    const totalStock = inventory.reduce((acc, i) => acc + i.available, 0);
    const totalReserved = inventory.reduce((acc, i) => acc + i.reserved, 0);
    const totalDistributed = inventory.reduce((acc, i) => acc + i.distributed, 0);
    const activeRequests = requests.filter((r) => r.status !== 'Fulfilled' && r.status !== 'Rejected').length;
    const verifiedVolunteers = users.filter((u) => u.role === 'Volunteer' && u.status === 'Active').length;
    const fulfilledCount = requests.filter((r) => r.status === 'Fulfilled' || r.status === 'Delivered').length;
    const fulfillmentRate = requests.length ? Math.round((fulfilledCount / requests.length) * 100) : 0;
    return { totalStock, totalReserved, totalDistributed, activeRequests, verifiedVolunteers, fulfillmentRate };
  }, [inventory, requests, users]);

  // Deterministic Explainable Matching Score (0-100)
  const computeMatchForRequest = useCallback(
    (req: SupplyRequest): MatchResult | null => {
      const matchingItems = inventory.filter((i) => i.category === req.category && i.available > 0);
      if (matchingItems.length === 0) return null;

      const scored = matchingItems.map((item) => {
        const coverageRatio = Math.min(1, item.available / req.quantity);
        const stockScore = Math.round(coverageRatio * 40);
        const distScore = item.centreId === 'CTR-001' ? 25 : 20;
        const priorityScore = req.priority === 'Critical' ? 20 : req.priority === 'High' ? 16 : 12;
        const condScore = item.condition === 'New' ? 15 : item.condition === 'Like New' ? 12 : 9;
        const totalScore = stockScore + distScore + priorityScore + condScore;
        return {
          item,
          totalScore,
          factors: { stockScore, distScore, priorityScore, condScore },
          canFullyCover: item.available >= req.quantity,
        };
      });

      scored.sort((a, b) => b.totalScore - a.totalScore);
      return scored[0];
    },
    [inventory]
  );

  // Donation Centre: Add Donated Stock
  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(String(newStock.quantity), 10);
    if (isNaN(qty) || qty <= 0) {
      addToast('Validation Error', 'Quantity must be a positive integer.', 'error');
      return;
    }
    const centre = INITIAL_CENTRES.find((c) => c.id === newStock.centreId) || INITIAL_CENTRES[0];
    const newItem: InventoryItem = {
      id: `INV-${Math.floor(300 + Math.random() * 600)}`,
      centreId: centre.id,
      centreName: centre.name,
      category: newStock.category,
      description: newStock.description.trim() || `Verified winter ${newStock.category.toLowerCase()} batch`,
      total: qty,
      available: qty,
      reserved: 0,
      distributed: 0,
      condition: newStock.condition,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setInventory((prev) => [newItem, ...prev]);
    logAudit(centre.name, 'Donation Centre', 'POST /inventory', `Added ${qty} ${newStock.category} (${newStock.condition})`);
    addToast('Inventory Added', `${qty} ${newStock.category} registered at ${centre.name}.`, 'success');
    setNewStock({ ...newStock, quantity: 25, description: '' });
  };

  // Donation Centre: Approve & Reserve Stock
  const handleApproveAllocation = (req: SupplyRequest) => {
    const match = computeMatchForRequest(req);
    if (!match || !match.canFullyCover) {
      addToast('Insufficient Inventory', `ConditionExpression failed: available < ${req.quantity} ${req.category}.`, 'error');
      logAudit('Matching Engine', 'System', 'TransactWriteItems', `Reservation failed for ${req.id}: insufficient stock`, 'CONFLICT');
      return;
    }

    setInventory((prev) =>
      prev.map((inv) =>
        inv.id === match.item.id
          ? { ...inv, available: inv.available - req.quantity, reserved: inv.reserved + req.quantity }
          : inv
      )
    );

    setRequests((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? { ...r, status: 'Reserved', matchedCentreId: match.item.centreId, matchedCentreName: match.item.centreName }
          : r
      )
    );

    const newTaskId = `PK-${Math.floor(210 + Math.random() * 700)}`;
    const newTask: PickupTask = {
      id: newTaskId,
      requestId: req.id,
      centreId: match.item.centreId,
      centreName: match.item.centreName,
      shelterName: req.shelterName,
      pickupAddress: INITIAL_CENTRES.find((c) => c.id === match.item.centreId)?.address || 'Ranchi Hub',
      deliveryAddress: req.location,
      distanceKm: req.distanceKm,
      category: req.category,
      quantity: req.quantity,
      priority: req.priority,
      status: 'Available',
      assignedVolunteer: null,
      photoProof: false,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setTasks((prev) => [newTask, ...prev]);

    logAudit(
      match.item.centreName,
      'Donation Centre',
      'POST /allocations/approve',
      `Reserved ${req.quantity} ${req.category} for ${req.shelterName} -> Created ${newTaskId}`
    );
    addToast(
      'Stock Reserved Atomically',
      `${req.quantity} ${req.category} reserved. Pickup task ${newTaskId} is now live for volunteers!`,
      'success'
    );
  };

  const handleRejectRequest = (req: SupplyRequest) => {
    setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status: 'Rejected' } : r)));
    logAudit('Helping Hands Foundation', 'Donation Centre', 'POST /allocations/reject', `Rejected ${req.id} (${req.quantity} ${req.category})`, 'REJECTED');
    addToast('Allocation Rejected', `Request ${req.id} marked rejected and logged.`, 'warning');
  };

  // Shelter: Submit Supply Request
  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(String(newReq.quantity), 10);
    if (isNaN(qty) || qty <= 0) {
      addToast('Validation Error', 'Requested quantity must be greater than 0.', 'error');
      return;
    }
    const created: SupplyRequest = {
      id: `REQ-${Math.floor(510 + Math.random() * 400)}`,
      shelterId: 'SHL-001',
      shelterName: newReq.shelterName,
      location: 'Station Road Night Wing, Ranchi',
      distanceKm: 3.8,
      peopleServed: parseInt(String(newReq.peopleServed), 10) || 100,
      category: newReq.category,
      quantity: qty,
      priority: newReq.priority,
      requiredBy: newReq.requiredBy,
      notes: newReq.notes.trim() || 'Urgent winter relief supply.',
      status: 'Pending',
      matchedCentreId: null,
      matchedCentreName: null,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };
    setRequests((prev) => [created, ...prev]);
    logAudit(created.shelterName, 'Shelter', 'POST /requests', `Submitted ${created.id} (${qty} ${created.category}, ${created.priority})`);
    addToast('Request Submitted', `${created.id} sent to AWS Step Functions matching engine.`, 'success');
    setNewReq({ ...newReq, quantity: 30, notes: '' });
  };

  // Shelter: Confirm Receipt
  const handleConfirmReceipt = (req: SupplyRequest) => {
    setInventory((prev) => {
      let deducted = false;
      return prev.map((inv) => {
        if (!deducted && inv.centreId === req.matchedCentreId && inv.category === req.category && inv.reserved >= req.quantity) {
          deducted = true;
          return { ...inv, reserved: inv.reserved - req.quantity, distributed: inv.distributed + req.quantity };
        }
        return inv;
      });
    });
    setRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status: 'Fulfilled' } : r)));
    logAudit(req.shelterName, 'Shelter', 'POST /deliveries/confirm', `Confirmed receipt of ${req.id}. Reserved -> Distributed (${req.quantity} ${req.category})`);
    addToast('Receipt Confirmed', `Inventory reconciled: ${req.quantity} ${req.category} moved to Distributed.`, 'success');
  };

  const handleReportDiscrepancy = (req: SupplyRequest) => {
    logAudit(req.shelterName, 'Shelter', 'POST /deliveries/discrepancy', `Flagged discrepancy on ${req.id} for Admin reconciliation`, 'WARNING');
    addToast('Discrepancy Logged', `Admin team alerted for ${req.id} inventory reconciliation.`, 'warning');
  };

  // Volunteer: Atomic Claim Task
  const handleClaimTask = (task: PickupTask) => {
    if (task.status !== 'Available') {
      addToast('409 Conflict', 'Task already claimed by another volunteer.', 'error');
      return;
    }
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: 'Claimed', assignedVolunteer: 'Priya Sharma' } : t))
    );
    setRequests((prev) =>
      prev.map((r) => (r.id === task.requestId ? { ...r, status: 'Volunteer Claimed' } : r))
    );
    logAudit('Priya Sharma', 'Volunteer', `POST /tasks/${task.id}/claim`, 'Atomic claim lock acquired (status = :AVAILABLE)');
    addToast('Task Claimed', `You locked ${task.id} (${task.quantity} ${task.category}). Proceed to pickup!`, 'success');
  };

  const handleProgressTask = (task: PickupTask, nextStatus: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, status: nextStatus, photoProof: nextStatus === 'Picked Up' || nextStatus === 'Delivered' ? true : t.photoProof }
          : t
      )
    );
    if (nextStatus === 'Delivered') {
      setRequests((prev) =>
        prev.map((r) => (r.id === task.requestId ? { ...r, status: 'Delivered' } : r))
      );
    }
    logAudit(
      task.assignedVolunteer || 'Priya Sharma',
      'Volunteer',
      `POST /tasks/${task.id}/${nextStatus.toLowerCase().replace(' ', '-')}`,
      `Task transitioned to ${nextStatus}`
    );
    addToast(`Task ${nextStatus}`, `${task.id} updated to ${nextStatus}.`, 'success');
  };

  const handleCancelTask = (task: PickupTask) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: 'Available', assignedVolunteer: null } : t))
    );
    logAudit(
      task.assignedVolunteer || 'Priya Sharma',
      'Volunteer',
      `POST /tasks/${task.id}/cancel`,
      'Task released back to Available pool; inventory remains safely reserved.',
      'WARNING'
    );
    addToast('Task Released', `${task.id} returned to Available queue without corrupting inventory.`, 'warning');
  };

  // Admin: Toggle User Status
  const handleConfirmSuspendToggle = () => {
    if (!confirmSuspendUser) return;
    const nextStatus: PlatformUser['status'] = confirmSuspendUser.status === 'Active' ? 'Suspended' : 'Active';
    setUsers((prev) => prev.map((u) => (u.id === confirmSuspendUser.id ? { ...u, status: nextStatus } : u)));
    logAudit(
      'Platform Admin',
      'Admin',
      `PUT /admin/users/${confirmSuspendUser.id}`,
      `Changed account status to ${nextStatus}`,
      nextStatus === 'Suspended' ? 'WARNING' : 'SUCCESS'
    );
    addToast('Account Updated', `${confirmSuspendUser.name} is now ${nextStatus}.`, nextStatus === 'Suspended' ? 'warning' : 'success');
    setConfirmSuspendUser(null);
  };

  // Concurrency Lab Simulators
  const runRace1 = () => {
    if (race1State.running) return;
    setRace1State({
      running: true,
      done: false,
      stock: 100,
      reserved: 0,
      logA: 'POST /allocations (60 Blankets) -> Lambda',
      logB: 'POST /allocations (70 Blankets) -> Lambda',
      step: 1,
    });

    setTimeout(() => {
      setRace1State((prev) => ({
        ...prev,
        step: 2,
        logA: 'DynamoDB TransactWriteItems: Condition (avail >= 60) -> EVALUATING',
        logB: 'DynamoDB TransactWriteItems: Condition (avail >= 70) -> EVALUATING',
      }));
    }, 650);

    setTimeout(() => {
      setRace1State({
        running: false,
        done: true,
        stock: 40,
        reserved: 60,
        step: 3,
        logA: '200 OK — COMMITTED! (100 -> 40 available, 60 reserved)',
        logB: '409 CONFLICT — ConditionalCheckFailedException (40 < 70). Zero negative stock!',
      });
      logAudit('Concurrency Lab', 'System', 'TransactWriteItems', 'Race #1 verified: Shelter A committed (60), Shelter B blocked (409)', 'SUCCESS');
    }, 1500);
  };

  const runRace2 = () => {
    if (race2State.running) return;
    setRace2State({
      running: true,
      done: false,
      owner: null,
      logPriya: 'POST /tasks/PK-204/claim (t=0.000ms)',
      logRohan: 'POST /tasks/PK-204/claim (t=0.000ms)',
      step: 1,
    });

    setTimeout(() => {
      setRace2State((prev) => ({
        ...prev,
        step: 2,
        logPriya: 'UpdateItem: attribute_exists(PK) AND status = :AVAILABLE',
        logRohan: 'UpdateItem: attribute_exists(PK) AND status = :AVAILABLE',
      }));
    }, 650);

    setTimeout(() => {
      setRace2State({
        running: false,
        done: true,
        owner: 'Priya Sharma',
        step: 3,
        logPriya: '200 OK — LOCK ACQUIRED! Task PK-204 assigned to Priya.',
        logRohan: '409 CONFLICT — Task already claimed. Graceful UI refresh triggered.',
      });
      logAudit('Concurrency Lab', 'System', 'UpdateItem', 'Race #2 verified: Priya locked PK-204, Rohan rejected (409)', 'SUCCESS');
    }, 1500);
  };

  // Analytics Data
  const inventoryChartData = useMemo(() => {
    const map: Record<string, { category: string; Available: number; Reserved: number; Distributed: number }> = {};
    inventory.forEach((item) => {
      if (!map[item.category]) {
        map[item.category] = { category: item.category, Available: 0, Reserved: 0, Distributed: 0 };
      }
      map[item.category].Available += item.available;
      map[item.category].Reserved += item.reserved;
      map[item.category].Distributed += item.distributed;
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

  const efficiencyTrendData = [
    { day: 'Mon', matched: 42, delivered: 38 },
    { day: 'Tue', matched: 68, delivered: 64 },
    { day: 'Wed', matched: 95, delivered: 91 },
    { day: 'Thu', matched: 120 + liveMetrics.totalReserved, delivered: 112 + liveMetrics.totalDistributed },
  ];

  // Live Sliding Dispatch Cards
  const slidingDispatchCards: EnvelopeCardData[] = useMemo(
    () => [
      {
        id: 'card-req-501',
        kicker: 'CRITICAL SHELTER DISPATCH',
        title: '40 THERMAL BLANKETS',
        subtitle: 'Hope Foundation Night Wing',
        badge: 'SCORE 96/100',
        tagColor: '#FFB5E8',
        letterBg: '#FBFBE9',
        envelopeBg: '#EBD9FA',
        pocketBg: '#DFC5F5',
        description:
          'Cold wave alert active. Deterministic matching selected Helping Hands Foundation (3.4 km) with 100% stock coverage and Condition: New.',
        stats: [
          { label: 'DISTANCE', value: '3.4 km' },
          { label: 'SERVING', value: '140 ppl' },
          { label: 'LOCK', value: 'ATOMIC' },
        ],
        actionLabel: 'Inspect & Approve in Centre Portal',
        targetView: 'workspaces',
        targetRole: 'centre',
      },
      {
        id: 'card-pk-205',
        kicker: 'AVAILABLE VOLUNTEER ROUTE',
        title: '18 WOOL SWEATERS',
        subtitle: 'Sector 4 Hub → Lalpur Chowk',
        badge: '4.1 KM',
        tagColor: '#68D89B',
        letterBg: '#FBFBE9',
        envelopeBg: '#D8F5E5',
        pocketBg: '#BCEAD0',
        description:
          'Pickup task #PK-205 is unlocked and awaiting an atomic volunteer claim via DynamoDB conditional expression (status = :AVAILABLE).',
        stats: [
          { label: 'TASK ID', value: 'PK-205' },
          { label: 'PRIORITY', value: 'HIGH' },
          { label: 'STATUS', value: 'OPEN' },
        ],
        actionLabel: 'Claim Task in Volunteer Portal',
        targetView: 'workspaces',
        targetRole: 'volunteer',
      },
      {
        id: 'card-race-lab',
        kicker: 'CONCURRENCY STRESS GUARD',
        title: 'ZERO OVER-ALLOCATION',
        subtitle: 'Simultaneous Request Shield',
        badge: 'TRANSACT',
        tagColor: '#FFAD49',
        letterBg: '#FBFBE9',
        envelopeBg: '#FCE5C5',
        pocketBg: '#F5D3A3',
        description:
          'When two shelters request the last 100 blankets at the exact same millisecond, DynamoDB TransactWriteItems commits one and returns 409 Conflict to the other.',
        stats: [
          { label: 'CONFLICTS', value: '0 LOST' },
          { label: 'LATENCY', value: '18 ms' },
          { label: 'ENGINE', value: 'DDB TX' },
        ],
        actionLabel: 'Launch Concurrency Stress Lab',
        targetView: 'concurrency',
        targetRole: null,
      },
      {
        id: 'card-telemetry',
        kicker: 'LIVE TRANSLUCENT TELEMETRY',
        title: `${liveMetrics.totalStock} UNITS READY`,
        subtitle: 'Real-Time Network Visibility',
        badge: `${liveMetrics.fulfillmentRate}% RATE`,
        tagColor: '#A8E4FF',
        letterBg: '#FBFBE9',
        envelopeBg: '#D6F0FC',
        pocketBg: '#B8E3F8',
        description:
          'Every inventory movement from Available to Reserved to Distributed streams directly into translucent analytics charts backed by live state.',
        stats: [
          { label: 'AVAILABLE', value: `${liveMetrics.totalStock}` },
          { label: 'RESERVED', value: `${liveMetrics.totalReserved}` },
          { label: 'DISTRIBUTED', value: `${liveMetrics.totalDistributed}` },
        ],
        actionLabel: 'Open Translucent Analytics',
        targetView: 'analytics',
        targetRole: null,
      },
    ],
    [liveMetrics]
  );

  const handleEnvelopeAction = (card: EnvelopeCardData) => {
    setEnvelopeCard(null);
    if (card.targetView) {
      navigateView(card.targetView, card.targetRole || null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1110] text-[#F5F6F2] font-body selection:bg-[#EFD9FF] selection:text-[#141716] relative overflow-x-hidden">
      {/* Paper Tear Overlay */}
      <PaperTearTransition active={tearState.active} themeColor={tearState.color} label={tearState.label} />

      {/* 3D Animated Envelope Pop-Out Modal */}
      <EnvelopeCardModal
        card={envelopeCard}
        onClose={() => setEnvelopeCard(null)}
        onAction={handleEnvelopeAction}
      />

      {/* Top Sticky Navigation + Live Ticker */}
      <Navbar
        activeView={activeView}
        navigateView={navigateView}
        tearEnabled={tearEnabled}
        setTearEnabled={setTearEnabled}
        triggerPaperTear={triggerPaperTear}
        setAuthModalOpen={setAuthModalOpen}
        currentUser={currentUser}
        liveMetrics={liveMetrics}
        selectedStage={selectedStage}
      />

      {/* Views */}
      {activeView === 'overview' && (
        <OverviewView
          bandRefs={bandRefs}
          currentBand={currentBand}
          tearToBand={tearToBand}
          heroPhraseIdx={heroPhraseIdx}
          navigateView={navigateView}
          setEnvelopeCard={setEnvelopeCard}
          slidingDispatchCards={slidingDispatchCards}
          liveMetrics={liveMetrics}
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

      {activeView === 'workflow' && <WorkflowView />}

      {activeView === 'workspaces' && (
        <WorkspacesView
          activeRole={activeRole}
          switchRoleWithTear={switchRoleWithTear}
          requests={requests}
          inventory={inventory}
          computeMatchForRequest={computeMatchForRequest}
          handleApproveAllocation={handleApproveAllocation}
          handleRejectRequest={handleRejectRequest}
          newStock={newStock}
          setNewStock={setNewStock}
          handleAddStock={handleAddStock}
          newReq={newReq}
          setNewReq={setNewReq}
          handleCreateRequest={handleCreateRequest}
          handleConfirmReceipt={handleConfirmReceipt}
          handleReportDiscrepancy={handleReportDiscrepancy}
          tasks={tasks}
          maxDistance={maxDistance}
          setMaxDistance={setMaxDistance}
          taskSearch={taskSearch}
          setTaskSearch={setTaskSearch}
          handleClaimTask={handleClaimTask}
          handleProgressTask={handleProgressTask}
          handleCancelTask={handleCancelTask}
          users={users}
          setConfirmSuspendUser={setConfirmSuspendUser}
          auditLogs={auditLogs}
          auditSearch={auditSearch}
          setAuditSearch={setAuditSearch}
        />
      )}

      {activeView === 'concurrency' && (
        <ConcurrencyView
          race1State={race1State}
          setRace1State={setRace1State}
          runRace1={runRace1}
          race2State={race2State}
          setRace2State={setRace2State}
          runRace2={runRace2}
        />
      )}

      {activeView === 'analytics' && (
        <AnalyticsView
          inventoryChartData={inventoryChartData}
          priorityChartData={priorityChartData}
          efficiencyTrendData={efficiencyTrendData}
          activePieIdx={activePieIdx}
          setActivePieIdx={setActivePieIdx}
          setEnvelopeCard={setEnvelopeCard}
          telemetryCard={slidingDispatchCards[3]}
        />
      )}

      {/* Cognito Auth Modal */}
      <AuthModal
        open={authModalOpen}
        authMode={authMode}
        authEmail={authEmail}
        setAuthEmail={setAuthEmail}
        authRole={authRole}
        setAuthRole={setAuthRole}
        authStep={authStep}
        setAuthStep={setAuthStep}
        onClose={() => setAuthModalOpen(false)}
        setCurrentUser={setCurrentUser}
        navigateView={navigateView}
        addToast={addToast}
      />

      {/* Admin Suspend Confirmation Modal */}
      <SuspendConfirmModal
        user={confirmSuspendUser}
        onCancel={() => setConfirmSuspendUser(null)}
        onConfirm={handleConfirmSuspendToggle}
      />

      {/* Toast Notification Stack */}
      <ToastStack toasts={toasts} />
    </div>
  );
}
