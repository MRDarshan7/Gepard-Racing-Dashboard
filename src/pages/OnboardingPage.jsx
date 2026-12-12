import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  KeyRound,
  User,
  Users,
  Wrench,
  Camera,
  CheckCircle2,
  AlertCircle,
  Send,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Info,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import PassportPhotoCropper from '../components/PassportPhotoCropper';
import { VerificationBadge, BloodGroupBadge } from '../components/StatusBadge';
import {
  supabase,
  PHOTO_BUCKET,
  TEAM_MEMBERS_TABLE,
  isSupabaseConfigured,
} from '../lib/supabaseClient';
import {
  YEARS_OF_STUDY,
  BLOOD_GROUPS,
  SUBSYSTEMS,
  TEAM_ROLES,
  TSHIRT_SIZES,
  RESIDENCE_TYPES,
  DRIVER_ROLES,
  DEPARTMENTS,
  FIRST_YEAR_ASSIGNMENT,
  buildPhotoFilename,
} from '../constants/teamOptions';

const INITIAL_FORM = {
  access_code: '',
  full_name: '',
  roll_number: '',
  year_of_study: '',
  department: '',
  custom_department: '',
  blood_group: '',
  phone_number: '',
  residence_type: '',
  father_name: '',
  mother_name: '',
  emergency_contact: '',
  permanent_address: '',
  subsystem: '',
  team_role: '',
  tshirt_size: '',
  driving_license_no: '',
  fmsci_license_no: '',
  medical_notes: '',
};

const DRAFT_KEY_PREFIX = 'gepard_onboarding_draft_';

function readSavedDraft(storageKey) {
  if (!storageKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const merged = { ...INITIAL_FORM };
    let hasValue = false;
    Object.keys(INITIAL_FORM).forEach((key) => {
      if (typeof parsed[key] === 'string' && parsed[key] !== '') {
        merged[key] = parsed[key];
        hasValue = true;
      }
    });
    if (!hasValue) return null;
    if (merged.year_of_study === '1st Year') {
      merged.subsystem = FIRST_YEAR_ASSIGNMENT;
      merged.team_role = FIRST_YEAR_ASSIGNMENT;
    }
    return merged;
  } catch {
    return null;
  }
}

function writeSavedDraft(storageKey, formState) {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(formState));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function clearSavedDraft(storageKey) {
  if (!storageKey || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

function SectionHeader({ icon: Icon, step, title, subtitle }) {
  return (
    <div className="mb-6 flex items-start gap-3.5 border-b border-slate-200 pb-4 dark:border-slate-800">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#111111] text-white dark:bg-[#1B1F27] dark:text-[#FF6B52]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <span className="inline-block rounded border border-[#FBD5CE] bg-[#FEF3F1] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E63214] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-[#FF6B52]">
          Section {step}
        </span>
        <h3 className="mt-1 font-display text-2xl text-[#111111] sm:text-3xl dark:text-white">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

function FieldLabel({ htmlFor, label, required = false, hint }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-bold uppercase tracking-wide text-[#111111] dark:text-slate-200"
      >
        {label}
        {required && <span className="ml-1 text-[#E63214]">*</span>}
      </label>
      {hint && (
        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
          {hint}
        </span>
      )}
    </div>
  );
}

const inputBase =
  'w-full rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:ring-2 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500';
const inputNormal =
  'border-slate-300 focus:border-[#E63214] focus:ring-[#FBD5CE] dark:border-slate-700 dark:focus:border-[#E63214] dark:focus:ring-[#E63214]/25';
const inputError =
  'border-rose-500 focus:border-rose-600 focus:ring-rose-200 dark:border-rose-500 dark:focus:ring-rose-900/40';

export default function OnboardingPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const registerSectionRef = useRef(null);
  const heroRef = useRef(null);
  const draftHydratedRef = useRef(false);

  const normalizedUserEmail = (user?.email || '').trim().toLowerCase();
  const draftStorageKey = normalizedUserEmail
    ? `${DRAFT_KEY_PREFIX}${normalizedUserEmail}`
    : '';

  const hasOnboardTrigger = (loc) => {
    const params = new URLSearchParams(loc.search);
    return loc.hash === '#onboard' || params.get('onboard') === 'true';
  };

  const [showOnboardingForm, setShowOnboardingForm] = useState(() =>
    hasOnboardTrigger(location)
  );

  const [form, setForm] = useState(INITIAL_FORM);
  const [draftRestored, setDraftRestored] = useState(false);
  const [showPasscode, setShowPasscode] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [croppedBlob, setCroppedBlob] = useState(null);
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [checkingExisting, setCheckingExisting] = useState(true);

  useEffect(() => {
    const triggered = hasOnboardTrigger(location);
    if (triggered) {
      setShowOnboardingForm(true);
      setTimeout(() => {
        registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      setShowOnboardingForm(false);
    }
  }, [location.search, location.hash]);

  useEffect(() => {
    let active = true;
    draftHydratedRef.current = false;

    if (!normalizedUserEmail || !isSupabaseConfigured) {
      if (draftStorageKey) {
        const savedDraft = readSavedDraft(draftStorageKey);
        if (savedDraft) {
          setForm(savedDraft);
          setDraftRestored(true);
        }
      }
      draftHydratedRef.current = true;
      setCheckingExisting(false);
      return undefined;
    }

    setCheckingExisting(true);

    const checkExistingRegistration = async () => {
      try {
        let existingRow = null;

        if (user?.id) {
          const { data: byUser } = await supabase
            .from(TEAM_MEMBERS_TABLE)
            .select('*')
            .eq('user_id', user.id)
            .limit(1)
            .maybeSingle();
          if (byUser) existingRow = byUser;
        }

        if (!existingRow) {
          const escapedEmail = normalizedUserEmail.replace(/([%_\\])/g, '\\$1');
          const { data: byEmail } = await supabase
            .from(TEAM_MEMBERS_TABLE)
            .select('*')
            .ilike('email', escapedEmail)
            .limit(1)
            .maybeSingle();
          if (
            byEmail &&
            (byEmail.email || '').trim().toLowerCase() === normalizedUserEmail
          ) {
            existingRow = byEmail;
          }
        }

        if (!active) return;

        if (existingRow) {
          clearSavedDraft(draftStorageKey);
          setDraftRestored(false);

          let resolvedPhotoUrl = '';
          if (existingRow.photo_path) {
            const { data: signed } = await supabase.storage
              .from(PHOTO_BUCKET)
              .createSignedUrl(existingRow.photo_path, 3600);
            resolvedPhotoUrl = signed?.signedUrl || '';
          }
          if (!active) return;
          setSubmittedRecord({
            ...existingRow,
            localPhotoUrl: resolvedPhotoUrl,
          });
        } else {
          setSubmittedRecord(null);
          const savedDraft = readSavedDraft(draftStorageKey);
          if (savedDraft) {
            setForm(savedDraft);
            setDraftRestored(true);
          } else {
            setDraftRestored(false);
          }
        }
      } catch {
        const savedDraft = readSavedDraft(draftStorageKey);
        if (active && savedDraft) {
          setForm(savedDraft);
          setDraftRestored(true);
        }
      } finally {
        if (active) {
          draftHydratedRef.current = true;
          setCheckingExisting(false);
        }
      }
    };

    checkExistingRegistration();

    return () => {
      active = false;
    };
  }, [user?.id, normalizedUserEmail, draftStorageKey]);

  useEffect(() => {
    if (
      !draftStorageKey ||
      checkingExisting ||
      submittedRecord ||
      !draftHydratedRef.current
    ) {
      return;
    }

    const hasContent = Object.values(form).some(
      (v) => typeof v === 'string' && v.trim() !== ''
    );

    if (hasContent) {
      writeSavedDraft(draftStorageKey, form);
    } else {
      clearSavedDraft(draftStorageKey);
    }
  }, [form, draftStorageKey, checkingExisting, submittedRecord]);

  useEffect(() => {
    return () => {
      if (
        croppedPreviewUrl &&
        croppedPreviewUrl.startsWith('blob:') &&
        !submittedRecord
      ) {
        URL.revokeObjectURL(croppedPreviewUrl);
      }
    };
  }, [croppedPreviewUrl, submittedRecord]);

  const isFirstYear = form.year_of_study === '1st Year';
  const isDriverRole = DRIVER_ROLES.includes(form.team_role);

  const handleStartOnboarding = () => {
    setShowOnboardingForm(true);
    if (!hasOnboardTrigger(location)) {
      navigate('/?onboard=true');
    } else {
      registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleBackToHero = () => {
    setShowOnboardingForm(false);
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateField = (name, value) => {
    const normalizedVal = name === 'roll_number' ? value.toUpperCase() : value;

    setForm((prev) => {
      if (name === 'year_of_study') {
        if (normalizedVal === '1st Year') {
          return {
            ...prev,
            year_of_study: normalizedVal,
            subsystem: FIRST_YEAR_ASSIGNMENT,
            team_role: FIRST_YEAR_ASSIGNMENT,
          };
        }
        return {
          ...prev,
          year_of_study: normalizedVal,
          subsystem:
            prev.subsystem === FIRST_YEAR_ASSIGNMENT ? '' : prev.subsystem,
          team_role:
            prev.team_role === FIRST_YEAR_ASSIGNMENT ? '' : prev.team_role,
        };
      }
      return {
        ...prev,
        [name]: normalizedVal,
      };
    });

    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      if (name === 'year_of_study') {
        delete next.subsystem;
        delete next.team_role;
        if (normalizedVal === '1st Year') {
          delete next.driving_license_no;
        }
      }
      return next;
    });
    if (submitError) setSubmitError('');
  };

  const handlePhoneInput = (name, value) => {
    const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
    updateField(name, digitsOnly);
  };

  const handleCropComplete = (blob, previewUrl) => {
    if (croppedPreviewUrl) URL.revokeObjectURL(croppedPreviewUrl);
    setCroppedBlob(blob);
    setCroppedPreviewUrl(previewUrl);
    if (errors.photo) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.photo;
        return next;
      });
    }
  };

  const handleClearCrop = () => {
    if (croppedPreviewUrl) URL.revokeObjectURL(croppedPreviewUrl);
    setCroppedBlob(null);
    setCroppedPreviewUrl('');
  };

  const handleDiscardDraft = () => {
    clearSavedDraft(draftStorageKey);
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitError('');
    setDraftRestored(false);
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.access_code.trim()) {
      nextErrors.access_code = 'Team access passcode is required.';
    }
    if (!form.full_name.trim()) {
      nextErrors.full_name = 'Full name is required.';
    }
    if (!form.roll_number.trim()) {
      nextErrors.roll_number = 'College roll number is required.';
    }
    if (!form.year_of_study) {
      nextErrors.year_of_study = 'Select your current year of study.';
    }
    const resolvedDepartment =
      form.department === 'Other'
        ? form.custom_department.trim()
        : form.department.trim();
    if (!resolvedDepartment) {
      nextErrors.department = 'Department is required.';
    }
    if (!form.blood_group) {
      nextErrors.blood_group = 'Blood group is required for trackside safety.';
    }
    if (!/^\d{10}$/.test(form.phone_number)) {
      nextErrors.phone_number = 'Enter a valid 10-digit phone number.';
    }
    if (!form.residence_type) {
      nextErrors.residence_type = 'Select your residence type.';
    }

    if (!form.father_name.trim()) {
      nextErrors.father_name = "Father's name is required.";
    }
    if (!form.mother_name.trim()) {
      nextErrors.mother_name = "Mother's name is required.";
    }
    if (!/^\d{10}$/.test(form.emergency_contact)) {
      nextErrors.emergency_contact =
        'Enter a valid 10-digit emergency contact number.';
    } else if (form.emergency_contact === form.phone_number) {
      nextErrors.emergency_contact =
        'Emergency contact must be different from your own phone number.';
    }
    if (!form.permanent_address.trim() || form.permanent_address.trim().length < 10) {
      nextErrors.permanent_address =
        'Please enter your complete permanent residential address.';
    }

    if (!form.subsystem) {
      nextErrors.subsystem = 'Select your primary subsystem.';
    }
    if (!form.team_role) {
      nextErrors.team_role = 'Select your team role.';
    }
    if (isDriverRole && !form.driving_license_no.trim()) {
      nextErrors.driving_license_no =
        'Driving License Number is mandatory for Drivers.';
    }

    if (!croppedBlob) {
      nextErrors.photo =
        'Please upload and confirm your cropped 3.5:4.5 passport photo.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!isSupabaseConfigured) {
      setSubmitError(
        'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.'
      );
      return;
    }

    if (!validate()) {
      setSubmitError('Please fix the highlighted fields before submitting.');
      registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      const normalizedRoll = form.roll_number.trim().toUpperCase();
      const trimmedName = form.full_name.trim();
      const resolvedDepartment =
        form.department === 'Other'
          ? form.custom_department.trim()
          : form.department.trim();

      const photoFilename = buildPhotoFilename(normalizedRoll, trimmedName);

      // 1. Upload compressed passport photo to private bucket
      const { error: uploadError } = await supabase.storage
        .from(PHOTO_BUCKET)
        .upload(photoFilename, croppedBlob, {
          contentType: 'image/jpeg',
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        const msg = (uploadError.message || '').toLowerCase();
        const statusCode = String(uploadError.statusCode || '');
        if (
          statusCode === '404' ||
          msg.includes('bucket not found') ||
          (msg.includes('bucket') && msg.includes('not found'))
        ) {
          throw new Error(
            'Storage bucket "member-photos" was not found. Please contact the team admin.'
          );
        }
        if (
          statusCode === '403' ||
          msg.includes('row-level security') ||
          msg.includes('42501')
        ) {
          throw new Error(
            'Photo upload blocked by storage policy. Please verify bucket permissions.'
          );
        }
        throw new Error(`Photo upload failed: ${uploadError.message}`);
      }

      // 2. Insert member row into public.team_members
      const normalizedEmail = (user?.email || '').trim().toLowerCase();
      const payload = {
        full_name: trimmedName,
        roll_number: normalizedRoll,
        email: normalizedEmail,
        user_id: user?.id || null,
        year_of_study: form.year_of_study,
        department: resolvedDepartment,
        blood_group: form.blood_group,
        phone_number: form.phone_number,
        residence_type: form.residence_type,
        emergency_contact: form.emergency_contact,
        father_name: form.father_name.trim(),
        mother_name: form.mother_name.trim(),
        permanent_address: form.permanent_address.trim(),
        subsystem: isFirstYear ? FIRST_YEAR_ASSIGNMENT : form.subsystem,
        team_role: isFirstYear ? FIRST_YEAR_ASSIGNMENT : form.team_role,
        tshirt_size: form.tshirt_size || null,
        driving_license_no: form.driving_license_no.trim() || null,
        fmsci_license_no: form.fmsci_license_no.trim() || null,
        medical_notes: form.medical_notes.trim() || null,
        photo_path: photoFilename,
        verification_status: 'pending',
        access_code: form.access_code.trim(),
      };

      const { error: insertError } = await supabase
        .from(TEAM_MEMBERS_TABLE)
        .insert([payload]);

      if (insertError) {
        const errCode = String(insertError.code || '');
        const errMsg = (insertError.message || '').toLowerCase();

        if (errCode === '23505' || errMsg.includes('duplicate key')) {
          if (errMsg.includes('email') || errMsg.includes('user_id')) {
            setSubmitError(
              'This Google account already has a submitted registration.'
            );
            registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
            return;
          }
          setErrors((prev) => ({
            ...prev,
            roll_number: 'This Roll Number is already registered.',
          }));
          setSubmitError('This Roll Number is already registered.');
          registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          return;
        }

        if (
          errCode === '42501' ||
          errMsg.includes('row-level security') ||
          errMsg.includes('violates row-level security')
        ) {
          setErrors((prev) => ({
            ...prev,
            access_code: 'Invalid Team Access Passcode.',
          }));
          setSubmitError('Invalid Team Access Passcode.');
          registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
          return;
        }

        throw new Error(insertError.message || 'Registration failed.');
      }

      clearSavedDraft(draftStorageKey);
      setDraftRestored(false);
      setSubmittedRecord({
        ...payload,
        localPhotoUrl: croppedPreviewUrl,
      });
      registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err?.message || 'An unexpected error occurred.');
      registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHeroMouseMove = (e) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--y', `${e.clientY - rect.top}px`);
    el.style.setProperty('--spot-opacity', '1');
  };

  const handleHeroMouseLeave = () => {
    heroRef.current?.style.setProperty('--spot-opacity', '0');
  };

  const isFormVisible = showOnboardingForm;
  const reviewStatus =
    submittedRecord?.verification_status || submittedRecord?.status || 'pending';

  return (
    <div
      className={`flex flex-col justify-between bg-white text-[#111111] transition-colors duration-300 dark:bg-[#0B0D10] dark:text-slate-100 ${isFormVisible ? 'min-h-dvh' : 'h-dvh overflow-hidden'
        }`}
    >
      <Navbar />

      {/* 1. FOCUSED HERO ENTRY SCREEN */}
      {!isFormVisible && (
        <main
          key="hero-view"
          id="hero"
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="animate-fade-in bg-grid-light relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 pt-16 sm:px-6 sm:pt-20"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-300 ease-out"
            style={{
              opacity: 'var(--spot-opacity, 0)',
              background:
                'radial-gradient(480px circle at var(--x, 50%) var(--y, 50%), rgba(230, 50, 20, 0.055), transparent 80%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <div className="animate-fade-up mb-5 inline-flex items-center gap-2.5 rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#111111] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
              <span className="h-2.5 w-2.5 rounded-full bg-[#E63214]" />
              Season 2026 Crew &amp; Driver Onboarding
            </div>

            <h1 className="font-display text-6xl leading-[0.95]! text-[#111111] sm:text-7xl md:text-8xl lg:text-9xl dark:text-white">
              <span
                className="animate-fade-up inline-block"
                style={{ animationDelay: '70ms' }}
              >
                BUILT FOR THE
              </span>{' '}
              <span
                className="animate-grid-reveal relative inline-block px-3"
                style={{ animationDelay: '140ms' }}
              >
                <span
                  className="absolute inset-0 -z-0 rotate-[2deg] rounded-sm bg-[#E63214]"
                  aria-hidden="true"
                />
                <span className="relative z-10 text-white">GRID.</span>
              </span>
            </h1>

            <div
              className="animate-fade-up mt-12 flex justify-center sm:mt-14"
              style={{ animationDelay: '210ms' }}
            >
              <button
                type="button"
                onClick={handleStartOnboarding}
                className="group card-editorial inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#E63214] px-9 py-4 text-base font-bold uppercase tracking-wider text-white shadow-lg transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#C8270D] hover:shadow-xl active:scale-[0.98] active:bg-[#A81F09] sm:text-lg"
              >
                START ONBOARDING
                <ArrowRight className="h-5 w-5 transition-transform duration-300 ease-out group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </main>
      )}

      {/* 2. CLICK-TO-REVEAL REGISTRATION FORM SECTION */}
      {isFormVisible && (
        <section
          key="onboard-view"
          id="onboard"
          ref={registerSectionRef}
          className="bg-grid-light flex-1 px-4 pb-20 pt-28 sm:px-6 sm:pt-32"
        >
          <div className="animate-fade-up mx-auto max-w-3xl">
            <div className="mb-6">
              <button
                type="button"
                onClick={handleBackToHero}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-[#111111] transition-all duration-300 ease-out hover:border-[#111111] hover:bg-[#FAFAFA] dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-[#1B1F27]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            </div>

            {!checkingExisting && !submittedRecord && (
              <div className="mb-10 text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#111111] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
                  <span className="h-2 w-2 rounded-full bg-[#E63214]" />
                  Official Crew Intake
                </div>
                <h1 className="mt-3 mb-3 font-display text-5xl text-[#111111] sm:text-7xl dark:text-white">
                  MEMBER{' '}
                  <span className="relative inline-block px-3 py-0.5">
                    <span
                      className="absolute inset-0 -z-0 -rotate-1 -skew-x-6 rounded-sm bg-[#E63214]"
                      aria-hidden="true"
                    />
                    <span className="relative z-10 text-white">REGISTRATION</span>
                  </span>
                </h1>
                <p className="mx-auto mt-3 max-w-lg text-sm font-medium text-slate-600 dark:text-slate-400">
                  Complete all five sections accurately for competition registration, paddock passes, and trackside medical safety records.
                </p>
              </div>
            )}

            {checkingExisting && !submittedRecord ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-slate-200 bg-white p-12 text-center shadow-sm dark:border-slate-800 dark:bg-[#14171D]">
                <Loader2 className="h-8 w-8 animate-spin text-[#E63214]" />
                <p className="mt-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Checking your registration status...
                </p>
              </div>
            ) : submittedRecord ? (
              /* Confirmation Summary Card */
              <div className="overflow-hidden rounded-2xl border-2 border-[#111111] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#14171D]">
                <div className="border-b border-slate-200 bg-[#111111] px-6 py-6 text-white dark:border-slate-800 dark:bg-[#0D1015]">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <CheckCircle2 className="h-7 w-7" />
                    </div>
                    <div>
                      <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#E63214]">
                        Registration Submitted
                      </span>
                      <h3 className="font-display text-3xl text-white">
                        WELCOME TO GEPARD RACING.
                      </h3>
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-300">
                    Your profile and photograph have been saved. Team leads will verify your credentials shortly.
                  </p>
                </div>

                <div className="p-6">
                  <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                    {submittedRecord.localPhotoUrl ? (
                      <img
                        src={submittedRecord.localPhotoUrl}
                        alt={submittedRecord.full_name}
                        className="h-44 w-36 shrink-0 rounded-xl border-2 border-[#111111] object-cover shadow-md dark:border-slate-600"
                      />
                    ) : (
                      <div className="flex h-44 w-36 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-3 text-center text-xs font-medium text-slate-400 dark:border-slate-700 dark:bg-[#1B1F27]">
                        <Camera className="mb-1.5 h-6 w-6 text-slate-400" />
                        <span>Passport Photo Stored</span>
                      </div>
                    )}

                    <div className="w-full flex-1 space-y-3">
                      <div>
                        <h4 className="font-display text-2xl text-[#111111] dark:text-white">
                          {submittedRecord.full_name}
                        </h4>
                        <p className="font-mono text-sm font-bold text-slate-600 dark:text-slate-400">
                          {submittedRecord.roll_number}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-[#FAFAFA] p-4 text-xs sm:grid-cols-2 dark:border-slate-800 dark:bg-[#1B1F27]">
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">
                            Year &amp; Dept
                          </span>
                          <p className="font-bold text-[#111111] dark:text-slate-100">
                            {submittedRecord.year_of_study} ·{' '}
                            {submittedRecord.department}
                          </p>
                          {submittedRecord.residence_type && (
                            <p className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {submittedRecord.residence_type}
                            </p>
                          )}
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">
                            Subsystem &amp; Role
                          </span>
                          <p className="font-bold text-[#111111] dark:text-slate-100">
                            {submittedRecord.subsystem} ·{' '}
                            {submittedRecord.team_role}
                          </p>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">
                            Blood Group
                          </span>
                          <div className="mt-0.5">
                            <BloodGroupBadge
                              bloodGroup={submittedRecord.blood_group}
                            />
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-500 dark:text-slate-400">
                            Contact / Emergency
                          </span>
                          <p className="font-mono font-bold text-[#111111] dark:text-slate-100">
                            {submittedRecord.phone_number} /{' '}
                            {submittedRecord.emergency_contact}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Stored path:{' '}
                      <code className="rounded bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-[#111111] dark:bg-[#1B1F27] dark:text-slate-200">
                        {submittedRecord.photo_path}
                      </code>
                    </p>
                    <VerificationBadge status={reviewStatus} />
                  </div>
                </div>
              </div>
            ) : (
              <>
                {draftRestored && (
                  <div
                    role="status"
                    className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/90 p-4 text-xs text-sky-950 shadow-xs sm:flex-row sm:items-center dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-100"
                  >
                    <div className="flex items-start gap-2.5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                      <div>
                        <p className="font-bold">Unsaved draft restored</p>
                        <p className="mt-0.5 font-medium text-sky-800 dark:text-sky-200">
                          Your previously entered details were loaded from this
                          browser. Please remember to re-attach your passport
                          photo in Section 05 before submitting.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDiscardDraft}
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-sky-300 bg-white px-3 py-1.5 text-[11px] font-bold text-sky-900 transition hover:border-sky-500 hover:bg-sky-100 sm:self-center dark:border-sky-700 dark:bg-[#14171D] dark:text-sky-200 dark:hover:bg-sky-900/40"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Discard Draft
                    </button>
                  </div>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="mb-6 flex items-start gap-3 rounded-xl border-2 border-rose-600 bg-rose-50 p-4 text-sm text-rose-900 shadow-md dark:border-rose-500/70 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                      <p className="font-bold">Submission Blocked</p>
                      <p className="mt-0.5 font-medium">{submitError}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  {/* Section 1: Team Verification */}
                  <section
                    className="animate-fade-up card-editorial rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-slate-300 sm:p-7 dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
                    style={{ animationDelay: '60ms' }}
                  >
                    <SectionHeader
                      icon={KeyRound}
                      step="01"
                      title="Team Verification"
                      subtitle="Enter the current season passcode provided by your Team Captain or Subsystem Lead."
                    />

                    <div className="space-y-4">
                      <div>
                        <FieldLabel
                          htmlFor="verified_google_email"
                          label="Verified Gepard Racing Email"
                        />
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/40">
                          <span
                            id="verified_google_email"
                            className="truncate font-mono text-sm font-bold text-[#111111] dark:text-slate-100"
                          >
                            {user?.email}
                          </span>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified
                          </span>
                        </div>
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="access_code"
                          label="Team Access Passcode"
                          required
                        />
                        <div className="relative">
                          <input
                            id="access_code"
                            type={showPasscode ? 'text' : 'password'}
                            value={form.access_code}
                            onChange={(e) =>
                              updateField('access_code', e.target.value)
                            }
                            placeholder="Enter team passcode"
                            autoComplete="off"
                            className={`${inputBase} pr-11 font-mono ${errors.access_code ? inputError : inputNormal
                              }`}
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
                        {errors.access_code && (
                          <p className="mt-1.5 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.access_code}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Personal & Academic Details */}
                  <section
                    className="animate-fade-up card-editorial rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-slate-300 sm:p-7 dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
                    style={{ animationDelay: '120ms' }}
                  >
                    <SectionHeader
                      icon={User}
                      step="02"
                      title="Personal & Academic Details"
                      subtitle="Use your official college ID details as printed on university records."
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <FieldLabel
                          htmlFor="full_name"
                          label="Full Name"
                          required
                        />
                        <input
                          id="full_name"
                          type="text"
                          value={form.full_name}
                          onChange={(e) =>
                            updateField('full_name', e.target.value)
                          }
                          placeholder="e.g., Aarav Patel"
                          className={`${inputBase} ${errors.full_name ? inputError : inputNormal
                            }`}
                        />
                        {errors.full_name && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.full_name}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="roll_number"
                          label="Roll Number"
                          required
                          hint="Auto-uppercase"
                        />
                        <input
                          id="roll_number"
                          type="text"
                          value={form.roll_number}
                          onChange={(e) =>
                            updateField('roll_number', e.target.value)
                          }
                          placeholder="e.g., 22ME041"
                          className={`${inputBase} font-mono uppercase ${errors.roll_number ? inputError : inputNormal
                            }`}
                        />
                        {errors.roll_number && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.roll_number}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="year_of_study"
                          label="Year of Study"
                          required
                        />
                        <select
                          id="year_of_study"
                          value={form.year_of_study}
                          onChange={(e) =>
                            updateField('year_of_study', e.target.value)
                          }
                          className={`${inputBase} ${errors.year_of_study ? inputError : inputNormal
                            }`}
                        >
                          <option value="">Select year</option>
                          {YEARS_OF_STUDY.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                        {errors.year_of_study && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.year_of_study}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="department"
                          label="Department"
                          required
                        />
                        <select
                          id="department"
                          value={form.department}
                          onChange={(e) =>
                            updateField('department', e.target.value)
                          }
                          className={`${inputBase} ${errors.department ? inputError : inputNormal
                            }`}
                        >
                          <option value="">Select department</option>
                          {DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                        {form.department === 'Other' && (
                          <input
                            type="text"
                            value={form.custom_department}
                            onChange={(e) =>
                              updateField('custom_department', e.target.value)
                            }
                            placeholder="Specify your department"
                            className={`${inputBase} mt-2 ${errors.department ? inputError : inputNormal
                              }`}
                          />
                        )}
                        {errors.department && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.department}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="blood_group"
                          label="Blood Group"
                          required
                        />
                        <select
                          id="blood_group"
                          value={form.blood_group}
                          onChange={(e) =>
                            updateField('blood_group', e.target.value)
                          }
                          className={`${inputBase} ${errors.blood_group ? inputError : inputNormal
                            }`}
                        >
                          <option value="">Select blood group</option>
                          {BLOOD_GROUPS.map((bg) => (
                            <option key={bg} value={bg}>
                              {bg}
                            </option>
                          ))}
                        </select>
                        {errors.blood_group && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.blood_group}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="phone_number"
                          label="Personal Mobile Number"
                          required
                          hint="10 digits (WhatsApp active)"
                        />
                        <input
                          id="phone_number"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.phone_number}
                          onChange={(e) =>
                            handlePhoneInput('phone_number', e.target.value)
                          }
                          placeholder="9876543210"
                          className={`${inputBase} font-mono ${errors.phone_number ? inputError : inputNormal
                            }`}
                        />
                        {errors.phone_number && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.phone_number}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="residence_type"
                          label="Residence Type"
                          required
                        />
                        <select
                          id="residence_type"
                          value={form.residence_type}
                          onChange={(e) =>
                            updateField('residence_type', e.target.value)
                          }
                          className={`${inputBase} ${errors.residence_type ? inputError : inputNormal
                            }`}
                        >
                          <option value="">Select residence type</option>
                          {RESIDENCE_TYPES.map((rt) => (
                            <option key={rt} value={rt}>
                              {rt}
                            </option>
                          ))}
                        </select>
                        {errors.residence_type && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.residence_type}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Family & Emergency Details */}
                  <section
                    className="animate-fade-up card-editorial rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-slate-300 sm:p-7 dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
                    style={{ animationDelay: '180ms' }}
                  >
                    <SectionHeader
                      icon={Users}
                      step="03"
                      title="Family & Emergency Details"
                      subtitle="Required for trackside emergency sheets and competition travel indemnity."
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <FieldLabel
                          htmlFor="father_name"
                          label="Father's Name"
                          required
                        />
                        <input
                          id="father_name"
                          type="text"
                          value={form.father_name}
                          onChange={(e) =>
                            updateField('father_name', e.target.value)
                          }
                          placeholder="Father's full name"
                          className={`${inputBase} ${errors.father_name ? inputError : inputNormal
                            }`}
                        />
                        {errors.father_name && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.father_name}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="mother_name"
                          label="Mother's Name"
                          required
                        />
                        <input
                          id="mother_name"
                          type="text"
                          value={form.mother_name}
                          onChange={(e) =>
                            updateField('mother_name', e.target.value)
                          }
                          placeholder="Mother's full name"
                          className={`${inputBase} ${errors.mother_name ? inputError : inputNormal
                            }`}
                        />
                        {errors.mother_name && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.mother_name}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <FieldLabel
                          htmlFor="emergency_contact"
                          label="Parent / Guardian Emergency Contact"
                          required
                          hint="10 digits, must differ from personal number"
                        />
                        <input
                          id="emergency_contact"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.emergency_contact}
                          onChange={(e) =>
                            handlePhoneInput('emergency_contact', e.target.value)
                          }
                          placeholder="Parent or guardian 10-digit number"
                          className={`${inputBase} font-mono ${errors.emergency_contact ? inputError : inputNormal
                            }`}
                        />
                        {errors.emergency_contact && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.emergency_contact}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <FieldLabel
                          htmlFor="permanent_address"
                          label="Permanent Residential Address"
                          required
                        />
                        <textarea
                          id="permanent_address"
                          rows={3}
                          value={form.permanent_address}
                          onChange={(e) =>
                            updateField('permanent_address', e.target.value)
                          }
                          placeholder="House/Flat No, Street, City, State, PIN Code"
                          className={`${inputBase} resize-y ${errors.permanent_address ? inputError : inputNormal
                            }`}
                        />
                        {errors.permanent_address && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.permanent_address}
                          </p>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Section 4: Team Role, Medical & Licenses */}
                  <section
                    className="animate-fade-up card-editorial rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-slate-300 sm:p-7 dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
                    style={{ animationDelay: '240ms' }}
                  >
                    <SectionHeader
                      icon={Wrench}
                      step="04"
                      title="Team Role, Medical & Licenses"
                      subtitle="Specify your subsystem, karting/driving licenses, and any medical conditions."
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {isFirstYear && (
                        <div className="flex items-start gap-2.5 rounded-lg border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-3 text-xs font-medium text-[#111111] sm:col-span-2 dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E63214] dark:text-[#FF6B52]" />
                          <span>
                            1st Year Intake: Your subsystem and team role will
                            be assigned by the Team Captain after onboarding.
                          </span>
                        </div>
                      )}

                      <div>
                        <FieldLabel
                          htmlFor="subsystem"
                          label="Subsystem"
                          required
                          hint={isFirstYear ? 'Locked for 1st Year' : undefined}
                        />
                        <select
                          id="subsystem"
                          value={
                            isFirstYear
                              ? FIRST_YEAR_ASSIGNMENT
                              : form.subsystem
                          }
                          disabled={isFirstYear}
                          onChange={(e) =>
                            updateField('subsystem', e.target.value)
                          }
                          className={`${inputBase} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700 disabled:opacity-90 dark:disabled:bg-[#1B1F27] dark:disabled:text-slate-200 ${errors.subsystem ? inputError : inputNormal
                            }`}
                        >
                          {isFirstYear ? (
                            <option value={FIRST_YEAR_ASSIGNMENT}>
                              {FIRST_YEAR_ASSIGNMENT}
                            </option>
                          ) : (
                            <>
                              <option value="">Select subsystem</option>
                              {SUBSYSTEMS.map((sub) => (
                                <option key={sub} value={sub}>
                                  {sub}
                                </option>
                              ))}
                            </>
                          )}
                        </select>
                        {errors.subsystem && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.subsystem}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="team_role"
                          label="Team Role"
                          required
                          hint={isFirstYear ? 'Locked for 1st Year' : undefined}
                        />
                        <select
                          id="team_role"
                          value={
                            isFirstYear
                              ? FIRST_YEAR_ASSIGNMENT
                              : form.team_role
                          }
                          disabled={isFirstYear}
                          onChange={(e) =>
                            updateField('team_role', e.target.value)
                          }
                          className={`${inputBase} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-700 disabled:opacity-90 dark:disabled:bg-[#1B1F27] dark:disabled:text-slate-200 ${errors.team_role ? inputError : inputNormal
                            }`}
                        >
                          {isFirstYear ? (
                            <option value={FIRST_YEAR_ASSIGNMENT}>
                              {FIRST_YEAR_ASSIGNMENT}
                            </option>
                          ) : (
                            <>
                              <option value="">Select role</option>
                              {TEAM_ROLES.map((role) => (
                                <option key={role} value={role}>
                                  {role}
                                </option>
                              ))}
                            </>
                          )}
                        </select>
                        {errors.team_role && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.team_role}
                          </p>
                        )}
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="tshirt_size"
                          label="Team Jersey / T-Shirt Size"
                          hint="Optional"
                        />
                        <select
                          id="tshirt_size"
                          value={form.tshirt_size}
                          onChange={(e) =>
                            updateField('tshirt_size', e.target.value)
                          }
                          className={`${inputBase} ${inputNormal}`}
                        >
                          <option value="">Select size</option>
                          {TSHIRT_SIZES.map((sz) => (
                            <option key={sz} value={sz}>
                              {sz}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="driving_license_no"
                          label="Driving License No."
                          required={isDriverRole}
                          hint={isDriverRole ? 'Required for drivers' : 'Optional'}
                        />
                        <input
                          id="driving_license_no"
                          type="text"
                          value={form.driving_license_no}
                          onChange={(e) =>
                            updateField('driving_license_no', e.target.value)
                          }
                          placeholder="e.g., GJ01 20220012345"
                          className={`${inputBase} font-mono uppercase ${errors.driving_license_no ? inputError : inputNormal
                            }`}
                        />
                        {errors.driving_license_no && (
                          <p className="mt-1 text-xs font-bold text-rose-600 dark:text-rose-400">
                            {errors.driving_license_no}
                          </p>
                        )}
                      </div>

                      {isDriverRole && (
                        <div className="flex items-start gap-2.5 rounded-lg border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-3 text-xs font-medium text-[#111111] sm:col-span-2 dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
                          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#E63214] dark:text-[#FF6B52]" />
                          <span>
                            As a <strong>{form.team_role}</strong>, a valid Driving License Number is mandatory for dynamic events. Add your FMSCI competition license below if issued.
                          </span>
                        </div>
                      )}

                      <div>
                        <FieldLabel
                          htmlFor="fmsci_license_no"
                          label="FMSCI License No."
                          hint="Optional"
                        />
                        <input
                          id="fmsci_license_no"
                          type="text"
                          value={form.fmsci_license_no}
                          onChange={(e) =>
                            updateField('fmsci_license_no', e.target.value)
                          }
                          placeholder="If applicable"
                          className={`${inputBase} font-mono uppercase ${inputNormal}`}
                        />
                      </div>

                      <div>
                        <FieldLabel
                          htmlFor="medical_notes"
                          label="Medical Notes / Allergies"
                          hint="Optional"
                        />
                        <input
                          id="medical_notes"
                          type="text"
                          value={form.medical_notes}
                          onChange={(e) =>
                            updateField('medical_notes', e.target.value)
                          }
                          placeholder="Asthma, drug allergies, or 'None'"
                          className={`${inputBase} ${inputNormal}`}
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 5: Passport Photo Upload */}
                  <section
                    className="animate-fade-up card-editorial rounded-2xl border border-slate-200 bg-white p-6 shadow-xs hover:border-slate-300 sm:p-7 dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
                    style={{ animationDelay: '300ms' }}
                  >
                    <SectionHeader
                      icon={Camera}
                      step="05"
                      title="Passport Photo Upload"
                      subtitle="Upload a clear front-facing photo for your official team ID and paddock pass."
                    />

                    <PassportPhotoCropper
                      croppedPreviewUrl={croppedPreviewUrl}
                      croppedSizeBytes={croppedBlob?.size}
                      onCropComplete={handleCropComplete}
                      onClear={handleClearCrop}
                      error={errors.photo}
                    />
                  </section>

                  {/* Submit Bar */}
                  <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#111111] bg-[#111111] p-6 text-white sm:flex-row dark:border-slate-800 dark:bg-[#14171D]">
                    <p className="text-xs font-medium text-slate-300">
                      By submitting, you confirm all personal, medical, and emergency information is accurate.
                    </p>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E63214] px-8 py-3.5 font-display text-xl text-white shadow-lg transition hover:scale-[1.02] hover:bg-[#C8270D] active:bg-[#A81F09] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          SUBMITTING...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          SUBMIT REGISTRATION
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </section>
      )}

      {/* Minimal Footer */}
      <footer className="shrink-0 border-t border-slate-800 bg-[#111111] px-4 py-3 text-xs text-slate-300 sm:h-14 sm:px-6 sm:py-0 dark:border-slate-800/90 dark:bg-[#090B0E]">
        <div className="mx-auto flex h-full max-w-7xl flex-col items-center justify-between gap-1.5 sm:flex-row sm:gap-4">
          <div className="flex items-center gap-1 leading-none">
            <span className="font-display text-xl leading-none! sm:text-2xl">
              <span className="text-white">G</span>
              <span className="text-[#E63214]">EPARD</span>{' '}
              <span className="text-white">R</span>
              <span className="text-[#E63214]">ACING</span>
            </span>
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#E63214]" />
          </div>
          <p className="text-center font-medium leading-none text-slate-400 sm:text-right">
            Collegiate Go-Kart Team · Roster &amp; Paddock Safety Portal
          </p>
        </div>
      </footer>
    </div>
  );
}
