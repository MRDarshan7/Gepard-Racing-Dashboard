import React, { useState, useEffect, useRef } from 'react';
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
  RotateCcw,
  ShieldAlert,
  X,
  CheckCircle,
  Star,
  ArrowRight,
  FileSpreadsheet,
  FolderArchive,
  Printer,
  Lock,
  HeartPulse,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import AbstractUiMockup from '../components/AbstractUiMockup';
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
  DRIVER_ROLES,
  DEPARTMENTS,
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

function SectionHeader({ icon: Icon, step, title, subtitle }) {
  return (
    <div className="mb-6 flex items-start gap-3.5 border-b border-[#171e19]/10 pb-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#171e19] text-[#ffe17c]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <span className="inline-block rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#171e19]">
          Section {step}
        </span>
        <h3 className="mt-1 font-display text-2xl text-[#171e19] sm:text-3xl">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-1 text-xs font-medium text-[#171e19]/65">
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
        className="block text-xs font-bold uppercase tracking-wide text-[#171e19]"
      >
        {label}
        {required && <span className="ml-1 text-rose-600">*</span>}
      </label>
      {hint && (
        <span className="text-[11px] font-medium text-[#171e19]/50">
          {hint}
        </span>
      )}
    </div>
  );
}

const inputBase =
  'w-full rounded-lg border bg-white px-4 py-2.5 text-sm font-medium text-[#171e19] placeholder-[#171e19]/35 outline-none transition focus:ring-2';
const inputNormal =
  'border-[#171e19]/20 focus:border-[#171e19] focus:ring-[#ffe17c]';
const inputError =
  'border-rose-500 focus:border-rose-600 focus:ring-rose-200';

export default function OnboardingPage() {
  const registerSectionRef = useRef(null);

  const [heroRollInput, setHeroRollInput] = useState('');
  const [ctaRollInput, setCtaRollInput] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [showPasscode, setShowPasscode] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [croppedBlob, setCroppedBlob] = useState(null);
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    return () => {
      if (croppedPreviewUrl && !submittedRecord) {
        URL.revokeObjectURL(croppedPreviewUrl);
      }
    };
  }, [croppedPreviewUrl, submittedRecord]);

  const isDriverRole = DRIVER_ROLES.includes(form.team_role);

  const jumpToRegister = (prefillRoll = '') => {
    if (prefillRoll.trim()) {
      setForm((prev) => ({
        ...prev,
        roll_number: prefillRoll.trim().toUpperCase(),
      }));
    }
    registerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const updateField = (name, value) => {
    setForm((prev) => ({
      ...prev,
      [name]: name === 'roll_number' ? value.toUpperCase() : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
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
        'Driving License Number is mandatory for Drivers and Co-Drivers.';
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
        if (
          uploadError.statusCode === '403' ||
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
      const payload = {
        full_name: trimmedName,
        roll_number: normalizedRoll,
        year_of_study: form.year_of_study,
        department: resolvedDepartment,
        blood_group: form.blood_group,
        phone_number: form.phone_number,
        emergency_contact: form.emergency_contact,
        father_name: form.father_name.trim(),
        mother_name: form.mother_name.trim(),
        permanent_address: form.permanent_address.trim(),
        subsystem: form.subsystem,
        team_role: form.team_role,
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

  const handleRegisterAnother = () => {
    if (croppedPreviewUrl) URL.revokeObjectURL(croppedPreviewUrl);
    setSubmittedRecord(null);
    setForm(INITIAL_FORM);
    setCroppedBlob(null);
    setCroppedPreviewUrl('');
    setErrors({});
    setSubmitError('');
  };

  return (
    <div className="min-h-screen bg-white text-[#171e19]">
      <Navbar />

      {/* 1. HERO SECTION */}
      <section
        id="hero"
        className="bg-grid-light border-b border-[#171e19]/10 px-4 pb-20 pt-32 sm:px-6 sm:pt-36"
      >
        <div className="mx-auto max-w-6xl text-center">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#171e19]/15 bg-[#f8f9fa] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#171e19]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffe17c] ring-1 ring-[#171e19]" />
            Season 2026 Crew &amp; Driver Onboarding
          </div>

          <h1 className="mt-7 font-display text-6xl text-[#171e19] sm:text-7xl md:text-8xl lg:text-9xl">
            BUILT FOR THE{' '}
            <span className="relative inline-block px-2">
              <span
                className="absolute inset-0 -z-0 rotate-[15deg] rounded-sm bg-[#ffe17c]"
                aria-hidden="true"
              />
              <span className="relative z-10">GRID.</span>
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base font-medium text-[#171e19]/70 sm:text-lg">
            One zero-friction portal for Gepard Racing members to verify credentials, crop competition-grade 3.5:4.5 passport photos, and lock pit-box safety clearance.
          </p>

          {/* Hero Waitlist-style Quick Jump Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              jumpToRegister(heroRollInput);
            }}
            className="mx-auto mt-9 flex max-w-xl flex-col items-stretch justify-center gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={heroRollInput}
              onChange={(e) => setHeroRollInput(e.target.value.toUpperCase())}
              placeholder="ENTER ROLL NO. (E.G. 22ME041)"
              aria-label="Enter Roll Number to start onboarding"
              className="flex-1 rounded-lg border border-[#171e19]/20 bg-white px-6 py-3.5 font-mono text-sm font-bold uppercase text-[#171e19] placeholder-[#171e19]/40 outline-none transition focus:border-[#171e19] focus:ring-2 focus:ring-[#ffe17c]"
            />
            <button
              type="submit"
              className="card-editorial inline-flex items-center justify-center gap-2 rounded-lg border border-[#171e19] bg-[#ffe17c] px-8 py-3.5 font-display text-xl text-[#171e19] shadow-md hover:-translate-y-0.5 hover:shadow-xl"
            >
              START ONBOARDING
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>

          {/* Abstract UI Mockup */}
          <AbstractUiMockup />
        </div>
      </section>

      {/* 2. PROBLEM-SOLUTION CONTRAST SECTION */}
      <section className="grid w-full grid-cols-1 border-b border-[#b7c6c2]/10 lg:grid-cols-2">
        {/* Left Half: THE OLD WAY */}
        <div className="flex flex-col items-start justify-start bg-[#171e19] px-6 py-16 text-white sm:px-12 lg:px-16 lg:py-24">
          <span className="rounded-full border border-[#b7c6c2]/20 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#b7c6c2]">
            Legacy Chaos
          </span>
          <h2 className="mt-4 font-display text-5xl text-white sm:text-6xl">
            THE OLD WAY
          </h2>
          <p className="mt-3 max-w-md text-sm font-medium text-[#b7c6c2]">
            Before technical scrutineering, team captains wasted days chasing members across chats and broken spreadsheets.
          </p>

          <ul className="mt-8 space-y-4">
            {[
              'Scattered Google Forms and WhatsApp image compression ruining ID photos.',
              'Wrong aspect-ratio selfies rejected by competition organizers.',
              'Missing blood groups and emergency numbers during trackside testing.',
              'Hours wasted manually renaming JPGs before competition submission.',
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-base font-medium text-[#b7c6c2]"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
                  <X className="h-4 w-4 stroke-[2.5]" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Half: THE GEPARD WAY */}
        <div className="flex flex-col items-start justify-start border-t-4 border-[#ffe17c] bg-[#272727] px-6 py-16 text-white sm:px-12 lg:border-l-4 lg:border-t-0 lg:px-16 lg:py-24">
          <span className="rounded-full bg-[#ffe17c] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#171e19]">
            Built For Competition
          </span>
          <h2 className="mt-4 font-display text-5xl text-white sm:text-6xl">
            THE GEPARD WAY
          </h2>
          <p className="mt-3 max-w-md text-sm font-medium text-white/75">
            Every crew member, lead, and driver submits verified records once — ready for paddock passes and pit-box emergencies.
          </p>

          <ul className="mt-8 space-y-4">
            {[
              'Passcode-gated Supabase onboarding blocking duplicate Roll Numbers.',
              'Interactive 3.5:4.5 HTML5 Canvas cropper exporting crisp < 300 KB JPEGs.',
              'Instant Admin inspection drawer with one-click Approve or Flag review.',
              'One-click .xlsx roster, .zip photo archive, and printable Pit-Box Sheet.',
            ].map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-base font-medium text-white"
              >
                <CheckCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#ffe17c]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. BENTO FEATURE GRID */}
      <section
        id="features"
        className="border-b border-[#171e19]/10 bg-white px-4 py-20 sm:px-6 sm:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#171e19]/60">
                Paddock Architecture
              </span>
              <h2 className="mt-2 font-display text-5xl text-[#171e19] sm:text-6xl">
                ENGINEERED FOR{' '}
                <span className="relative inline-block px-1.5">
                  <span
                    className="absolute inset-0 -z-0 rotate-[15deg] bg-[#ffe17c]"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">SCRUTINEERING</span>
                </span>
              </h2>
            </div>
            <p className="max-w-md text-sm font-medium text-[#171e19]/70">
              Four core modules connecting student onboarding directly to team admin exports without third-party clutter.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:auto-rows-[400px] lg:grid-cols-3">
            {/* Feature 1 (Span 2, #f8f9fa) */}
            <div className="card-editorial flex flex-col justify-between rounded-2xl border border-[#171e19]/10 bg-[#f8f9fa] p-7 hover:-translate-y-1 hover:shadow-xl lg:col-span-2">
              <div>
                <span className="rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[11px] font-bold text-[#171e19]">
                  01 / CLIENT-SIDE CANVAS
                </span>
                <h3 className="mt-3 font-display text-3xl text-[#171e19]">
                  3.5 : 4.5 PASSPORT PHOTO STUDIO
                </h3>
                <p className="mt-2 max-w-xl text-sm font-medium text-[#171e19]/70">
                  Pan, zoom (1x–3x), and frame inside a live head-and-shoulders SVG overlay. Exports exact 420×540 px JPEGs under 300 KB before upload.
                </p>
              </div>

              {/* Abstract UI inside Card 1 */}
              <div className="mt-6 grid grid-cols-3 gap-3 rounded-xl border border-[#171e19]/10 bg-white p-4">
                <div className="flex items-center justify-center rounded-lg border border-dashed border-[#171e19]/30 bg-[#f8f9fa] p-4">
                  <div className="h-20 w-16 animate-pulse rounded border-2 border-[#171e19] bg-[#ffe17c]/40" />
                </div>
                <div className="col-span-2 flex flex-col justify-center space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>OUTPUT RESOLUTION</span>
                    <span className="font-mono text-[#171e19]">420 × 540 PX</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#171e19]/10">
                    <div className="h-full w-4/5 rounded-full bg-[#171e19]" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#171e19]/60">
                    <span>JPEG QUALITY: 0.85</span>
                    <span>SIZE GUARD: &lt; 300 KB</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature 2 (#171e19 dark contrast) */}
            <div className="card-editorial flex flex-col justify-between rounded-2xl border border-[#b7c6c2]/10 bg-[#171e19] p-7 text-white hover:-translate-y-1 hover:shadow-xl">
              <div>
                <span className="inline-flex items-center gap-1 rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[11px] font-bold text-[#171e19]">
                  <Lock className="h-3 w-3" />
                  02 / RLS GUARDED
                </span>
                <h3 className="mt-3 font-display text-3xl text-white">
                  PASSCODE &amp; BUCKET SECURITY
                </h3>
                <p className="mt-2 text-sm font-medium text-[#b7c6c2]">
                  Private photo storage and Postgres row-level policies enforce valid team passcodes and unique Roll Numbers.
                </p>
              </div>

              {/* Code snippet in dark bg */}
              <div className="mt-5 rounded-xl border border-[#b7c6c2]/15 bg-[#272727] p-4 font-mono text-xs text-[#b7c6c2]">
                <p className="text-[#ffe17c]">// Supabase RLS &amp; Constraints</p>
                <p className="mt-1">code: 42501 → Invalid Passcode</p>
                <p>code: 23505 → Roll No Registered</p>
                <p className="mt-1 text-white">bucket: member-photos (private)</p>
              </div>
            </div>

            {/* Feature 3 (#171e19 dark contrast) */}
            <div className="card-editorial flex flex-col justify-between rounded-2xl border border-[#b7c6c2]/10 bg-[#171e19] p-7 text-white hover:-translate-y-1 hover:shadow-xl">
              <div>
                <span className="inline-flex items-center gap-1 rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[11px] font-bold text-[#171e19]">
                  <HeartPulse className="h-3 w-3" />
                  03 / PIT-BOX READY
                </span>
                <h3 className="mt-3 font-display text-3xl text-white">
                  TRACKSIDE MEDICAL ROSTER
                </h3>
                <p className="mt-2 text-sm font-medium text-[#b7c6c2]">
                  Blood groups, allergies, and guardian contacts verified upfront for instant pit-box printing.
                </p>
              </div>

              {/* Avatar stack & blood badges */}
              <div className="mt-5 flex items-center justify-between rounded-xl border border-[#b7c6c2]/15 bg-[#272727] p-4">
                <div className="flex -space-x-2.5">
                  {['AP', 'RK', 'MS', 'VD'].map((init) => (
                    <div
                      key={init}
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#171e19] bg-[#ffe17c] font-display text-sm text-[#171e19]"
                    >
                      {init}
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 font-mono text-xs font-bold">
                  <span className="rounded bg-[#171e19] px-2 py-1 text-[#ffe17c]">
                    O+
                  </span>
                  <span className="rounded bg-[#171e19] px-2 py-1 text-white">
                    AB+
                  </span>
                </div>
              </div>
            </div>

            {/* Feature 4 (Span 2, #f8f9fa) */}
            <div className="card-editorial flex flex-col justify-between rounded-2xl border border-[#171e19]/10 bg-[#f8f9fa] p-7 hover:-translate-y-1 hover:shadow-xl lg:col-span-2">
              <div>
                <span className="rounded bg-[#ffe17c] px-2 py-0.5 font-mono text-[11px] font-bold text-[#171e19]">
                  04 / ADMIN EXPORTS
                </span>
                <h3 className="mt-3 font-display text-3xl text-[#171e19]">
                  COMPETITION EXPORT TOOLBAR
                </h3>
                <p className="mt-2 max-w-xl text-sm font-medium text-[#171e19]/70">
                  Export verified or filtered team rosters to Excel, bundle signed passport JPEGs into a cleanly named ZIP archive, or print the Trackside Emergency Sheet.
                </p>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-3 rounded-xl border border-[#171e19]/10 bg-white p-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#171e19] text-[#ffe17c]">
                    <FileSpreadsheet className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg text-[#171e19]">.XLSX</p>
                    <p className="text-[11px] font-medium text-[#171e19]/60">
                      Clean Roster Sheet
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-[#171e19]/10 bg-white p-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#171e19] text-[#ffe17c]">
                    <FolderArchive className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg text-[#171e19]">.ZIP</p>
                    <p className="text-[11px] font-medium text-[#171e19]/60">
                      RollNo_Name.jpg
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-[#171e19]/10 bg-white p-3.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#ffe17c] text-[#171e19] ring-1 ring-[#171e19]">
                    <Printer className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-lg text-[#171e19]">PRINT</p>
                    <p className="text-[11px] font-medium text-[#171e19]/60">
                      Pit-Box Medical PDF
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS (1:2 ratio, sticky Anton title + 8xl yellow numerals) */}
      <section
        id="process"
        className="bg-grid-dark border-b border-[#b7c6c2]/10 px-4 py-24 text-white sm:px-6"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Left 1/3 Sticky Title */}
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <span className="rounded-full bg-[#ffe17c] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#171e19]">
                Onboarding Workflow
              </span>
              <h2 className="mt-5 font-display text-6xl text-white sm:text-7xl">
                THREE STEPS TO THE GRID.
              </h2>
              <p className="mt-4 text-sm font-medium text-[#b7c6c2]">
                Under two minutes from passcode entry to verified pit-lane credential.
              </p>
            </div>
          </div>

          {/* Right 2/3 Vertical Stack */}
          <div className="space-y-6 lg:col-span-8">
            {[
              {
                num: '01',
                title: 'UNLOCK WITH TEAM PASSCODE',
                desc: 'Enter the season passcode shared by your Team Captain, fill in your university roll number, subsystem, driver licenses, and distinct parent emergency phone.',
              },
              {
                num: '02',
                title: 'CROP YOUR PASSPORT PHOTO',
                desc: 'Upload any clear portrait and align it inside our 3.5:4.5 interactive studio. Drag, zoom, and export an instant 420×540 JPEG under 300 KB.',
              },
              {
                num: '03',
                title: 'GET VERIFIED FOR RACE DAY',
                desc: 'Subsystem leads inspect your record in the Admin Command Center, approve your status, and export competition-ready spreadsheets and pit-box medical sheets.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="group card-editorial flex flex-col gap-4 rounded-2xl border border-[#b7c6c2]/10 bg-[#272727]/80 p-7 hover:border-[#ffe17c]/50 sm:flex-row sm:items-center sm:gap-8"
              >
                <span className="font-display text-8xl text-[#ffe17c]/20 transition-colors duration-300 group-hover:text-[#ffe17c]">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display text-3xl text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#b7c6c2]">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIAL HIGH-CONTRAST CARDS */}
      <section className="border-b border-[#171e19]/10 bg-white px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-14 text-center">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#171e19]/60">
              Paddock Feedback
            </span>
            <h2 className="mt-2 font-display text-5xl text-[#171e19] sm:text-6xl">
              TRUSTED BY THE CREW
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
            {/* Left Card (Light) */}
            <div className="card-editorial rounded-2xl border border-[#171e19]/10 bg-white p-7 shadow-sm hover:shadow-xl">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-5 w-5 fill-[#ffe17c] text-[#171e19]"
                  />
                ))}
              </div>
              <p className="mt-5 text-lg font-medium leading-relaxed text-[#171e19]">
                &ldquo;We cleared technical registration documentation in a single evening instead of chasing 30 students on WhatsApp.&rdquo;
              </p>
              <div className="mt-7 flex items-center gap-3.5 border-t border-[#171e19]/10 pt-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#171e19]/10 font-display text-lg text-[#171e19] grayscale">
                  RS
                </div>
                <div>
                  <p className="font-display text-lg text-[#171e19]">
                    ROHAN SHARMA
                  </p>
                  <p className="text-xs font-medium text-[#171e19]/60">
                    Team Captain · Chassis Lead
                  </p>
                </div>
              </div>
            </div>

            {/* Center Card (Dark, 4px/16px vertical offset) */}
            <div className="card-editorial rounded-2xl border border-[#171e19] bg-[#171e19] p-7 text-white shadow-2xl lg:translate-y-4">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-5 w-5 fill-[#ffe17c] text-[#ffe17c]"
                  />
                ))}
              </div>
              <p className="mt-5 text-lg font-medium leading-relaxed text-white">
                &ldquo;Having every driver&apos;s license, blood group, and parent emergency contact on one printable pit-box sheet is a massive safety win.&rdquo;
              </p>
              <div className="mt-7 flex items-center gap-3.5 border-t border-[#b7c6c2]/15 pt-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#b7c6c2]/20 font-display text-lg text-white grayscale">
                  AK
                </div>
                <div>
                  <p className="font-display text-lg text-white">
                    ANANYA KULKARNI
                  </p>
                  <p className="text-xs font-medium text-[#b7c6c2]">
                    Lead Driver · Powertrain
                  </p>
                </div>
              </div>
            </div>

            {/* Right Card (Light) */}
            <div className="card-editorial rounded-2xl border border-[#171e19]/10 bg-white p-7 shadow-sm hover:shadow-xl">
              <div className="flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-5 w-5 fill-[#ffe17c] text-[#171e19]"
                  />
                ))}
              </div>
              <p className="mt-5 text-lg font-medium leading-relaxed text-[#171e19]">
                &ldquo;The built-in 3.5:4.5 cropper and bulk ZIP export saved hours of manual Photoshop resizing before submission.&rdquo;
              </p>
              <div className="mt-7 flex items-center gap-3.5 border-t border-[#171e19]/10 pt-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#171e19]/10 font-display text-lg text-[#171e19] grayscale">
                  DM
                </div>
                <div>
                  <p className="font-display text-lg text-[#171e19]">
                    DEV MEHTA
                  </p>
                  <p className="text-xs font-medium text-[#171e19]/60">
                    Management &amp; Sponsorship
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. LIVE REGISTRATION FORM SECTION */}
      <section
        id="register"
        ref={registerSectionRef}
        className="bg-grid-light border-b border-[#171e19]/10 px-4 py-24 sm:px-6"
      >
        <div className="mx-auto max-w-3xl">
          <div className="mb-10 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#171e19]/15 bg-white px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#171e19]">
              <span className="h-2 w-2 rounded-full bg-[#ffe17c] ring-1 ring-[#171e19]" />
              Official Crew Intake
            </div>
            <h2 className="mt-4 font-display text-5xl text-[#171e19] sm:text-7xl">
              MEMBER{' '}
              <span className="relative inline-block px-2">
                <span
                  className="absolute inset-0 -z-0 rotate-[15deg] bg-[#ffe17c]"
                  aria-hidden="true"
                />
                <span className="relative z-10">REGISTRATION</span>
              </span>
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm font-medium text-[#171e19]/70">
              Complete all five sections accurately for competition registration, paddock passes, and trackside medical safety records.
            </p>
          </div>

          {submittedRecord ? (
            /* Confirmation Summary Card */
            <div className="overflow-hidden rounded-2xl border-2 border-[#171e19] bg-white shadow-2xl">
              <div className="border-b border-[#171e19]/10 bg-[#171e19] px-6 py-6 text-white">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#ffe17c] text-[#171e19]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#ffe17c]">
                      Registration Submitted
                    </span>
                    <h3 className="font-display text-3xl text-white">
                      WELCOME TO GEPARD RACING.
                    </h3>
                  </div>
                </div>
                <p className="mt-3 text-sm font-medium text-[#b7c6c2]">
                  Your profile and cropped passport photograph have been saved. Team leads will verify your credentials shortly.
                </p>
              </div>

              <div className="p-6">
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                  {submittedRecord.localPhotoUrl && (
                    <img
                      src={submittedRecord.localPhotoUrl}
                      alt={submittedRecord.full_name}
                      className="h-44 w-36 shrink-0 rounded-xl border-2 border-[#171e19] object-cover shadow-md"
                    />
                  )}

                  <div className="w-full flex-1 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-2xl text-[#171e19]">
                          {submittedRecord.full_name}
                        </h4>
                        <p className="font-mono text-sm font-bold text-[#171e19]/75">
                          {submittedRecord.roll_number}
                        </p>
                      </div>
                      <VerificationBadge status="pending" />
                    </div>

                    <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#171e19]/10 bg-[#f8f9fa] p-4 text-xs sm:grid-cols-2">
                      <div>
                        <span className="text-[#171e19]/50">Year &amp; Dept</span>
                        <p className="font-bold text-[#171e19]">
                          {submittedRecord.year_of_study} ·{' '}
                          {submittedRecord.department}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#171e19]/50">
                          Subsystem &amp; Role
                        </span>
                        <p className="font-bold text-[#171e19]">
                          {submittedRecord.subsystem} ·{' '}
                          {submittedRecord.team_role}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#171e19]/50">Blood Group</span>
                        <div className="mt-0.5">
                          <BloodGroupBadge
                            bloodGroup={submittedRecord.blood_group}
                          />
                        </div>
                      </div>
                      <div>
                        <span className="text-[#171e19]/50">
                          Contact / Emergency
                        </span>
                        <p className="font-mono font-bold text-[#171e19]">
                          {submittedRecord.phone_number} /{' '}
                          {submittedRecord.emergency_contact}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#171e19]/10 pt-5">
                  <p className="text-xs font-medium text-[#171e19]/60">
                    Stored path:{' '}
                    <code className="rounded bg-[#f8f9fa] px-1.5 py-0.5 font-mono text-[#171e19]">
                      {submittedRecord.photo_path}
                    </code>
                  </p>
                  <button
                    type="button"
                    onClick={handleRegisterAnother}
                    className="inline-flex items-center gap-2 rounded-full bg-[#171e19] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#272727]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Submit Another Registration
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {submitError && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-3 rounded-xl border-2 border-rose-600 bg-rose-50 p-4 text-sm text-rose-900 shadow-md"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-bold">Submission Blocked</p>
                    <p className="mt-0.5 font-medium">{submitError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-6">
                {/* Section 1: Team Verification */}
                <section className="card-editorial rounded-2xl border border-[#171e19]/15 bg-white p-6 shadow-sm sm:p-7">
                  <SectionHeader
                    icon={KeyRound}
                    step="01"
                    title="Team Verification"
                    subtitle="Enter the current season passcode provided by your Team Captain or Subsystem Lead."
                  />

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
                        className={`${inputBase} pr-11 font-mono ${
                          errors.access_code ? inputError : inputNormal
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#171e19]/50 hover:text-[#171e19]"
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
                      <p className="mt-1.5 text-xs font-bold text-rose-600">
                        {errors.access_code}
                      </p>
                    )}
                  </div>
                </section>

                {/* Section 2: Personal & Academic Details */}
                <section className="card-editorial rounded-2xl border border-[#171e19]/15 bg-white p-6 shadow-sm sm:p-7">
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
                        className={`${inputBase} ${
                          errors.full_name ? inputError : inputNormal
                        }`}
                      />
                      {errors.full_name && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} font-mono uppercase ${
                          errors.roll_number ? inputError : inputNormal
                        }`}
                      />
                      {errors.roll_number && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} ${
                          errors.year_of_study ? inputError : inputNormal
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
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} ${
                          errors.department ? inputError : inputNormal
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
                          className={`${inputBase} mt-2 ${
                            errors.department ? inputError : inputNormal
                          }`}
                        />
                      )}
                      {errors.department && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} ${
                          errors.blood_group ? inputError : inputNormal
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
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {errors.blood_group}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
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
                        className={`${inputBase} font-mono ${
                          errors.phone_number ? inputError : inputNormal
                        }`}
                      />
                      {errors.phone_number && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {errors.phone_number}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Section 3: Family & Emergency Details */}
                <section className="card-editorial rounded-2xl border border-[#171e19]/15 bg-white p-6 shadow-sm sm:p-7">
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
                        className={`${inputBase} ${
                          errors.father_name ? inputError : inputNormal
                        }`}
                      />
                      {errors.father_name && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} ${
                          errors.mother_name ? inputError : inputNormal
                        }`}
                      />
                      {errors.mother_name && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} font-mono ${
                          errors.emergency_contact ? inputError : inputNormal
                        }`}
                      />
                      {errors.emergency_contact && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} resize-y ${
                          errors.permanent_address ? inputError : inputNormal
                        }`}
                      />
                      {errors.permanent_address && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {errors.permanent_address}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* Section 4: Team Role, Medical & Licenses */}
                <section className="card-editorial rounded-2xl border border-[#171e19]/15 bg-white p-6 shadow-sm sm:p-7">
                  <SectionHeader
                    icon={Wrench}
                    step="04"
                    title="Team Role, Medical & Licenses"
                    subtitle="Specify your subsystem, karting/driving licenses, and any medical conditions."
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <FieldLabel
                        htmlFor="subsystem"
                        label="Subsystem"
                        required
                      />
                      <select
                        id="subsystem"
                        value={form.subsystem}
                        onChange={(e) =>
                          updateField('subsystem', e.target.value)
                        }
                        className={`${inputBase} ${
                          errors.subsystem ? inputError : inputNormal
                        }`}
                      >
                        <option value="">Select subsystem</option>
                        {SUBSYSTEMS.map((sub) => (
                          <option key={sub} value={sub}>
                            {sub}
                          </option>
                        ))}
                      </select>
                      {errors.subsystem && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {errors.subsystem}
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor="team_role"
                        label="Team Role"
                        required
                      />
                      <select
                        id="team_role"
                        value={form.team_role}
                        onChange={(e) =>
                          updateField('team_role', e.target.value)
                        }
                        className={`${inputBase} ${
                          errors.team_role ? inputError : inputNormal
                        }`}
                      >
                        <option value="">Select role</option>
                        {TEAM_ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                      {errors.team_role && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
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
                        className={`${inputBase} font-mono uppercase ${
                          errors.driving_license_no ? inputError : inputNormal
                        }`}
                      />
                      {errors.driving_license_no && (
                        <p className="mt-1 text-xs font-bold text-rose-600">
                          {errors.driving_license_no}
                        </p>
                      )}
                    </div>

                    {isDriverRole && (
                      <div className="flex items-start gap-2.5 rounded-lg border border-[#171e19] bg-[#ffe17c] px-4 py-3 text-xs font-medium text-[#171e19] sm:col-span-2">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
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
                <section className="card-editorial rounded-2xl border border-[#171e19]/15 bg-white p-6 shadow-sm sm:p-7">
                  <SectionHeader
                    icon={Camera}
                    step="05"
                    title="Passport Photo Upload"
                    subtitle="Crop your portrait to standard 3.5 : 4.5 passport dimensions (420×540 px)."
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
                <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-[#171e19] bg-[#171e19] p-6 text-white sm:flex-row">
                  <p className="text-xs font-medium text-[#b7c6c2]">
                    By submitting, you confirm all personal, medical, and emergency information is accurate.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ffe17c] px-8 py-3.5 font-display text-xl text-[#171e19] shadow-lg transition hover:scale-[1.02] hover:bg-[#ffd64f] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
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

      {/* 7. FINAL CTA SECTION (bg-#ffe17c + 10% decorative Anton overlays) */}
      <section className="relative overflow-hidden bg-[#ffe17c] px-4 py-24 text-[#171e19] sm:px-6 sm:py-28">
        {/* Background decorative massive Anton text overlays at 10% opacity */}
        <div
          className="pointer-events-none absolute inset-0 flex select-none flex-col items-center justify-center overflow-hidden opacity-10"
          aria-hidden="true"
        >
          <span className="whitespace-nowrap font-display text-[10rem] leading-[0.8] sm:text-[15rem]">
            GEPARD RACING
          </span>
          <span className="whitespace-nowrap font-display text-[10rem] leading-[0.8] sm:text-[15rem]">
            SEASON 2026
          </span>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <h2 className="font-display text-6xl text-[#171e19] sm:text-8xl">
            READY FOR TECH INSPECTION?
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg font-medium text-[#171e19]/80 sm:text-2xl">
            Lock in your verified crew credential and trackside safety file in under two minutes.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              jumpToRegister(ctaRollInput);
            }}
            className="mx-auto mt-10 flex max-w-xl flex-col items-stretch justify-center gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={ctaRollInput}
              onChange={(e) => setCtaRollInput(e.target.value.toUpperCase())}
              placeholder="ROLL NUMBER (E.G. 22ME041)"
              aria-label="Enter Roll Number"
              className="flex-1 rounded-lg border-2 border-[#171e19] bg-white px-6 py-4 font-mono text-sm font-bold uppercase text-[#171e19] placeholder-[#171e19]/45 outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#171e19] px-8 py-4 font-display text-2xl text-white shadow-xl transition-transform duration-300 hover:scale-105"
            >
              COMPLETE PROFILE
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#b7c6c2]/10 bg-[#171e19] px-4 py-8 text-xs text-[#b7c6c2] sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-2xl text-white">
              GEPARD RACING
            </span>
            <span className="inline-block h-2 w-2 rounded-full bg-[#ffe17c]" />
          </div>
          <p className="font-medium">
            Collegiate Go-Kart Team · Roster &amp; Paddock Safety Portal
          </p>
        </div>
      </footer>
    </div>
  );
}
