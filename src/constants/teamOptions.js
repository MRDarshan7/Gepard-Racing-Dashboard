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

export const SUBSYSTEMS = [
  'Chassis',
  'Powertrain',
  'Steering',
  'Brakes',
  'Suspension',
  'Electronics & DAQ',
  'Management & Sponsorship',
];

export const TEAM_ROLES = [
  'Crew',
  'Subsystem Lead',
  'Driver',
  'Co-Driver',
];

export const TSHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const VERIFICATION_STATUSES = [
  { value: 'pending', label: 'Pending Review' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
];

export const DRIVER_ROLES = ['Driver', 'Co-Driver'];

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
