import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  LogOut,
  RefreshCw,
  FileSpreadsheet,
  FolderArchive,
  Printer,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  supabase,
  TEAM_MEMBERS_TABLE,
  PHOTO_BUCKET,
} from '../lib/supabaseClient';
import Navbar from '../components/Navbar';
import AdminLogin from '../components/AdminLogin';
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
};

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [members, setMembers] = useState([]);
  const [signedUrls, setSignedUrls] = useState({});
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [selectedMemberId, setSelectedMemberId] = useState(null);

  const [exportScope, setExportScope] = useState('verified');
  const [zipProgress, setZipProgress] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data?.session || null);
        setAuthChecking(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthChecking(false);
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 5000);
  };

  const loadSignedUrls = useCallback(async (rows) => {
    const paths = rows.map((r) => r.photo_path).filter(Boolean);
    if (paths.length === 0) {
      setSignedUrls({});
      return;
    }

    const { data, error } = await supabase.storage
      .from(PHOTO_BUCKET)
      .createSignedUrls(paths, 3600);

    if (!error && Array.isArray(data)) {
      const urlMap = {};
      data.forEach((item) => {
        if (item.path && item.signedUrl) {
          urlMap[item.path] = item.signedUrl;
        }
      });
      setSignedUrls(urlMap);
      return;
    }

    const entries = await Promise.all(
      paths.map(async (p) => {
        const res = await supabase.storage
          .from(PHOTO_BUCKET)
          .createSignedUrl(p, 3600);
        return [p, res.data?.signedUrl || null];
      })
    );
    setSignedUrls(Object.fromEntries(entries.filter(([, url]) => Boolean(url))));
  }, []);

  const fetchMembers = useCallback(async () => {
    setLoadingMembers(true);
    setFetchError('');
    try {
      const { data, error } = await supabase
        .from(TEAM_MEMBERS_TABLE)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const rows = data || [];
      setMembers(rows);
      await loadSignedUrls(rows);
    } catch (err) {
      setFetchError(err?.message || 'Failed to load team members.');
    } finally {
      setLoadingMembers(false);
    }
  }, [loadSignedUrls]);

  useEffect(() => {
    if (session) {
      fetchMembers();
    }
  }, [session, fetchMembers]);

  const filteredMembers = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return members.filter((m) => {
      if (query) {
        const nameMatch = (m.full_name || '').toLowerCase().includes(query);
        const rollMatch = (m.roll_number || '').toLowerCase().includes(query);
        if (!nameMatch && !rollMatch) return false;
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
      return true;
    });
  }, [members, filters]);

  const verifiedMembers = useMemo(
    () => members.filter((m) => m.verification_status === 'verified'),
    [members]
  );

  const exportTargetMembers =
    exportScope === 'verified' ? verifiedMembers : filteredMembers;

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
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
      `Updated ${updatedRow.full_name} (${updatedRow.verification_status.toUpperCase()}).`
    );
  };

  const handleMemberDeleted = (deletedRow, storageWarning = '') => {
    setMembers((prev) => prev.filter((m) => m.id !== deletedRow.id));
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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setMembers([]);
    setSignedUrls({});
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grid-light text-[#171e19]">
        <Loader2 className="h-8 w-8 animate-spin text-[#171e19]" />
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onLoginSuccess={(s) => setSession(s)} />;
  }

  return (
    <div className="min-h-screen bg-grid-light text-[#171e19]">
      <Navbar
        rightSlot={
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#171e19] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#272727] sm:text-sm"
          >
            <LogOut className="h-3.5 w-3.5 text-[#ffe17c]" />
            <span>Sign Out</span>
          </button>
        }
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-28 sm:px-6">
        {/* Top Command Header & Competition Export Toolbar */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border-2 border-[#171e19] bg-[#171e19] p-6 text-white shadow-xl lg:flex-row lg:items-center">
          <div>
            <span className="inline-block rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#171e19]">
              Command Center
            </span>
            <h1 className="mt-2 font-display text-4xl text-white sm:text-5xl">
              ROSTER &amp; VERIFICATION
            </h1>
            <p className="mt-1 text-xs font-medium text-[#b7c6c2]">
              Signed in as{' '}
              <span className="font-mono text-white">{session.user?.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Scope Toggle */}
            <div className="flex items-center rounded-lg border border-[#b7c6c2]/20 bg-[#272727] p-1 text-xs">
              <button
                type="button"
                onClick={() => setExportScope('verified')}
                className={`rounded-md px-3 py-1.5 font-bold transition ${
                  exportScope === 'verified'
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'text-[#b7c6c2] hover:text-white'
                }`}
              >
                Verified ({verifiedMembers.length})
              </button>
              <button
                type="button"
                onClick={() => setExportScope('filtered')}
                className={`rounded-md px-3 py-1.5 font-bold transition ${
                  exportScope === 'filtered'
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'text-[#b7c6c2] hover:text-white'
                }`}
              >
                Filtered ({filteredMembers.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ffe17c] px-4 py-2 text-xs font-bold text-[#171e19] transition hover:bg-[#ffd64f]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export Excel (.xlsx)
            </button>

            <button
              type="button"
              disabled={Boolean(zipProgress)}
              onClick={handleDownloadPhotosZip}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#b7c6c2]/25 bg-[#272727] px-4 py-2 text-xs font-bold text-white transition hover:border-[#ffe17c] disabled:opacity-60"
            >
              {zipProgress ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#ffe17c]" />
                  Zipping {zipProgress.current}/{zipProgress.total}...
                </>
              ) : (
                <>
                  <FolderArchive className="h-4 w-4 text-[#ffe17c]" />
                  Download Photos (.zip)
                </>
              )}
            </button>

            <Link
              to="/admin/emergency-print"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#b7c6c2]/25 bg-[#272727] px-4 py-2 text-xs font-bold text-white transition hover:border-[#ffe17c]"
            >
              <Printer className="h-4 w-4 text-[#ffe17c]" />
              Emergency Sheet
            </Link>

            <button
              type="button"
              onClick={fetchMembers}
              disabled={loadingMembers}
              title="Refresh data"
              className="inline-flex items-center justify-center rounded-lg border border-[#b7c6c2]/25 bg-[#272727] p-2 text-white transition hover:border-[#ffe17c] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loadingMembers ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Toast Notification */}
        {toast && (
          <div
            className={`flex items-center gap-2.5 rounded-xl border-2 px-4 py-3 text-xs font-bold shadow-md ${
              toast.type === 'success'
                ? 'border-[#171e19] bg-[#ffe17c] text-[#171e19]'
                : 'border-rose-600 bg-rose-50 text-rose-900'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{toast.message}</span>
          </div>
        )}

        {fetchError && (
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-rose-600 bg-rose-50 p-4 text-sm font-bold text-rose-900">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{fetchError}</span>
          </div>
        )}

        {/* Summary Stats Bar */}
        <StatsBar members={members} />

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
        onClose={() => setSelectedMemberId(null)}
        onMemberUpdated={handleMemberUpdated}
        onMemberDeleted={handleMemberDeleted}
      />
    </div>
  );
}
