export const YEARS_OF_STUDY = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
];

export const BLOOD_GROUPS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
];

export const FIRST_YEAR_ASSIGNMENT = 'Assigned by Captain';

export const SUBSYSTEMS = [
  'Chassis',
  'Powertrain',
  'Steering',
  'Brakes',
  'Suspension',
  'Electrical',
  'Statics',
];

export const LEGACY_SUBSYSTEMS = [
  'Electronics & DAQ',
  'Management & Sponsorship',
];

export const RESIDENCE_TYPES = ['Hosteller', 'Day Scholar'];

export const TEAM_ROLES = [
  'Team Principal',
  'Team Manager',
  'Captain',
  'Vice Captain',
  'Subsystem Lead',
  'Driver',
  'Crew',
];

export const TSHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const VERIFICATION_STATUSES = [
  { value: 'pending', label: 'Pending Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
];

export const DRIVER_ROLES = ['Driver'];

export const DEPARTMENTS = [
  'Mechanical Engineering',
  'Automobile Engineering',
  'Mechatronics Engineering',
  'Electrical Engineering',
  'Electronics & Communication',
  'Computer Science & Engineering',
  'Information Technology',
  'Civil Engineering',
  'Aerospace Engineering',
  'Other',
];

export const TOTAL_TEAM_FEE = 10000;

export const INSTALLMENT_SCHEDULE = [
  { number: 1, amount: 4000, label: 'Installment 1' },
  { number: 2, amount: 3000, label: 'Installment 2' },
  { number: 3, amount: 3000, label: 'Installment 3' },
];

export const DUES_FILTER_OPTIONS = [
  { value: 'paid', label: 'Fully Paid (₹10,000)' },
  { value: 'partial_pending', label: 'Partial / Pending Proof' },
  { value: 'unpaid', label: 'Unpaid (₹0)' },
];

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

/**
 * Builds storage screenshot_path: ${roll_number}_DUE${installment_number}_${timestamp}.${ext}
 */
export function buildPaymentProofFilename(
  rollNumber,
  installmentNumber,
  originalName = 'proof.jpg'
) {
  const cleanRoll = (rollNumber || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const rawExt = (originalName.split('.').pop() || 'jpg').toLowerCase();
  const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt)
    ? rawExt
    : 'jpg';
  return `${cleanRoll}_DUE${installmentNumber}_${Date.now()}.${safeExt}`;
}

/**
 * Computes normalized 3-installment summary for a member from due_payments rows.
 */
export function computeMemberDuesSummary(duesRows = []) {
  const rows = Array.isArray(duesRows) ? duesRows : [];

  const installments = INSTALLMENT_SCHEDULE.map((slot) => {
    const matched = rows.find(
      (r) =>
        Number(r?.installment_number) === slot.number &&
        (r?.id || ['pending', 'verified', 'rejected'].includes(r?.status))
    );

    return {
      number: slot.number,
      label: slot.label,
      amount: Number(matched?.amount) || slot.amount,
      status: matched?.status || 'unpaid',
      record: matched || null,
    };
  });

  const verifiedTotal = installments.reduce(
    (sum, item) => (item.status === 'verified' ? sum + item.amount : sum),
    0
  );
  const pendingCount = installments.filter(
    (item) => item.status === 'pending'
  ).length;
  const rejectedCount = installments.filter(
    (item) => item.status === 'rejected'
  ).length;
  const balanceDue = Math.max(0, TOTAL_TEAM_FEE - verifiedTotal);

  let duesCategory = 'unpaid';
  if (verifiedTotal >= TOTAL_TEAM_FEE) {
    duesCategory = 'paid';
  } else if (verifiedTotal > 0 || pendingCount > 0) {
    duesCategory = 'partial_pending';
  }

  return {
    installments,
    verifiedTotal,
    pendingCount,
    rejectedCount,
    balanceDue,
    duesCategory,
  };
}

/**
 * Sanitizes a full name for safe use in storage paths and exported ZIP filenames.
 */
export function sanitizeName(name = '') {
  return name
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Builds storage photo_path: ${roll_number}_${sanitized_full_name}_${4_digit_timestamp}.jpg
 */
export function buildPhotoFilename(rollNumber, fullName) {
  const cleanRoll = (rollNumber || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const cleanName = sanitizeName(fullName) || 'MEMBER';
  const ts4 = String(Date.now()).slice(-4);
  return `${cleanRoll}_${cleanName}_${ts4}.jpg`;
}
