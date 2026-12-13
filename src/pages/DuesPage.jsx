import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  KeyRound,
  Search,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Image as ImageIcon,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import {
  supabase,
  TEAM_MEMBERS_TABLE,
  DUE_PAYMENTS_TABLE,
  PAYMENT_PROOFS_BUCKET,
  isSupabaseConfigured,
} from '../lib/supabaseClient';
import {
  TOTAL_TEAM_FEE,
  formatINR,
  buildPaymentProofFilename,
  computeMemberDuesSummary,
} from '../constants/teamOptions';

function InstallmentCard({
  item,
  memberId,
  rollNumber,
  accessCode,
  onSubmitted,
  index = 0,
}) {
  const [transactionId, setTransactionId] = useState(
    item.status === 'rejected' ? item.record?.transaction_id || '' : ''
  );
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cardError, setCardError] = useState('');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const applySelectedFile = (selected) => {
    setCardError('');
    if (!selected) return;

    if (!selected.type.startsWith('image/')) {
      setCardError('Please select a valid image (JPG, PNG, or WebP).');
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setCardError('Screenshot file size must be under 10 MB.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleFileChange = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    applySelectedFile(selected);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    applySelectedFile(e.dataTransfer.files?.[0]);
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setCardError('');

    const trimmedUtr = transactionId.trim();
    if (!trimmedUtr) {
      setCardError('Please enter your UPI Transaction ID / UTR number.');
      return;
    }
    if (!file) {
      setCardError('Please upload your payment screenshot.');
      return;
    }

    setSubmitting(true);
    try {
      const screenshotPath = buildPaymentProofFilename(
        rollNumber,
        item.number,
        file.name
      );

      const { error: uploadErr } = await supabase.storage
        .from(PAYMENT_PROOFS_BUCKET)
        .upload(screenshotPath, file, {
          contentType: file.type || 'image/jpeg',
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadErr) {
        const msg = (uploadErr.message || '').toLowerCase();
        if (
          String(uploadErr.statusCode) === '404' ||
          msg.includes('bucket not found')
        ) {
          throw new Error(
            'Storage bucket "payment-proofs" was not found. Contact team admin.'
          );
        }
        throw new Error(`Screenshot upload failed: ${uploadErr.message}`);
      }

      const saveDirectToTable = async () => {
        const proofPayload = {
          transaction_id: trimmedUtr,
          screenshot_path: screenshotPath,
          payment_mode: 'UPI',
          status: 'pending',
          admin_notes: null,
          updated_at: new Date().toISOString(),
        };

        const { error: tableErr } = item.record?.id
          ? await supabase
              .from(DUE_PAYMENTS_TABLE)
              .update(proofPayload)
              .eq('id', item.record.id)
          : await supabase.from(DUE_PAYMENTS_TABLE).insert([
              {
                member_id: memberId,
                installment_number: item.number,
                amount: item.amount,
                ...proofPayload,
              },
            ]);

        if (tableErr) {
          throw new Error(
            tableErr.message || 'Failed to save payment proof record.'
          );
        }
      };

      if (accessCode) {
        const { error: rpcErr } = await supabase.rpc('submit_due_payment', {
          p_roll_number: rollNumber,
          p_access_code: accessCode,
          p_installment_number: item.number,
          p_transaction_id: trimmedUtr,
          p_screenshot_path: screenshotPath,
        });

        if (rpcErr) {
          const code = String(rpcErr.code || '');
          const msg = (rpcErr.message || '').toLowerCase();
          if (memberId && (code === '42501' || msg.includes('passcode'))) {
            await saveDirectToTable();
          } else if (code === '42501' || msg.includes('passcode')) {
            throw new Error('Invalid Team Access Passcode.');
          } else if (code === 'P0002' || msg.includes('not found')) {
            throw new Error(
              'Member record not found. Please re-verify lookup.'
            );
          } else {
            throw new Error(rpcErr.message || 'Failed to submit payment proof.');
          }
        }
      } else if (memberId) {
        await saveDirectToTable();
      } else {
        throw new Error(
          'Unable to verify member credentials for payment submission.'
        );
      }

      handleClearFile();
      await onSubmitted(item.number);
    } catch (err) {
      setCardError(err?.message || 'Unable to submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const isVerified = item.status === 'verified';
  const isPending = item.status === 'pending';
  const isRejected = item.status === 'rejected';

  return (
    <div
      style={{ animationDelay: `${index * 70}ms` }}
      className={`animate-fade-up flex flex-col justify-between rounded-2xl border-2 p-6 shadow-xs transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md ${
        isVerified
          ? 'border-emerald-600 bg-white dark:border-emerald-600/80 dark:bg-[#14171D]'
          : isPending
            ? 'border-amber-300 bg-[#FAFAFA] dark:border-amber-600/50 dark:bg-[#14171D]'
            : 'border-slate-200 bg-white hover:border-[#111111] dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-600'
      }`}
    >
      <div>
        {/* Card Header */}
        <div className="flex h-[96px] items-start justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div className="min-w-0">
            <span className="block font-mono text-[11px] font-bold uppercase leading-none tracking-widest text-slate-500 dark:text-slate-400">
              Due 0{item.number}
            </span>
            <h3 className="mt-2 whitespace-nowrap font-display text-2xl text-[#111111] xl:text-[26px] dark:text-white">
              {item.label}
            </h3>
            <p className="mt-1.5 font-mono text-xl font-bold leading-none text-[#111111] dark:text-slate-100">
              {formatINR(item.amount)}
            </p>
          </div>

          <div className="shrink-0">
            {isVerified && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                Verified ✓
              </span>
            )}
            {isPending && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
                <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                Pending Verification
              </span>
            )}
            {isRejected && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
                <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                Rejected
              </span>
            )}
            {item.status === 'unpaid' && (
              <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-300">
                Not Paid
              </span>
            )}
          </div>
        </div>

        {/* Verified State */}
        {isVerified && (
          <div className="mt-5 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-800/50 dark:bg-emerald-950/30">
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Payment Mode
              </span>
              <p className="font-bold text-[#111111] dark:text-slate-100">
                {item.record?.payment_mode || 'UPI'}
              </p>
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Transaction ID / Reference
              </span>
              <p className="break-all font-mono font-bold text-[#111111] dark:text-slate-100">
                {item.record?.transaction_id || 'Direct Entry'}
              </p>
            </div>
            {item.record?.admin_notes && (
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Admin Remark
                </span>
                <p className="font-medium text-[#111111] dark:text-slate-200">
                  {item.record.admin_notes}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Pending Verification State (Locked) */}
        {isPending && (
          <div className="mt-5 space-y-3 rounded-xl border border-amber-200 bg-white p-4 text-xs dark:border-amber-800/50 dark:bg-[#1B1F27]">
            <p className="font-bold text-[#111111] dark:text-slate-100">
              Screenshot submitted and awaiting team treasurer verification.
            </p>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Submitted UTR / Ref
              </span>
              <p className="break-all font-mono font-bold text-[#111111] dark:text-slate-100">
                {item.record?.transaction_id}
              </p>
            </div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Editing is locked while this installment is under review.
            </p>
          </div>
        )}

        {/* Rejected Alert */}
        {isRejected && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
            <p className="font-bold">
              Previous proof was rejected — please upload a corrected screenshot.
            </p>
            {item.record?.admin_notes && (
              <p className="mt-1 font-medium">
                Admin Note: {item.record.admin_notes}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Upload Form for Not Paid / Rejected */}
      {(item.status === 'unpaid' || isRejected) && (
        <form onSubmit={handleSubmitProof} className="mt-5 space-y-4">
          {cardError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs font-bold text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{cardError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor={`utr-${item.number}`}
              className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#111111] dark:text-slate-200"
            >
              UPI Transaction ID / UTR <span className="text-[#E63214]">*</span>
            </label>
            <input
              id={`utr-${item.number}`}
              type="text"
              value={transactionId}
              onChange={(e) => {
                setTransactionId(e.target.value);
                if (cardError) setCardError('');
              }}
              placeholder="e.g., 432198765432"
              className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] px-3.5 py-2 font-mono text-sm font-bold text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:bg-white focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0F1217] dark:focus:ring-[#E63214]/25"
            />
          </div>

          <div>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-[#111111] dark:text-slate-200">
              Payment Screenshot <span className="text-[#E63214]">*</span>
            </span>

            {previewUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-[#FAFAFA] p-2 dark:border-slate-700 dark:bg-[#1B1F27]">
                <img
                  src={previewUrl}
                  alt={`Due ${item.number} preview`}
                  className="mx-auto max-h-44 rounded-lg object-contain"
                />
                <div className="mt-2 flex items-center justify-between px-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="truncate font-mono">{file?.name}</span>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="inline-flex items-center gap-1 font-bold text-rose-600 hover:text-rose-700 dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-all duration-300 ease-out ${
                  isDragging
                    ? 'scale-[1.01] border-[#E63214] bg-[#FEF3F1] dark:bg-[#E63214]/15'
                    : 'border-slate-300 bg-[#FAFAFA] hover:border-[#E63214] hover:bg-[#FEF3F1]/40 dark:border-slate-700 dark:bg-[#1B1F27] dark:hover:border-[#E63214] dark:hover:bg-[#14171D]'
                }`}
              >
                <ImageIcon
                  className={`mb-1.5 h-6 w-6 transition-colors duration-300 ease-out ${
                    isDragging
                      ? 'text-[#E63214]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <span className="text-xs font-bold text-[#111111] dark:text-slate-100">
                  Choose Screenshot (JPG / PNG / WebP)
                </span>
                <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Max 10 MB · Ensure UTR &amp; amount are visible
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E63214] px-4 py-2.5 font-display text-lg text-white shadow-sm transition-all duration-300 ease-out hover:bg-[#C8270D] active:scale-[0.98] active:bg-[#A81F09] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                UPLOADING PROOF...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                SUBMIT PAYMENT PROOF
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}

export default function DuesPage() {
  const { user, isAdmin, loading: authLoading } = useAuth();

  const [rollNumber, setRollNumber] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);

  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const [autoLoading, setAutoLoading] = useState(() => !isAdmin);
  const [autoError, setAutoError] = useState('');

  const [memberDues, setMemberDues] = useState(null);
  const [verifiedCredentials, setVerifiedCredentials] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const hasLoadedRef = useRef(false);

  const fetchDuesStatus = useCallback(async (roll, code) => {
    const { data, error } = await supabase.rpc('get_member_dues_status', {
      p_roll_number: roll,
      p_access_code: code,
    });

    if (error) {
      const errCode = String(error.code || '');
      const errMsg = (error.message || '').toLowerCase();
      if (errCode === '42501' || errMsg.includes('passcode')) {
        throw new Error('Invalid Team Access Passcode.');
      }
      if (
        errCode === 'P0002' ||
        errMsg.includes('not found') ||
        errMsg.includes('unregistered')
      ) {
        throw new Error(
          'Roll Number not found. Please complete onboarding first.'
        );
      }
      throw new Error(error.message || 'Unable to fetch dues status.');
    }

    const payload = Array.isArray(data) ? data[0] : data;
    if (!payload || !payload.member_id) {
      throw new Error(
        'Roll Number not found. Please complete onboarding first.'
      );
    }

    return payload;
  }, []);

  const userId = user?.id || '';
  const userEmail = (user?.email || '').trim().toLowerCase();

  useEffect(() => {
    hasLoadedRef.current = false;
  }, [userId, userEmail]);

  const loadMemberDuesByAccount = useCallback(
    async ({ silent = false } = {}) => {
      if (!userEmail || !isSupabaseConfigured) {
        setAutoLoading(false);
        return;
      }

      if (!silent && !hasLoadedRef.current) {
        setAutoLoading(true);
      }
      setAutoError('');

      try {
        let memberRow = null;

        if (userId) {
          const { data: byUser, error: userErr } = await supabase
            .from(TEAM_MEMBERS_TABLE)
            .select('*')
            .eq('user_id', userId)
            .limit(1)
            .maybeSingle();
          if (userErr) throw userErr;
          if (byUser) memberRow = byUser;
        }

        if (!memberRow) {
          const escapedEmail = userEmail.replace(/([%_\\])/g, '\\$1');
          const { data: byEmail, error: emailErr } = await supabase
            .from(TEAM_MEMBERS_TABLE)
            .select('*')
            .ilike('email', escapedEmail)
            .limit(1)
            .maybeSingle();
          if (emailErr) throw emailErr;
          if (
            byEmail &&
            (byEmail.email || '').trim().toLowerCase() === userEmail
          ) {
            memberRow = byEmail;
          }
        }

        if (!memberRow) {
          hasLoadedRef.current = true;
          setMemberDues(null);
          setVerifiedCredentials(null);
          return;
        }

        const { data: dueRows, error: duesErr } = await supabase
          .from(DUE_PAYMENTS_TABLE)
          .select('*')
          .eq('member_id', memberRow.id)
          .order('installment_number', { ascending: true });

        if (duesErr) {
          if (memberRow.access_code && memberRow.roll_number) {
            const rpcPayload = await fetchDuesStatus(
              memberRow.roll_number,
              memberRow.access_code
            );
            hasLoadedRef.current = true;
            setMemberDues(rpcPayload);
            setVerifiedCredentials({
              roll: memberRow.roll_number,
              code: memberRow.access_code,
            });
            return;
          }
          throw duesErr;
        }

        hasLoadedRef.current = true;
        setMemberDues({
          member_id: memberRow.id,
          full_name: memberRow.full_name,
          roll_number: memberRow.roll_number,
          subsystem: memberRow.subsystem,
          dues: dueRows || [],
        });
        setVerifiedCredentials({
          roll: memberRow.roll_number,
          code: memberRow.access_code || '',
        });
      } catch (err) {
        setAutoError(
          err?.message || 'Unable to load your team dues status right now.'
        );
      } finally {
        setAutoLoading(false);
      }
    },
    [userId, userEmail, fetchDuesStatus]
  );

  useEffect(() => {
    if (authLoading) return;
    if (isAdmin) {
      setAutoLoading(false);
      return;
    }
    loadMemberDuesByAccount({ silent: hasLoadedRef.current });
  }, [authLoading, isAdmin, loadMemberDuesByAccount]);

  // Live silent sync for treasurer approvals/rejections on active member dues
  const activeMemberId = memberDues?.member_id || '';
  useEffect(() => {
    if (!activeMemberId) return undefined;

    let syncTimer = null;
    const scheduleDuesSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(async () => {
        try {
          if (isAdmin && verifiedCredentials?.roll && verifiedCredentials?.code) {
            const refreshed = await fetchDuesStatus(
              verifiedCredentials.roll,
              verifiedCredentials.code
            );
            setMemberDues(refreshed);
          } else if (!isAdmin) {
            await loadMemberDuesByAccount({ silent: true });
          }
        } catch {
          // Ignore silent sync errors
        }
      }, 300);
    };

    const channel = supabase
      .channel(`member-dues-sync-${activeMemberId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: DUE_PAYMENTS_TABLE,
          filter: `member_id=eq.${activeMemberId}`,
        },
        scheduleDuesSync
      )
      .subscribe();

    return () => {
      if (syncTimer) clearTimeout(syncTimer);
      supabase.removeChannel(channel);
    };
  }, [
    activeMemberId,
    isAdmin,
    verifiedCredentials?.roll,
    verifiedCredentials?.code,
    fetchDuesStatus,
    loadMemberDuesByAccount,
  ]);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setToastMsg('');

    if (!isSupabaseConfigured) {
      setLookupError(
        'Supabase is not configured. Check your .env environment variables.'
      );
      return;
    }

    const cleanRoll = rollNumber.trim().toUpperCase();
    const cleanCode = accessCode.trim();

    if (!cleanRoll) {
      setLookupError('Please enter your college Roll Number.');
      return;
    }
    if (!cleanCode) {
      setLookupError('Please enter your Team Access Passcode.');
      return;
    }

    setLookupLoading(true);
    try {
      const payload = await fetchDuesStatus(cleanRoll, cleanCode);
      setMemberDues(payload);
      setVerifiedCredentials({ roll: cleanRoll, code: cleanCode });
    } catch (err) {
      setLookupError(err?.message || 'Lookup failed.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleInstallmentSubmitted = async (installmentNumber) => {
    if (isAdmin && verifiedCredentials?.roll && verifiedCredentials?.code) {
      const refreshed = await fetchDuesStatus(
        verifiedCredentials.roll,
        verifiedCredentials.code
      );
      setMemberDues(refreshed);
    } else {
      await loadMemberDuesByAccount({ silent: true });
    }
    setToastMsg(
      `Installment ${installmentNumber} payment proof uploaded and queued for verification.`
    );
    setTimeout(() => setToastMsg(''), 6000);
  };

  const handleSwitchMember = () => {
    if (!isAdmin) return;
    setMemberDues(null);
    setVerifiedCredentials(null);
    setToastMsg('');
    setLookupError('');
  };

  const summary = memberDues
    ? computeMemberDuesSummary(memberDues.dues || [])
    : null;
  const progressPct = summary
    ? Math.min(100, Math.round((summary.verifiedTotal / TOTAL_TEAM_FEE) * 100))
    : 0;
  const [displayPct, setDisplayPct] = useState(0);

  useEffect(() => {
    if (!memberDues) {
      setDisplayPct(0);
      return;
    }
    const id = requestAnimationFrame(() => setDisplayPct(progressPct));
    return () => cancelAnimationFrame(id);
  }, [progressPct, memberDues]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#111111] transition-colors duration-300 dark:bg-[#0B0D10] dark:text-slate-100">
      <Navbar />

      <main className="bg-grid-light flex-1 px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
        <div className="mx-auto max-w-6xl">
          {/* Page Header */}
          <div className="mb-10 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#111111] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
              <span className="h-2 w-2 rounded-full bg-[#E63214]" />
              Season 2026 Fee Tracker · ₹10,000 Total
            </div>
            <h1 className="mt-3 mb-3 font-display text-5xl text-[#111111] sm:text-7xl dark:text-white">
              TEAM DUES &amp;{' '}
              <span className="relative inline-block px-3 py-0.5">
                <span
                  className="absolute inset-0 -z-0 -rotate-1 -skew-x-6 rounded-sm bg-[#E63214]"
                  aria-hidden="true"
                />
                <span className="relative z-10 text-white">PROOFS.</span>
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm font-medium text-slate-600 sm:text-base dark:text-slate-400">
              {isAdmin
                ? 'Look up a member roll number to inspect verified installments (₹4,000 + ₹3,000 + ₹3,000) and manage payment proofs.'
                : 'Track your verified installments (₹4,000 + ₹3,000 + ₹3,000) and upload UPI payment screenshots.'}
            </p>
          </div>

          {!isAdmin && (authLoading || autoLoading) ? (
            <div
              key="dues-loading"
              className="animate-fade-up mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border-2 border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-[#14171D]"
            >
              <Loader2 className="h-8 w-8 animate-spin text-[#E63214]" />
              <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                Loading your dues &amp; payment history...
              </p>
            </div>
          ) : !isAdmin && autoError ? (
            <div
              key="dues-auto-error"
              className="animate-fade-up mx-auto max-w-md rounded-2xl border-2 border-rose-600 bg-white p-6 text-center shadow-xl sm:p-8 dark:bg-[#14171D]"
            >
              <AlertCircle className="mx-auto h-8 w-8 text-rose-600 dark:text-rose-400" />
              <h2 className="mt-3 font-display text-2xl text-[#111111] dark:text-white">
                UNABLE TO LOAD DUES
              </h2>
              <p className="mt-2 text-xs font-medium text-rose-800 dark:text-rose-300">
                {autoError}
              </p>
              <button
                type="button"
                onClick={() => loadMemberDuesByAccount()}
                className="mt-5 inline-flex items-center justify-center rounded-full bg-[#111111] px-6 py-2.5 text-xs font-bold text-white transition hover:bg-neutral-800 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                Try Again
              </button>
            </div>
          ) : !isAdmin && !memberDues ? (
            <div
              key="dues-unregistered"
              className="animate-fade-up mx-auto max-w-md rounded-2xl border-2 border-[#111111] bg-white p-6 text-center shadow-2xl sm:p-8 dark:border-slate-700 dark:bg-[#14171D]"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF3F1] text-[#E63214] dark:bg-[#E63214]/15">
                <UserCheck className="h-6 w-6" />
              </div>
              <h2 className="font-display text-3xl text-[#111111] dark:text-white">
                COMPLETE ONBOARDING FIRST
              </h2>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                No registered roll number is linked to{' '}
                <code className="rounded border border-slate-200 bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-xs font-bold text-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-100">
                  {user?.email}
                </code>{' '}
                yet. Complete your crew registration to unlock team dues and proof uploads.
              </p>
              <Link
                to="/"
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E63214] px-6 py-3.5 text-sm font-bold uppercase tracking-wider text-white shadow-md transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#C8270D] hover:shadow-lg active:scale-[0.98]"
              >
                Start Onboarding
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : !memberDues ? (
            /* Step A (Admins Only): Member Lookup Card */
            <div
              key="dues-lookup"
              className="animate-fade-up mx-auto max-w-md rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-2xl sm:p-8 dark:border-slate-700 dark:bg-[#14171D]"
            >
              <div className="mb-6 flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#111111] text-white dark:bg-[#1B1F27]">
                  <Search className="h-5 w-5 text-[#E63214]" />
                </div>
                <div>
                  <h2 className="font-display text-2xl text-[#111111] dark:text-white">
                    MEMBER LOOKUP
                  </h2>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Enter your registered Roll Number &amp; Team Passcode
                  </p>
                </div>
              </div>

              {lookupError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-bold text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{lookupError}</span>
                </div>
              )}

              <form onSubmit={handleLookup} className="space-y-4">
                <div>
                  <label
                    htmlFor="dues-roll-number"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#111111] dark:text-slate-200"
                  >
                    Roll Number <span className="text-[#E63214]">*</span>
                  </label>
                  <input
                    id="dues-roll-number"
                    type="text"
                    value={rollNumber}
                    onChange={(e) => {
                      setRollNumber(e.target.value.toUpperCase());
                      if (lookupError) setLookupError('');
                    }}
                    placeholder="Enter your roll number"
                    className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] px-4 py-2.5 font-mono text-sm font-bold uppercase text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:bg-white focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0F1217] dark:focus:ring-[#E63214]/25"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dues-access-code"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#111111] dark:text-slate-200"
                  >
                    Team Access Passcode <span className="text-[#E63214]">*</span>
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="dues-access-code"
                      type={showPasscode ? 'text' : 'password'}
                      value={accessCode}
                      onChange={(e) => {
                        setAccessCode(e.target.value);
                        if (lookupError) setLookupError('');
                      }}
                      placeholder="Enter team passcode"
                      autoComplete="off"
                      className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] py-2.5 pl-10 pr-11 font-mono text-sm font-bold text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:bg-white focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:bg-[#0F1217] dark:focus:ring-[#E63214]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#111111] dark:hover:text-white"
                      aria-label={
                        showPasscode ? 'Hide passcode' : 'Show passcode'
                      }
                    >
                      {showPasscode ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E63214] px-4 py-3 font-display text-xl text-white shadow-md transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#C8270D] hover:shadow-lg active:scale-[0.98] active:bg-[#A81F09] disabled:opacity-60"
                >
                  {lookupLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      CHECKING RECORDS...
                    </>
                  ) : (
                    <>
                      <IndianRupee className="h-4 w-4" />
                      CHECK MY DUES
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : (
            /* Step B: 3-Installment Dashboard */
            <div key="dues-dashboard" className="animate-fade-up space-y-6">
              {toastMsg && (
                <div className="animate-fade-up flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 shadow-xs dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{toastMsg}</span>
                </div>
              )}

              {/* Member Header + Progress Card */}
              <div className="rounded-2xl border border-[#111111] bg-[#111111] p-6 text-white shadow-xl dark:border-slate-800 dark:bg-[#14171D]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#E63214] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                        {memberDues.roll_number}
                      </span>
                      <span className="rounded border border-white/20 px-2.5 py-0.5 text-xs font-bold text-slate-300">
                        {memberDues.subsystem}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-4xl text-white">
                      {memberDues.full_name}
                    </h2>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={handleSwitchMember}
                      className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/25 bg-[#222222] px-4 py-2 text-xs font-bold text-white transition hover:border-[#E63214]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Switch Member
                    </button>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="mt-6 rounded-xl border border-white/10 bg-[#1B1B1B] p-4">
                  <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-display text-2xl text-emerald-400">
                      {formatINR(summary.verifiedTotal)} / ₹10,000 VERIFIED
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-300">
                      Balance Due: {formatINR(summary.balanceDue)} ({progressPct}%)
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-[#111111]">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700 ease-out"
                      style={{ width: `${displayPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* 3 Installment Cards */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {summary.installments.map((item, idx) => (
                  <InstallmentCard
                    key={item.number}
                    item={item}
                    index={idx}
                    memberId={memberDues.member_id}
                    rollNumber={
                      verifiedCredentials?.roll || memberDues.roll_number
                    }
                    accessCode={verifiedCredentials?.code || ''}
                    onSubmitted={handleInstallmentSubmitted}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-slate-800 bg-[#111111] px-4 py-8 text-xs text-slate-300 sm:px-6 dark:border-slate-800/90 dark:bg-[#090B0E]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-2xl">
              <span className="text-white">G</span>
              <span className="text-[#E63214]">EPARD</span>{' '}
              <span className="text-white">R</span>
              <span className="text-[#E63214]">ACING</span>
            </span>
            <span className="inline-block h-2 w-2 rounded-full bg-[#E63214]" />
          </div>
          <p className="font-medium text-slate-400">
            Collegiate Go-Kart Team · Roster &amp; Paddock Safety Portal
          </p>
        </div>
      </footer>
    </div>
  );
}
