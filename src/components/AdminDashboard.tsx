import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { SERVICE_OPTIONS } from '../data/nervoData';

type LeadStatus = 'new' | 'contacted' | 'in_progress' | 'completed';

interface AdminLead {
  id: number;
  referenceId: string;
  service: string;
  name: string;
  governorate: string;
  phone: string;
  details: string;
  status: LeadStatus;
  notes: string;
  createdAt: string;
}

interface AdminDashboardProps {
  token: string | null;
  onTokenChange: (token: string | null) => void;
  onBackToSite: () => void;
}

const STATUS_META: Record<LeadStatus, { label: string; dotClass: string; textClass: string }> = {
  new: {
    label: 'طلب جديد',
    dotClass: 'bg-[#1D4ED8]',
    textClass: 'text-[#1D4ED8]',
  },
  contacted: {
    label: 'تم التواصل',
    dotClass: 'bg-amber-600',
    textClass: 'text-amber-700',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    dotClass: 'bg-slate-700',
    textClass: 'text-slate-700',
  },
  completed: {
    label: 'مكتمل',
    dotClass: 'bg-emerald-600',
    textClass: 'text-emerald-700',
  },
};

export function AdminDashboard({
  token,
  onTokenChange,
  onBackToSite,
}: AdminDashboardProps) {
  const [authStatusLoading, setAuthStatusLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);
  const [usingEnvPassword, setUsingEnvPassword] = useState(false);

  // Auth form states
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState('');

  // Leads state
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [serviceFilter, setServiceFilter] = useState('all');

  // Active detail drawer & actions
  const [selectedLead, setSelectedLead] = useState<AdminLead | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [copiedPhoneId, setCopiedPhoneId] = useState<number | null>(null);

  const checkAuthStatus = useCallback(async () => {
    setAuthStatusLoading(true);
    try {
      const res = await fetch('/api/admin/auth-status');
      const data = (await res.json()) as { configured?: boolean; usingEnvPassword?: boolean };
      setIsConfigured(Boolean(data.configured));
      setUsingEnvPassword(Boolean(data.usingEnvPassword));
    } catch {
      setAuthError('تعذر التحقق من حالة الخادم.');
    } finally {
      setAuthStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkAuthStatus();
  }, [checkAuthStatus]);

  const fetchLeads = useCallback(
    async (activeToken: string) => {
      setLeadsLoading(true);
      setLeadsError('');
      try {
        const res = await fetch('/api/admin/leads', {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          onTokenChange(null);
          setAuthError('انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.');
          return;
        }
        const data = (await res.json()) as { leads?: AdminLead[]; error?: string };
        if (!res.ok) {
          setLeadsError(data.error || 'تعذر تحميل بيانات العملاء.');
          return;
        }
        setLeads(data.leads || []);
      } catch {
        setLeadsError('تعذر الاتصال بالخادم أثناء تحميل البيانات.');
      } finally {
        setLeadsLoading(false);
      }
    },
    [onTokenChange]
  );

  useEffect(() => {
    if (token) {
      void fetchLeads(token);
    }
  }, [token, fetchLeads]);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (password.length < 8) {
      setAuthError('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('كلمتا المرور غير متطابقتين.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'تعذر حفظ كلمة المرور.');
        await checkAuthStatus();
        return;
      }
      setPassword('');
      setConfirmPassword('');
      setIsConfigured(true);
      onTokenChange(data.token);
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!password) {
      setAuthError('يرجى إدخال كلمة المرور.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'كلمة المرور غير صحيحة.');
        return;
      }
      setPassword('');
      onTokenChange(data.token);
    } catch {
      setAuthError('تعذر الاتصال بالخادم.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleStatusChange = async (leadId: number, status: LeadStatus) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      const data = (await res.json()) as { ok?: boolean; lead?: AdminLead };
      if (res.ok && data.lead) {
        setLeads((prev) => prev.map((item) => (item.id === leadId ? data.lead! : item)));
        if (selectedLead?.id === leadId) {
          setSelectedLead(data.lead);
        }
      }
    } catch {
      setLeadsError('تعذر تحديث حالة الطلب.');
    }
  };

  const handleSaveNotes = async () => {
    if (!token || !selectedLead) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/leads/${selectedLead.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ notes: notesDraft }),
      });
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      const data = (await res.json()) as { ok?: boolean; lead?: AdminLead };
      if (res.ok && data.lead) {
        setLeads((prev) => prev.map((item) => (item.id === selectedLead.id ? data.lead! : item)));
        setSelectedLead(data.lead);
      }
    } catch {
      setLeadsError('تعذر حفظ الملاحظات.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleDeleteLead = async (leadId: number) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/leads/${leadId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onTokenChange(null);
        return;
      }
      if (res.ok) {
        setLeads((prev) => prev.filter((item) => item.id !== leadId));
        setConfirmDeleteId(null);
        if (selectedLead?.id === leadId) {
          setSelectedLead(null);
        }
      }
    } catch {
      setLeadsError('تعذر حذف الطلب.');
    }
  };

  const handleCopyPhone = (leadId: number, phone: string) => {
    void navigator.clipboard?.writeText(phone);
    setCopiedPhoneId(leadId);
    window.setTimeout(() => setCopiedPhoneId(null), 1500);
  };

  const handleExportCsv = () => {
    const headers = [
      'رقم الطلب',
      'الاسم',
      'رقم التواصل',
      'المحافظة',
      'الخدمة المطلوبة',
      'التفاصيل',
      'الحالة',
      'الملاحظات',
      'التاريخ',
    ];
    const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = filteredLeads.map((l) => [
      l.referenceId,
      l.name,
      l.phone,
      l.governorate,
      l.service,
      l.details,
      STATUS_META[l.status]?.label || l.status,
      l.notes,
      new Date(l.createdAt).toLocaleString('ar-EG'),
    ]);
    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nervo-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpiCounts = useMemo(() => {
    return {
      total: leads.length,
      newCount: leads.filter((l) => l.status === 'new').length,
      activeCount: leads.filter((l) => l.status === 'contacted' || l.status === 'in_progress')
        .length,
      completedCount: leads.filter((l) => l.status === 'completed').length,
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (serviceFilter !== 'all' && lead.service !== serviceFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.referenceId.toLowerCase().includes(q) ||
        lead.governorate.toLowerCase().includes(q) ||
        lead.details.toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, statusFilter, serviceFilter]);

  // Unauthenticated View (First-run setup or password login)
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
        <header className="bg-white border-b border-slate-200 h-16 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3 text-sm">
            <span className="font-display text-xl font-bold text-slate-950">NERVO</span>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="text-slate-600 font-medium">لوحة تحكم العملاء</span>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-950 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للموقع</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            {authStatusLoading ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
                <span className="text-sm">جاري التحقق...</span>
              </div>
            ) : !isConfigured ? (
              <form onSubmit={handleSetupSubmit} className="space-y-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                    إعداد كلمة مرور لوحة التحكم
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    لأول مرة: اختر كلمة مرور لحماية بيانات وطلبات العملاء. ستستخدم هذه الكلمة للدخول لاحقًا.
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs sm:text-sm text-red-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="setup-password"
                    className="block text-sm font-semibold text-slate-900 mb-2"
                  >
                    كلمة المرور الجديدة (8 أحرف على الأقل)
                  </label>
                  <div className="relative">
                    <input
                      id="setup-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      dir="ltr"
                      placeholder="••••••••"
                      className="w-full h-11 px-4 pl-11 rounded-xl border border-slate-300 text-right text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-confirm-password"
                    className="block text-sm font-semibold text-slate-900 mb-2"
                  >
                    تأكيد كلمة المرور
                  </label>
                  <input
                    id="setup-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    dir="ltr"
                    placeholder="••••••••"
                    className="w-full h-11 px-4 rounded-xl border border-slate-300 text-right text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {authSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>حفظ كلمة المرور والدخول</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8]">
                    <Lock className="w-5 h-5" />
                  </div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-950">
                    دخول لوحة تحكم NERVO
                  </h1>
                  <p className="text-sm text-slate-600">
                    أدخل كلمة المرور لعرض وإدارة طلبات العملاء المسجلة.
                    {usingEnvPassword ? ' (مفعّلة عبر إعدادات البيئة)' : ''}
                  </p>
                </div>

                {authError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs sm:text-sm text-red-800">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-slate-900 mb-2"
                  >
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      dir="ltr"
                      autoFocus
                      placeholder="••••••••"
                      className="w-full h-11 px-4 pl-11 rounded-xl border border-slate-300 text-right text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {authSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>دخول</span>
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Authenticated Dashboard View
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar Contract: Breadcrumb + 1-2 Actions */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm min-w-0">
          <span className="font-display text-lg font-bold text-slate-950 whitespace-nowrap">
            NERVO
          </span>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <span className="font-semibold text-slate-700 truncate">لوحة تحكم طلبات العملاء</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLeads.length === 0}
            className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير CSV</span>
          </button>

          <button
            type="button"
            onClick={() => void fetchLeads(token)}
            aria-label="تحديث البيانات"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${leadsLoading ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">تحديث</span>
          </button>

          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:text-slate-950 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>الموقع</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onTokenChange(null);
              setSelectedLead(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* 4-Column KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-2xl bg-white divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 overflow-hidden">
          <div className="p-5">
            <div className="text-xs font-medium text-slate-500">إجمالي الطلبات</div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {kpiCounts.total}
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-[#1D4ED8]">طلبات جديدة</div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {kpiCounts.newCount}
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-amber-700">تم التواصل / قيد التنفيذ</div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {kpiCounts.activeCount}
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs font-medium text-emerald-700">طلبات مكتملة</div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-slate-950 tabular-nums mt-1">
              {kpiCounts.completedCount}
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="تصفية حسب الحالة"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl"
            >
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'new', label: 'جديد' },
                  { id: 'contacted', label: 'تم التواصل' },
                  { id: 'in_progress', label: 'قيد التنفيذ' },
                  { id: 'completed', label: 'مكتمل' },
                ] as const
              ).map((tab) => {
                const active = statusFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <select
              aria-label="تصفية حسب الخدمة"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              <option value="all">كل الخدمات</option>
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالاسم، الرقم، المحافظة..."
                className="w-full h-10 pr-9 pl-3 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>
        </div>

        {leadsError && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-4 text-sm text-red-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{leadsError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchLeads(token)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-red-200 rounded-lg cursor-pointer"
            >
              إعادة المحاولة
            </button>
          </div>
        )}

        {/* Leads Data Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {leadsLoading ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="p-4 flex items-center justify-between gap-4 animate-pulse">
                  <div className="h-4 w-24 bg-slate-200 rounded" />
                  <div className="h-4 w-36 bg-slate-200 rounded" />
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-4 w-48 bg-slate-200 rounded hidden md:block" />
                  <div className="h-8 w-24 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : filteredLeads.length === 0 ? (
            <div className="py-16 px-4 text-center space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-slate-100 text-slate-500">
                <Inbox className="w-6 h-6" />
              </div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {leads.length === 0
                  ? 'لا توجد طلبات عملاء مسجلة بعد'
                  : 'لا توجد نتائج مطابقة للبحث'}
              </h2>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {leads.length === 0
                  ? 'أي عميل يسجل طلبه من نموذج "قدم الآن" في الموقع سيظهر هنا فورًا بجميع بياناته.'
                  : 'جرّب تغيير كلمات البحث أو إزالة الفلاتر الحالية لعرض باقي الطلبات.'}
              </p>
              {(searchQuery || statusFilter !== 'all' || serviceFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setServiceFilter('all');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-[#1D4ED8] bg-blue-50 rounded-lg cursor-pointer"
                >
                  عرض كل الطلبات
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4 whitespace-nowrap">رقم الطلب</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">العميل</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">رقم التواصل</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">المحافظة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الخدمة المطلوبة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">الحالة</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">التاريخ</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredLeads.map((lead) => {
                    const meta = STATUS_META[lead.status] || STATUS_META.new;
                    return (
                      <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900 tabular-nums whitespace-nowrap" dir="ltr">
                          {lead.referenceId}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {lead.name}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`tel:${lead.phone}`}
                              dir="ltr"
                              className="text-slate-900 hover:text-[#1D4ED8] font-medium tabular-nums"
                            >
                              {lead.phone}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(lead.id, lead.phone)}
                              aria-label="نسخ الرقم"
                              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {copiedPhoneId === lead.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                          {lead.governorate}
                        </td>
                        <td className="py-3.5 px-4 text-slate-800 max-w-[240px] truncate">
                          {lead.service}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`حالة طلب ${lead.name}`}
                            value={lead.status}
                            onChange={(e) =>
                              void handleStatusChange(lead.id, e.target.value as LeadStatus)
                            }
                            className={`h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] ${meta.textClass}`}
                          >
                            <option value="new">طلب جديد</option>
                            <option value="contacted">تم التواصل</option>
                            <option value="in_progress">قيد التنفيذ</option>
                            <option value="completed">مكتمل</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {new Date(lead.createdAt).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedLead(lead);
                                setNotesDraft(lead.notes || '');
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                            >
                              التفاصيل
                            </button>

                            {confirmDeleteId === lead.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteLead(lead.id)}
                                  className="px-2 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                                >
                                  تأكيد الحذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(lead.id)}
                                aria-label={`حذف طلب ${lead.name}`}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Lead Details Side Modal */}
      {selectedLead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تفاصيل طلب العميل"
          className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <div className="text-xs font-semibold text-[#1D4ED8] tabular-nums" dir="ltr">
                  {selectedLead.referenceId}
                </div>
                <h3 className="font-display text-xl font-bold text-slate-950 mt-0.5">
                  {selectedLead.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                aria-label="إغلاق النافذة"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-slate-500">رقم التواصل</div>
                <a
                  href={`tel:${selectedLead.phone}`}
                  dir="ltr"
                  className="font-semibold text-slate-900 tabular-nums hover:text-[#1D4ED8]"
                >
                  {selectedLead.phone}
                </a>
              </div>
              <div>
                <div className="text-xs text-slate-500">المحافظة</div>
                <div className="font-semibold text-slate-900">{selectedLead.governorate}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-slate-500">الخدمة المطلوبة</div>
                <div className="font-semibold text-slate-900">{selectedLead.service}</div>
              </div>
              <div className="col-span-2 bg-[#F8FAFC] border border-slate-200 rounded-xl p-4">
                <div className="text-xs text-slate-500 mb-1">رسالة العميل</div>
                <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {selectedLead.details}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200">
              <label
                htmlFor="lead-notes"
                className="block text-sm font-semibold text-slate-900"
              >
                ملاحظات المتابعة الداخلية
              </label>
              <textarea
                id="lead-notes"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="سجل هنا نتيجة المكالمة أو موعد المعاينة والتصوير..."
                className="w-full p-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedLead(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  إغلاق
                </button>
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void handleSaveNotes()}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {savingNotes && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>حفظ الملاحظات</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
