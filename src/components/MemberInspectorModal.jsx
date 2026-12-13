import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Save,
  Edit3,
  FileText,
  MapPin,
  Users,
  HeartPulse,
  Loader2,
  AlertCircle,
  Trash2,
  IndianRupee,
  ZoomIn,
  Clock,
  Banknote,
  Mail,
  Copy,
  Check,
} from 'lucide-react';
import {
  supabase,
  TEAM_MEMBERS_TABLE,
  DUE_PAYMENTS_TABLE,
  PHOTO_BUCKET,
  PAYMENT_PROOFS_BUCKET,
} from '../lib/supabaseClient';
import {
  YEARS_OF_STUDY,
  BLOOD_GROUPS,
  SUBSYSTEMS,
  LEGACY_SUBSYSTEMS,
  FIRST_YEAR_ASSIGNMENT,
  TEAM_ROLES,
  TSHIRT_SIZES,
  RESIDENCE_TYPES,
  DRIVER_ROLES,
  TOTAL_TEAM_FEE,
  formatINR,
  computeMemberDuesSummary,
} from '../constants/teamOptions';

function CopyPillButton({ isCopied, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 font-sans text-[10px] font-bold uppercase tracking-wider text-slate-700 transition hover:border-[#111111] hover:bg-[#111111] hover:text-white dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-200 dark:hover:border-[#E63214] dark:hover:bg-[#E63214]"
    >
      {isCopied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          Copy
        </>
      )}
    </button>
  );
}

function DueInstallmentAdminCard({
  member,
  item,
  signedProofUrl,
  onDuePaymentUpdated,
  onEnlargeImage,
  onError,
}) {
  const record = item.record;
  const [noteInput, setNoteInput] = useState(record?.admin_notes || '');
  const [resolvedUrl, setResolvedUrl] = useState(signedProofUrl || '');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMode, setManualMode] = useState('Cash');
  const [manualRef, setManualRef] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setNoteInput(record?.admin_notes || '');
    setManualOpen(false);
  }, [record?.id, record?.admin_notes, item.status]);

  useEffect(() => {
    let active = true;
    if (signedProofUrl) {
      setResolvedUrl(signedProofUrl);
      return;
    }
    if (!record?.screenshot_path) {
      setResolvedUrl('');
      return;
    }
    supabase.storage
      .from(PAYMENT_PROOFS_BUCKET)
      .createSignedUrl(record.screenshot_path, 3600)
      .then(({ data }) => {
        if (active && data?.signedUrl) {
          setResolvedUrl(data.signedUrl);
        }
      });
    return () => {
      active = false;
    };
  }, [signedProofUrl, record?.screenshot_path]);

  const handleStatusChange = async (nextStatus) => {
    if (!record?.id) return;
    setBusy(true);
    onError('');
    try {
      const { data, error: updErr } = await supabase
        .from(DUE_PAYMENTS_TABLE)
        .update({
          status: nextStatus,
          admin_notes: noteInput.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', record.id)
        .select()
        .single();

      if (updErr) throw updErr;
      onDuePaymentUpdated(
        data,
        `${member.full_name} — Due ${item.number} marked ${nextStatus.toUpperCase()}.`
      );
    } catch (err) {
      onError(err?.message || `Failed to update Due ${item.number}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleManualVerify = async (e) => {
    e.preventDefault();
    setBusy(true);
    onError('');
    try {
      const refValue =
        manualRef.trim() ||
        (manualMode === 'Cash' ? 'CASH-ENTRY' : 'DIRECT-UPI');
      const payload = {
        payment_mode: manualMode,
        transaction_id: refValue,
        screenshot_path: null,
        status: 'verified',
        admin_notes: noteInput.trim() || `Marked verified (${manualMode})`,
        updated_at: new Date().toISOString(),
      };

      let result;
      if (record?.id) {
        result = await supabase
          .from(DUE_PAYMENTS_TABLE)
          .update(payload)
          .eq('id', record.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from(DUE_PAYMENTS_TABLE)
          .insert([
            {
              member_id: member.id,
              installment_number: item.number,
              amount: item.amount,
              ...payload,
            },
          ])
          .select()
          .single();
      }

      if (result.error) throw result.error;
      setManualOpen(false);
      setManualRef('');
      onDuePaymentUpdated(
        result.data,
        `${member.full_name} — Due ${item.number} manually verified (${manualMode}).`
      );
    } catch (err) {
      onError(err?.message || `Manual entry failed for Due ${item.number}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-[#FAFAFA] p-5 sm:p-6 dark:border-slate-800 dark:bg-[#1B1F27]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Due {item.number}
          </span>
          <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
            {item.label} · {formatINR(item.amount)}
          </p>
        </div>

        {item.status === 'verified' && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs sm:text-sm font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            Verified ✓
          </span>
        )}
        {item.status === 'pending' && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1 text-xs sm:text-sm font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
            <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            Pending Proof
          </span>
        )}
        {item.status === 'rejected' && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-xs sm:text-sm font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
            <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            Rejected
          </span>
        )}
        {item.status === 'unpaid' && (
          <span className="inline-flex items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-3.5 py-1 text-xs sm:text-sm font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-300">
            Unpaid
          </span>
        )}
      </div>

      {/* Existing submission details + screenshot */}
      {record && (
        <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {resolvedUrl && (
              <button
                type="button"
                onClick={() =>
                  onEnlargeImage({
                    url: resolvedUrl,
                    title: `${member.full_name} — Due ${item.number} (${formatINR(item.amount)})`,
                  })
                }
                className="group relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border-2 border-[#111111] bg-white shadow-sm"
                title="Click to enlarge screenshot"
              >
                <img
                  src={resolvedUrl}
                  alt={`Due ${item.number} proof`}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-[#111111]/55 opacity-0 transition group-hover:opacity-100">
                  <ZoomIn className="h-6 w-6 text-[#E63214]" />
                </span>
              </button>
            )}

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mode
                  </span>
                  <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {record.payment_mode || 'UPI'}
                  </p>
                </div>
                <div>
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    UTR / Ref
                  </span>
                  <p className="mt-1 break-all font-mono text-base font-semibold text-slate-900 dark:text-slate-100">
                    {record.transaction_id || '—'}
                  </p>
                </div>
              </div>

              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Admin note (e.g., UTR mismatch / verified)"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-[#111111] placeholder-slate-400 outline-none focus:border-[#E63214] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500"
              />

              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                {item.status !== 'verified' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange('verified')}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Approve
                  </button>
                )}
                {item.status !== 'rejected' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleStatusChange('rejected')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5 text-xs sm:text-sm font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/60"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Cash / Direct Override for Unpaid or Rejected */}
      {(item.status === 'unpaid' || item.status === 'rejected') && (
        <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
          {!manualOpen ? (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#111111] transition hover:border-[#E63214] hover:bg-[#FEF3F1] hover:text-[#E63214] dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100 dark:hover:border-[#E63214] dark:hover:bg-[#E63214]/15 dark:hover:text-[#FF6B52]"
            >
              <Banknote className="h-4 w-4" />
              Mark Paid Manually (Cash / Direct)
            </button>
          ) : (
            <form
              onSubmit={handleManualVerify}
              className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-[#14171D]"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Payment Mode
                  </label>
                  <select
                    value={manualMode}
                    onChange={(e) => setManualMode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-base font-semibold text-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Direct UPI">Direct UPI</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Reference / Receipt (Optional)
                  </label>
                  <input
                    type="text"
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value)}
                    placeholder="e.g., Receipt #14"
                    className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 font-mono text-base text-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Optional admin remark"
                className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] px-3.5 py-2.5 text-base text-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="rounded-full border border-slate-300 px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#111111] dark:border-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm &amp; Mark Verified
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export default function MemberInspectorModal({
  member,
  photoUrl,
  paymentProofUrls = {},
  onClose,
  onMemberUpdated,
  onMemberDeleted,
  onDuePaymentUpdated,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [adminNotes, setAdminNotes] = useState('');
  const [savingAction, setSavingAction] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [enlargedProof, setEnlargedProof] = useState(null);
  const [statusFeedback, setStatusFeedback] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [error, setError] = useState('');
  const copyTimeoutRef = useRef(null);
  const lastMemberIdRef = useRef(null);
  const isEditingRef = useRef(false);

  useEffect(() => {
    isEditingRef.current = isEditing;
  }, [isEditing]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const buildDraftState = (m) => ({
    full_name: m?.full_name || '',
    roll_number: m?.roll_number || '',
    year_of_study: m?.year_of_study || '',
    department: m?.department || '',
    residence_type: m?.residence_type || '',
    blood_group: m?.blood_group || '',
    phone_number: m?.phone_number || '',
    emergency_contact: m?.emergency_contact || '',
    father_name: m?.father_name || '',
    mother_name: m?.mother_name || '',
    permanent_address: m?.permanent_address || '',
    subsystem: m?.subsystem || '',
    team_role: m?.team_role || '',
    tshirt_size: m?.tshirt_size || '',
    driving_license_no: m?.driving_license_no || '',
    fmsci_license_no: m?.fmsci_license_no || '',
    medical_notes: m?.medical_notes || '',
  });

  useEffect(() => {
    const nextId = member?.id || null;
    if (nextId !== lastMemberIdRef.current) {
      lastMemberIdRef.current = nextId;
      setStatusFeedback(null);
      setCopiedField(null);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = null;
      }
      if (member) {
        setDraft(buildDraftState(member));
        setAdminNotes(member.admin_notes || '');
        setIsEditing(false);
        setConfirmDelete(false);
        setEnlargedProof(null);
        setError('');
      }
      return;
    }

    // Silent background update for the same member: keep modal open & preserve active edits
    if (member && !isEditingRef.current) {
      setDraft(buildDraftState(member));
      setAdminNotes(member.admin_notes || '');
    }
  }, [member]);

  useEffect(() => {
    if (!member) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (enlargedProof) {
          setEnlargedProof(null);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [member, enlargedProof, onClose]);

  if (!member) return null;

  const handleCopyField = async (field, value) => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedField(field);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const updateDraft = (field, value) => {
    setDraft((prev) => ({
      ...prev,
      [field]: field === 'roll_number' ? value.toUpperCase() : value,
    }));
    if (error) setError('');
  };

  const validateEdits = () => {
    if (!draft.full_name?.trim()) return 'Full name cannot be empty.';
    if (!draft.roll_number?.trim()) return 'Roll number cannot be empty.';
    if (!draft.department?.trim()) return 'Department cannot be empty.';
    if (!/^\d{10}$/.test(draft.phone_number || '')) {
      return 'Phone number must be exactly 10 digits.';
    }
    if (!/^\d{10}$/.test(draft.emergency_contact || '')) {
      return 'Emergency contact must be exactly 10 digits.';
    }
    if (draft.emergency_contact === draft.phone_number) {
      return 'Emergency contact must differ from phone number.';
    }
    if (
      DRIVER_ROLES.includes(draft.team_role) &&
      !draft.driving_license_no?.trim()
    ) {
      return 'Driving License Number is required for Drivers.';
    }
    return null;
  };

  const buildMemberUpdatePayload = (nextStatus = null) => {
    const baseDraft = buildDraftState(member);
    const hasDraftChanges = Object.keys(baseDraft).some(
      (key) => (draft[key] ?? '') !== baseDraft[key]
    );
    const hasNoteChanges =
      adminNotes.trim() !== (member.admin_notes || '').trim();
    const shouldIncludeProfileFields = isEditing || hasDraftChanges;

    if (shouldIncludeProfileFields) {
      const validationError = validateEdits();
      if (validationError) {
        return { error: validationError, payload: null, hasAnyEdits: false };
      }
    }

    const payload = {
      admin_notes: adminNotes.trim() || null,
    };

    if (nextStatus) {
      payload.verification_status = nextStatus;
    }

    if (shouldIncludeProfileFields) {
      Object.assign(payload, {
        full_name: draft.full_name.trim(),
        roll_number: draft.roll_number.trim().toUpperCase(),
        year_of_study: draft.year_of_study,
        department: draft.department.trim(),
        residence_type: draft.residence_type || null,
        blood_group: draft.blood_group,
        phone_number: draft.phone_number.trim(),
        emergency_contact: draft.emergency_contact.trim(),
        father_name: draft.father_name.trim(),
        mother_name: draft.mother_name.trim(),
        permanent_address: draft.permanent_address.trim(),
        subsystem: draft.subsystem,
        team_role: draft.team_role,
        tshirt_size: draft.tshirt_size || null,
        driving_license_no: draft.driving_license_no.trim() || null,
        fmsci_license_no: draft.fmsci_license_no.trim() || null,
        medical_notes: draft.medical_notes.trim() || null,
      });
    }

    return {
      error: null,
      payload,
      hasAnyEdits: shouldIncludeProfileFields || hasNoteChanges,
    };
  };

  const handleUpdate = async (nextStatus = null) => {
    setError('');
    setStatusFeedback(null);

    const {
      error: validationError,
      payload: updatePayload,
      hasAnyEdits,
    } = buildMemberUpdatePayload(nextStatus);

    if (validationError || !updatePayload) {
      setError(validationError || 'Please fix invalid fields before saving.');
      return;
    }

    setSavingAction(nextStatus || 'save');

    try {
      const { data, error: updateError } = await supabase
        .from(TEAM_MEMBERS_TABLE)
        .update(updatePayload)
        .eq('id', member.id)
        .select()
        .single();

      if (updateError) {
        if (String(updateError.code) === '23505') {
          setError('This Roll Number is already registered to another member.');
          return;
        }
        throw updateError;
      }

      onMemberUpdated(data);
      setIsEditing(false);

      if (nextStatus === 'verified') {
        setStatusFeedback({
          type: 'verified',
          message: hasAnyEdits
            ? '✓ Edits saved & member approved (Verified).'
            : '✓ Member approved (Verified).',
        });
      } else if (nextStatus === 'rejected') {
        setStatusFeedback({
          type: 'rejected',
          message: hasAnyEdits
            ? '✕ Edits saved & member flagged (Rejected).'
            : '✕ Member flagged / rejected.',
        });
      } else {
        setStatusFeedback({
          type: 'saved',
          message: '✓ Notes and member details saved.',
        });
      }
    } catch (err) {
      setError(err?.message || 'Failed to update member record.');
    } finally {
      setSavingAction(null);
    }
  };

  const handleDeleteMember = async () => {
    setError('');
    setSavingAction('delete');

    try {
      // Remove any child due_payments rows first in case FK does not cascade
      await supabase
        .from(DUE_PAYMENTS_TABLE)
        .delete()
        .eq('member_id', member.id);

      const { error: deleteRowError } = await supabase
        .from(TEAM_MEMBERS_TABLE)
        .delete()
        .eq('id', member.id);

      if (deleteRowError) {
        throw deleteRowError;
      }

      const warnings = [];
      if (member.photo_path) {
        const { error: removeFileError } = await supabase.storage
          .from(PHOTO_BUCKET)
          .remove([member.photo_path]);
        if (removeFileError) {
          warnings.push(`Photo file cleanup failed: ${removeFileError.message}`);
        }
      }

      const proofPaths = (member.duePayments || [])
        .map((d) => d.screenshot_path)
        .filter(Boolean);
      if (proofPaths.length > 0) {
        const { error: removeProofErr } = await supabase.storage
          .from(PAYMENT_PROOFS_BUCKET)
          .remove(proofPaths);
        if (removeProofErr) {
          warnings.push(`Proof cleanup failed: ${removeProofErr.message}`);
        }
      }

      if (onMemberDeleted) {
        onMemberDeleted(member, warnings.join(' '));
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to delete member record.');
      setConfirmDelete(false);
    } finally {
      setSavingAction(null);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:ring-[#E63214]/25';

  const statusMeta = {
    verified: {
      label: 'Verified',
      classes:
        'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300',
      iconCls: 'text-emerald-600 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
    pending: {
      label: 'Pending Review',
      classes:
        'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300',
      iconCls: 'text-amber-600 dark:text-amber-400',
      Icon: Clock,
    },
    rejected: {
      label: 'Rejected',
      classes:
        'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300',
      iconCls: 'text-rose-600 dark:text-rose-400',
      Icon: XCircle,
    },
  }[member.verification_status] || {
    label: 'Pending Review',
    classes:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300',
    iconCls: 'text-amber-600 dark:text-amber-400',
    Icon: Clock,
  };
  const StatusIcon = statusMeta.Icon;
  const currentStatus = member.verification_status || 'pending';
  const isUpdatingStatus =
    savingAction === 'verified' || savingAction === 'rejected';
  const isAlreadyVerified = currentStatus === 'verified';
  const isAlreadyRejected = currentStatus === 'rejected';

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Member inspection for ${member.full_name}`}
        className="animate-modal-pop relative flex max-h-[92vh] w-[94vw] max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#14171D]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Pinned Modal Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#111111] px-6 py-4 text-white sm:px-8 dark:bg-[#0D1015]">
          <div className="flex flex-wrap items-center gap-3.5">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              MEMBER INSPECTION
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold ${statusMeta.classes}`}
            >
              <StatusIcon className={`h-4 w-4 shrink-0 ${statusMeta.iconCls}`} />
              {statusMeta.label}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => {
                if (isEditing) {
                  setDraft(buildDraftState(member));
                }
                setIsEditing((v) => !v);
                setError('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition disabled:opacity-50 ${
                isEditing
                  ? 'bg-[#E63214] text-white'
                  : 'border border-white/25 bg-[#1F1F1F] text-white hover:border-[#E63214]'
              }`}
            >
              <Edit3 className="h-4 w-4" />
              {isEditing ? 'Cancel Edit' : 'Edit Fields'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-1.5 text-sm text-slate-300 hover:bg-[#1F1F1F] hover:text-white"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-rose-600 bg-rose-50 p-4 text-sm font-bold text-rose-900 dark:border-rose-500/70 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Top Identity & High-Res Photo */}
          <div className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-[#FAFAFA] p-6 sm:flex-row sm:items-start sm:p-8 dark:border-slate-800 dark:bg-[#1B1F27]">
            <div className="shrink-0 overflow-hidden rounded-xl border-2 border-[#111111] bg-white shadow-md dark:border-slate-600 dark:bg-[#0F1217]">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={member.full_name}
                  className="h-56 w-44 object-cover sm:h-60 sm:w-48"
                />
              ) : (
                <div className="flex h-56 w-44 flex-col items-center justify-center p-3 text-center text-sm text-slate-400 sm:h-60 sm:w-48">
                  <span className="font-bold">Photo Unavailable</span>
                  <span className="mt-1 break-all font-mono text-xs">
                    {member.photo_path}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full flex-1 space-y-4">
              {isEditing ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={draft.full_name}
                      onChange={(e) => updateDraft('full_name', e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Roll Number
                    </label>
                    <input
                      type="text"
                      value={draft.roll_number}
                      onChange={(e) =>
                        updateDraft('roll_number', e.target.value)
                      }
                      className={`${inputCls} font-mono uppercase`}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Blood Group
                    </label>
                    <select
                      value={draft.blood_group}
                      onChange={(e) =>
                        updateDraft('blood_group', e.target.value)
                      }
                      className={inputCls}
                    >
                      {BLOOD_GROUPS.map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Year of Study
                    </label>
                    <select
                      value={draft.year_of_study}
                      onChange={(e) =>
                        updateDraft('year_of_study', e.target.value)
                      }
                      className={inputCls}
                    >
                      {YEARS_OF_STUDY.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Department
                    </label>
                    <input
                      type="text"
                      value={draft.department}
                      onChange={(e) =>
                        updateDraft('department', e.target.value)
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                        {member.full_name}
                      </h3>
                      {member.full_name && (
                        <CopyPillButton
                          isCopied={copiedField === 'name'}
                          onClick={() =>
                            handleCopyField('name', member.full_name)
                          }
                          label="full name"
                        />
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                      <p className="font-mono text-lg font-semibold text-slate-600 dark:text-slate-400">
                        {member.roll_number}
                      </p>
                      <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-200">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-[#E63214]" />
                        <span
                          title={member.email || ''}
                          className="truncate font-mono font-semibold"
                        >
                          {member.email || '—'}
                        </span>
                        {member.email && (
                          <CopyPillButton
                            isCopied={copiedField === 'email'}
                            onClick={() =>
                              handleCopyField('email', member.email)
                            }
                            label="Gmail address"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Academic
                      </span>
                      <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {member.year_of_study}
                      </p>
                      <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-400">
                        {member.department}
                      </p>
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Assignment
                      </span>
                      <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {member.subsystem}
                      </p>
                      <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-300">
                        {member.team_role}
                      </p>
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Personal Phone
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="font-mono text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {member.phone_number}
                        </p>
                        {member.phone_number && (
                          <CopyPillButton
                            isCopied={copiedField === 'phone'}
                            onClick={() =>
                              handleCopyField('phone', member.phone_number)
                            }
                            label="personal phone"
                          />
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Blood Group
                      </span>
                      <div className="mt-1">
                        <span className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-3 py-0.5 font-mono text-base font-bold text-slate-900 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100">
                          {member.blood_group}
                        </span>
                      </div>
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Jersey Size
                      </span>
                      <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {member.tshirt_size || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Residence Type
                      </span>
                      <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {member.residence_type || 'Not specified'}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {isEditing && (
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-[#FAFAFA] p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-4 dark:border-slate-800 dark:bg-[#1B1F27]">
              <div>
                <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Subsystem
                </label>
                <select
                  value={draft.subsystem}
                  onChange={(e) => updateDraft('subsystem', e.target.value)}
                  className={inputCls}
                >
                  <option value={FIRST_YEAR_ASSIGNMENT}>
                    {FIRST_YEAR_ASSIGNMENT}
                  </option>
                  {SUBSYSTEMS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                  {LEGACY_SUBSYSTEMS.includes(draft.subsystem) && (
                    <option value={draft.subsystem}>
                      {draft.subsystem} (Legacy)
                    </option>
                  )}
                  {draft.subsystem &&
                    draft.subsystem !== FIRST_YEAR_ASSIGNMENT &&
                    !SUBSYSTEMS.includes(draft.subsystem) &&
                    !LEGACY_SUBSYSTEMS.includes(draft.subsystem) && (
                      <option value={draft.subsystem}>{draft.subsystem}</option>
                    )}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Team Role
                </label>
                <select
                  value={draft.team_role}
                  onChange={(e) => updateDraft('team_role', e.target.value)}
                  className={inputCls}
                >
                  <option value={FIRST_YEAR_ASSIGNMENT}>
                    {FIRST_YEAR_ASSIGNMENT}
                  </option>
                  {TEAM_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  {draft.team_role &&
                    draft.team_role !== FIRST_YEAR_ASSIGNMENT &&
                    !TEAM_ROLES.includes(draft.team_role) && (
                      <option value={draft.team_role}>{draft.team_role}</option>
                    )}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  T-Shirt Size
                </label>
                <select
                  value={draft.tshirt_size}
                  onChange={(e) => updateDraft('tshirt_size', e.target.value)}
                  className={inputCls}
                >
                  <option value="">None</option>
                  {TSHIRT_SIZES.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Residence Type
                </label>
                <select
                  value={draft.residence_type}
                  onChange={(e) => updateDraft('residence_type', e.target.value)}
                  className={inputCls}
                >
                  <option value="">Not specified</option>
                  {RESIDENCE_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Family & Emergency Info */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#14171D]">
            <h4 className="mb-4 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              <Users className="h-5 w-5" />
              FAMILY &amp; EMERGENCY CONTACT
            </h4>

            {isEditing ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Father&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={draft.father_name}
                    onChange={(e) => updateDraft('father_name', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mother&apos;s Name
                  </label>
                  <input
                    type="text"
                    value={draft.mother_name}
                    onChange={(e) => updateDraft('mother_name', e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={draft.phone_number}
                    onChange={(e) =>
                      updateDraft(
                        'phone_number',
                        e.target.value.replace(/\D/g, '')
                      )
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Emergency Contact
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={draft.emergency_contact}
                    onChange={(e) =>
                      updateDraft(
                        'emergency_contact',
                        e.target.value.replace(/\D/g, '')
                      )
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Permanent Address
                  </label>
                  <textarea
                    rows={2}
                    value={draft.permanent_address}
                    onChange={(e) =>
                      updateDraft('permanent_address', e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Father&apos;s Name
                    </span>
                    <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {member.father_name}
                    </p>
                  </div>
                  <div>
                    <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Mother&apos;s Name
                    </span>
                    <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {member.mother_name}
                    </p>
                  </div>
                  <div>
                    <span className="block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Emergency Phone
                    </span>
                    <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {member.emergency_contact}
                    </p>
                  </div>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <MapPin className="h-4 w-4" />
                    Permanent Address
                  </span>
                  <p className="mt-1 text-base sm:text-lg font-semibold leading-relaxed text-slate-900 dark:text-slate-100">
                    {member.permanent_address}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Licenses & Medical */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#14171D]">
            <h4 className="mb-4 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
              <HeartPulse className="h-5 w-5 text-rose-600" />
              LICENSES &amp; MEDICAL DETAILS
            </h4>

            {isEditing ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Driving License No.
                  </label>
                  <input
                    type="text"
                    value={draft.driving_license_no}
                    onChange={(e) =>
                      updateDraft('driving_license_no', e.target.value)
                    }
                    className={`${inputCls} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    FMSCI License No.
                  </label>
                  <input
                    type="text"
                    value={draft.fmsci_license_no}
                    onChange={(e) =>
                      updateDraft('fmsci_license_no', e.target.value)
                    }
                    className={`${inputCls} font-mono uppercase`}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Medical Notes / Allergies
                  </label>
                  <input
                    type="text"
                    value={draft.medical_notes}
                    onChange={(e) =>
                      updateDraft('medical_notes', e.target.value)
                    }
                    className={inputCls}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Driving License No.
                  </span>
                  <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {member.driving_license_no || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    FMSCI License No.
                  </span>
                  <p className="mt-1 font-mono text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {member.fmsci_license_no || '—'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Medical Notes / Allergies
                  </span>
                  <p className="mt-1 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {member.medical_notes || 'No medical conditions reported'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Dues & Payment Proofs (₹10,000) */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#14171D]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <h4 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
                <IndianRupee className="h-5 w-5" />
                DUES &amp; PAYMENT PROOFS (₹10,000)
              </h4>
              {(() => {
                const ds =
                  member.duesSummary ||
                  computeMemberDuesSummary(member.duePayments || []);
                const pillCls =
                  ds.verifiedTotal >= TOTAL_TEAM_FEE
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : ds.verifiedTotal > 0 || ds.pendingCount > 0
                      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-300';
                return (
                  <span
                    className={`rounded-full border px-3.5 py-1 font-mono text-sm font-bold ${pillCls}`}
                  >
                    {formatINR(ds.verifiedTotal)} / {formatINR(TOTAL_TEAM_FEE)} Verified
                  </span>
                );
              })()}
            </div>

            <div className="space-y-4">
              {(
                member.duesSummary ||
                computeMemberDuesSummary(member.duePayments || [])
              ).installments.map((item) => (
                <DueInstallmentAdminCard
                  key={item.number}
                  member={member}
                  item={item}
                  signedProofUrl={
                    item.record?.screenshot_path
                      ? paymentProofUrls[item.record.screenshot_path]
                      : ''
                  }
                  onDuePaymentUpdated={onDuePaymentUpdated}
                  onEnlargeImage={setEnlargedProof}
                  onError={setError}
                />
              ))}
            </div>
          </div>

          {/* Admin Notes */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFAFA] p-6 sm:p-8 dark:border-slate-800 dark:bg-[#1B1F27]">
            <label
              htmlFor="admin-notes"
              className="mb-3 flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white"
            >
              <FileText className="h-5 w-5" />
              ADMIN VERIFICATION NOTES
            </label>
            <textarea
              id="admin-notes"
              rows={2}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Optional remarks (e.g., 'Photo background approved', 'Re-upload clearer DL')"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 placeholder-slate-400 outline-none focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:ring-[#E63214]/25"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>
              Storage Path:{' '}
              <code className="font-mono text-slate-800 dark:text-slate-200">
                {member.photo_path}
              </code>
            </span>
            <span>
              Registered:{' '}
              {member.created_at
                ? new Date(member.created_at).toLocaleString('en-IN')
                : '—'}
            </span>
          </div>
        </div>

        {/* Validation / Error Banner */}
        {error && !confirmDelete && (
          <div
            role="alert"
            className="animate-fade-up shrink-0 border-t border-rose-200 bg-rose-50 px-6 py-3 text-rose-900 sm:px-8 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-200"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={() => setError('')}
                className="rounded p-1 text-xs font-semibold opacity-70 transition hover:opacity-100"
                aria-label="Dismiss error message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Status Feedback Banner */}
        {statusFeedback && !confirmDelete && (
          <div
            role="status"
            className={`animate-fade-up shrink-0 border-t px-6 py-3 sm:px-8 ${
              statusFeedback.type === 'rejected'
                ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-200'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                {statusFeedback.type === 'rejected' ? (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>{statusFeedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusFeedback(null)}
                className="rounded p-1 text-xs font-semibold opacity-70 transition hover:opacity-100"
                aria-label="Dismiss status message"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Delete Confirmation Banner */}
        {confirmDelete && (
          <div className="shrink-0 border-t-2 border-rose-600 bg-rose-50 px-6 py-4 dark:bg-rose-950/60">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Permanently delete <span className="underline">{member.full_name}</span> ({member.roll_number}) and their passport photo?
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(savingAction)}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#111111] hover:bg-[#FAFAFA] dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100 dark:hover:bg-[#1B1F27]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(savingAction)}
                  onClick={handleDeleteMember}
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {savingAction === 'delete' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pinned Action Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#111111] px-6 py-4 sm:px-8 dark:border-slate-800 dark:bg-[#0D1015]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => handleUpdate(null)}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#1F1F1F] px-5 py-2.5 text-sm sm:text-base font-semibold text-white transition hover:border-[#E63214] disabled:opacity-50"
            >
              {savingAction === 'save' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Notes / Edits
            </button>

            <button
              type="button"
              disabled={Boolean(savingAction)}
              onClick={() => setConfirmDelete((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-950/60 px-5 py-2.5 text-sm sm:text-base font-semibold text-rose-300 transition hover:bg-rose-600 hover:text-white disabled:opacity-50"
              title="Delete member and photo"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={Boolean(savingAction) || isAlreadyRejected}
              onClick={() => handleUpdate('rejected')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm sm:text-base font-semibold transition-all duration-300 ease-out ${
                isAlreadyRejected
                  ? 'cursor-default bg-rose-700 text-white ring-2 ring-rose-300/60 opacity-90'
                  : 'bg-rose-600 text-white hover:bg-rose-500 active:scale-[0.98] disabled:opacity-50'
              }`}
            >
              {isUpdatingStatus ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : isAlreadyRejected ? (
                <>
                  <XCircle className="h-4 w-4" />
                  ✕ Rejected
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  Flag (Rejected)
                </>
              )}
            </button>

            <button
              type="button"
              disabled={Boolean(savingAction) || isAlreadyVerified}
              onClick={() => handleUpdate('verified')}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm sm:text-base font-semibold shadow-md transition-all duration-300 ease-out ${
                isAlreadyVerified
                  ? 'cursor-default bg-emerald-700 text-white ring-2 ring-emerald-300/60 opacity-90'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-50'
              }`}
            >
              {isUpdatingStatus ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : isAlreadyVerified ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  ✓ Verified
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Approve (Verified)
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Full-Screen Payment Screenshot Lightbox */}
      {enlargedProof && (
        <div
          className="animate-fade-in fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setEnlargedProof(null);
          }}
        >
          <div
            className="animate-modal-pop relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border-2 border-[#E63214] bg-[#111111] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1 text-white">
              <span className="font-display text-xl">{enlargedProof.title}</span>
              <button
                type="button"
                onClick={() => setEnlargedProof(null)}
                className="rounded-lg bg-[#1F1F1F] p-1.5 text-white hover:bg-[#E63214]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={enlargedProof.url}
              alt={enlargedProof.title}
              className="max-h-[78vh] w-auto rounded-lg object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
