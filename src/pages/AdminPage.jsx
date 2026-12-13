import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  RefreshCw,
  FileSpreadsheet,
  FolderArchive,
  Printer,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Download,
  ChevronDown,
} from 'lucide-react';
import {
  supabase,
  TEAM_MEMBERS_TABLE,
  DUE_PAYMENTS_TABLE,
  PHOTO_BUCKET,
  PAYMENT_PROOFS_BUCKET,
} from '../lib/supabaseClient';
import { computeMemberDuesSummary } from '../constants/teamOptions';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import StatsBar from '../components/StatsBar';
import MemberTable from '../components/MemberTable';
import MemberInspectorModal from '../components/MemberInspectorModal';
import {
  exportMembersToExcel,
  downloadMemberPhotosZip,
} from '../utils/exportUtils';

const INITIAL_FILTERS = {
  search: '',
  year_of_study: '',
  subsystem: '',
  blood_group: '',
  verification_status: '',
  dues_status: '',
};

export default function AdminPage() {
  const { user, isAdmin, loading: authChecking } = useAuth();

  const [members, setMembers] = useState([]);
  const [duePayments, setDuePayments] = useState([]);
  const [signedUrls, setSignedUrls] = useState({});
  const [paymentProofUrls, setPaymentProofUrls] = useState({});
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const [exportScope, setExportScope] = useState('verified');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [zipProgress, setZipProgress] = useState(null);
  const [toast, setToast] = useState(null);
  const exportMenuRef = useRef(null);
  const hasLoadedRef = useRef(false);
  const signedUrlCacheRef = useRef({});

  useEffect(() => {
    const handleOutside = (e) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target)) {
        setExportMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  const loadBucketSignedUrls = useCallback(async (bucketName, paths) => {
    const uniquePaths = [...new Set(paths.filter(Boolean))];
    if (uniquePaths.length === 0) return {};

    const now = Date.now();
    const urlMap = {};
    const missingPaths = [];

    uniquePaths.forEach((p) => {
      const cached = signedUrlCacheRef.current[`${bucketName}::${p}`];
      if (cached && cached.expiresAt > now) {
        urlMap[p] = cached.url;
      } else {
        missingPaths.push(p);
      }
    });

    if (missingPaths.length === 0) return urlMap;

    const ttlMs = 45 * 60 * 1000;
    const { data, error } = await supabase.storage
      .from(bucketName)
      .createSignedUrls(missingPaths, 3600);

    if (!error && Array.isArray(data)) {
      data.forEach((item) => {
        if (item.path && item.signedUrl) {
          urlMap[item.path] = item.signedUrl;
          signedUrlCacheRef.current[`${bucketName}::${item.path}`] = {
            url: item.signedUrl,
            expiresAt: now + ttlMs,
          };
        }
      });
      return urlMap;
    }

    const entries = await Promise.all(
      missingPaths.map(async (p) => {
        const res = await supabase.storage
          .from(bucketName)
          .createSignedUrl(p, 3600);
        return [p, res.data?.signedUrl || null];
      })
    );
    entries.forEach(([p, url]) => {
      if (url) {
        urlMap[p] = url;
        signedUrlCacheRef.current[`${bucketName}::${p}`] = {
          url,
          expiresAt: now + ttlMs,
        };
      }
    });
    return urlMap;
  }, []);

  const fetchMembers = useCallback(
    async ({ silent = false } = {}) => {
      const isInitialLoad = !silent && !hasLoadedRef.current;
      if (isInitialLoad) {
        setLoadingMembers(true);
      } else {
        setIsSyncing(true);
      }
      setFetchError('');

      try {
        const [membersRes, duesRes] = await Promise.all([
          supabase
            .from(TEAM_MEMBERS_TABLE)
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from(DUE_PAYMENTS_TABLE)
            .select('*')
            .order('created_at', { ascending: false }),
        ]);

        if (membersRes.error) throw membersRes.error;
        if (duesRes.error) throw duesRes.error;

        const memberRows = membersRes.data || [];
        const dueRows = duesRes.data || [];

        hasLoadedRef.current = true;
        setMembers(memberRows);
        setDuePayments(dueRows);

        const [photoMap, proofMap] = await Promise.all([
          loadBucketSignedUrls(
            PHOTO_BUCKET,
            memberRows.map((r) => r.photo_path)
          ),
          loadBucketSignedUrls(
            PAYMENT_PROOFS_BUCKET,
            dueRows.map((d) => d.screenshot_path)
          ),
        ]);

        setSignedUrls(photoMap);
        setPaymentProofUrls(proofMap);
      } catch (err) {
        setFetchError(err?.message || 'Failed to load team members.');
      } finally {
        setLoadingMembers(false);
        setIsSyncing(false);
      }
    },
    [loadBucketSignedUrls]
  );

  const userId = user?.id || '';
  const userEmail = user?.email || '';

  useEffect(() => {
    if (userId && userEmail && isAdmin) {
      fetchMembers({ silent: hasLoadedRef.current });
    }
  }, [userId, userEmail, isAdmin, fetchMembers]);

  // Live silent sync for new onboarding submissions and dues updates
  useEffect(() => {
    if (!userId || !isAdmin) return undefined;

    let syncTimer = null;
    const scheduleSilentSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        fetchMembers({ silent: true });
      }, 300);
    };

    const channel = supabase
      .channel('admin-roster-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TEAM_MEMBERS_TABLE },
        scheduleSilentSync
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: DUE_PAYMENTS_TABLE },
        scheduleSilentSync
      )
      .subscribe();

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      supabase.removeChannel(channel);
    };
  }, [userId, isAdmin, fetchMembers]);

  const membersWithDues = useMemo(() => {
    const duesByMember = {};
    duePayments.forEach((d) => {
      if (!duesByMember[d.member_id]) {
        duesByMember[d.member_id] = [];
      }
      duesByMember[d.member_id].push(d);
    });

    return members.map((m) => {
      const memberDues = duesByMember[m.id] || [];
      const duesSummary = computeMemberDuesSummary(memberDues);
      return {
        ...m,
        duePayments: memberDues,
        duesSummary,
        verifiedTotal: duesSummary.verifiedTotal,
        pendingCount: duesSummary.pendingCount,
        balanceDue: duesSummary.balanceDue,
      };
    });
  }, [members, duePayments]);

  const filteredMembers = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return membersWithDues.filter((m) => {
      if (query) {
        const nameMatch = (m.full_name || '').toLowerCase().includes(query);
        const rollMatch = (m.roll_number || '').toLowerCase().includes(query);
        const emailMatch = (m.email || '').toLowerCase().includes(query);
        if (!nameMatch && !rollMatch && !emailMatch) return false;
      }
      if (filters.year_of_study && m.year_of_study !== filters.year_of_study) {
        return false;
      }
      if (filters.subsystem && m.subsystem !== filters.subsystem) {
        return false;
      }
      if (filters.blood_group && m.blood_group !== filters.blood_group) {
        return false;
      }
      if (
        filters.verification_status &&
        m.verification_status !== filters.verification_status
      ) {
        return false;
      }
      if (
        filters.dues_status &&
        m.duesSummary?.duesCategory !== filters.dues_status
      ) {
        return false;
      }
      return true;
    });
  }, [membersWithDues, filters]);

  const verifiedMembers = useMemo(
    () => membersWithDues.filter((m) => m.verification_status === 'verified'),
    [membersWithDues]
  );

  const exportTargetMembers =
    exportScope === 'verified' ? verifiedMembers : filteredMembers;

  const selectedMember = useMemo(
    () => membersWithDues.find((m) => m.id === selectedMemberId) || null,
    [membersWithDues, selectedMemberId]
  );

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleMemberUpdated = (updatedRow) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === updatedRow.id ? updatedRow : m))
    );
    showToast(
      'success',
      `Updated ${updatedRow.full_name} (${(updatedRow.verification_status || 'pending').toUpperCase()}).`
    );
  };

  const handleMemberDeleted = (deletedRow, storageWarning = '') => {
    setMembers((prev) => prev.filter((m) => m.id !== deletedRow.id));
    setDuePayments((prev) =>
      prev.filter((d) => d.member_id !== deletedRow.id)
    );
    setSelectedMemberId(null);
    if (storageWarning) {
      showToast(
        'error',
        `Deleted ${deletedRow.full_name} from roster, but ${storageWarning}`
      );
    } else {
      showToast(
        'success',
        `Deleted ${deletedRow.full_name} (${deletedRow.roll_number}) and passport photo.`
      );
    }
  };

  const handleDuePaymentUpdated = (updatedDue, message) => {
    setDuePayments((prev) => {
      const idx = prev.findIndex(
        (d) =>
          d.id === updatedDue.id ||
          (d.member_id === updatedDue.member_id &&
            Number(d.installment_number) ===
              Number(updatedDue.installment_number))
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updatedDue;
        return next;
      }
      return [updatedDue, ...prev];
    });
    showToast('success', message || 'Dues installment updated.');
  };

  const handleExportExcel = () => {
    if (exportTargetMembers.length === 0) {
      showToast(
        'error',
        `No ${
          exportScope === 'verified' ? 'verified' : 'filtered'
        } members available to export.`
      );
      return;
    }
    exportMembersToExcel(
      exportTargetMembers,
      exportScope === 'verified' ? 'Verified' : 'Filtered'
    );
    showToast(
      'success',
      `Exported ${exportTargetMembers.length} member(s) to Excel.`
    );
  };

  const handleDownloadPhotosZip = async () => {
    if (exportTargetMembers.length === 0) {
      showToast(
        'error',
        `No ${
          exportScope === 'verified' ? 'verified' : 'filtered'
        } members available to download.`
      );
      return;
    }

    setZipProgress({ current: 0, total: exportTargetMembers.length });
    try {
      const result = await downloadMemberPhotosZip(
        exportTargetMembers,
        (prog) => setZipProgress(prog)
      );

      if (result.downloaded === 0) {
        showToast('error', 'No photos could be downloaded from storage.');
      } else if (result.failed.length > 0) {
        showToast(
          'error',
          `Downloaded ${result.downloaded}/${result.total} photos. ${result.failed.length} failed.`
        );
      } else {
        showToast(
          'success',
          `Bundled ${result.downloaded} passport photo(s) into Gepard_Racing_Passport_Photos.zip.`
        );
      }
    } catch (err) {
      showToast('error', err?.message || 'Failed to build ZIP archive.');
    } finally {
      setZipProgress(null);
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grid-light text-[#111111] dark:text-slate-100">
        <Loader2 className="h-8 w-8 animate-spin text-[#E63214]" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-grid-light text-[#111111] transition-colors duration-300 dark:text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
        {/* Compact Page Header & Consolidated Export Toolbar */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end dark:border-slate-800">
          <div>
            <h1 className="mt-3 mb-3 font-display text-4xl text-[#111111] sm:text-5xl dark:text-white">
              ROSTER &amp;{' '}
              <span className="relative inline-block px-3 py-0.5">
                <span
                  className="absolute inset-0 -z-0 -rotate-1 -skew-x-6 rounded-sm bg-[#E63214]"
                  aria-hidden="true"
                />
                <span className="relative z-10 text-white">VERIFICATION</span>
              </span>
            </h1>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Signed in as{' '}
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                {user.email}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Scope Toggle */}
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 text-xs shadow-xs dark:border-slate-700 dark:bg-[#14171D]">
              <button
                type="button"
                onClick={() => setExportScope('verified')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  exportScope === 'verified'
                    ? 'bg-[#111111] text-white dark:bg-[#E63214]'
                    : 'text-slate-600 hover:text-[#111111] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Verified ({verifiedMembers.length})
              </button>
              <button
                type="button"
                onClick={() => setExportScope('filtered')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  exportScope === 'filtered'
                    ? 'bg-[#111111] text-white dark:bg-[#E63214]'
                    : 'text-slate-600 hover:text-[#111111] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Filtered ({filteredMembers.length})
              </button>
            </div>

            {/* Consolidated Export Dropdown */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                disabled={Boolean(zipProgress)}
                onClick={() => setExportMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#E63214] px-4 py-2 text-xs font-bold text-white shadow-xs transition-all duration-300 ease-out hover:bg-[#C8270D] active:scale-[0.98] active:bg-[#A81F09] disabled:opacity-60"
              >
                {zipProgress ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>
                      Zipping {zipProgress.current}/{zipProgress.total}...
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Export</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        exportMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </>
                )}
              </button>

              {exportMenuOpen && (
                <div className="animate-modal-pop absolute right-0 z-30 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-700 dark:bg-[#14171D]">
                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      handleExportExcel();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#111111] dark:text-slate-200 dark:hover:bg-[#1B1F27] dark:hover:text-white"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p>Export Excel (.xlsx)</p>
                      <p className="text-[11px] font-normal text-slate-400">
                        {exportScope === 'verified'
                          ? `${verifiedMembers.length} verified members`
                          : `${filteredMembers.length} filtered rows`}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setExportMenuOpen(false);
                      handleDownloadPhotosZip();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#111111] dark:text-slate-200 dark:hover:bg-[#1B1F27] dark:hover:text-white"
                  >
                    <FolderArchive className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <div>
                      <p>Download Photos (.zip)</p>
                      <p className="text-[11px] font-normal text-slate-400">
                        Passport JPEGs archive
                      </p>
                    </div>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <Link
                    to="/admin/emergency-print"
                    onClick={() => setExportMenuOpen(false)}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-[#111111] dark:text-slate-200 dark:hover:bg-[#1B1F27] dark:hover:text-white"
                  >
                    <Printer className="h-4 w-4 text-[#E63214]" />
                    <div>
                      <p>Print Emergency Sheet</p>
                      <p className="text-[11px] font-normal text-slate-400">
                        Pit-box blood &amp; medical PDF
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => fetchMembers({ silent: true })}
              disabled={loadingMembers || isSyncing}
              title="Refresh data"
              aria-label="Refresh data"
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-xs transition-all duration-300 ease-out hover:border-[#111111] hover:text-[#111111] active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingMembers || isSyncing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`animate-fade-up flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-sm ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {fetchError && (
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-rose-600 bg-rose-50 p-4 text-sm font-bold text-rose-900 dark:border-rose-500/70 dark:bg-rose-950/60 dark:text-rose-200">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{fetchError}</span>
          </div>
        )}

        {/* Summary Stats Bar */}
        <StatsBar members={membersWithDues} />

        {/* Search & Multi-Filter Table */}
        <MemberTable
          members={filteredMembers}
          signedUrls={signedUrls}
          loading={loadingMembers}
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={() => setFilters(INITIAL_FILTERS)}
          onInspect={(m) => setSelectedMemberId(m.id)}
        />
      </main>

      {/* Inspection Side Drawer */}
      <MemberInspectorModal
        member={selectedMember}
        photoUrl={selectedMember ? signedUrls[selectedMember.photo_path] : null}
        paymentProofUrls={paymentProofUrls}
        onClose={() => setSelectedMemberId(null)}
        onMemberUpdated={handleMemberUpdated}
        onMemberDeleted={handleMemberDeleted}
        onDuePaymentUpdated={handleDuePaymentUpdated}
      />
    </div>
  );
}
