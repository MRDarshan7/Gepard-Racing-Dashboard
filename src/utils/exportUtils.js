import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { supabase, PHOTO_BUCKET } from '../lib/supabaseClient';
import { computeMemberDuesSummary } from '../constants/teamOptions';

function formatDueExportCell(installment) {
  if (!installment || installment.status === 'unpaid') return 'UNPAID';
  const statusTag = installment.status.toUpperCase();
  const mode = installment.record?.payment_mode || 'UPI';
  const ref = installment.record?.transaction_id;
  return ref ? `${statusTag} (${mode}: ${ref})` : `${statusTag} (${mode})`;
}

/**
 * Exports an array of team_members rows into a formatted .xlsx workbook.
 */
export function exportMembersToExcel(members, scopeLabel = 'Filtered') {
  const rows = members.map((m, idx) => {
    const duesSummary =
      m.duesSummary || computeMemberDuesSummary(m.duePayments || []);
    const due1 = duesSummary.installments.find((i) => i.number === 1);
    const due2 = duesSummary.installments.find((i) => i.number === 2);
    const due3 = duesSummary.installments.find((i) => i.number === 3);

    return {
      'S.No': idx + 1,
      'Full Name': m.full_name || '',
      'Roll Number': m.roll_number || '',
      Email: m.email || '',
      'Year of Study': m.year_of_study || '',
      Department: m.department || '',
      'Residence Type': m.residence_type || '',
      Subsystem: m.subsystem || '',
      'Team Role': m.team_role || '',
      'Blood Group': m.blood_group || '',
      'Phone Number': m.phone_number || '',
      'Emergency Contact': m.emergency_contact || '',
      "Father's Name": m.father_name || '',
      "Mother's Name": m.mother_name || '',
      'Permanent Address': m.permanent_address || '',
      'T-Shirt Size': m.tshirt_size || '',
      'Driving License No': m.driving_license_no || '',
      'FMSCI License No': m.fmsci_license_no || '',
      'Medical Notes / Allergies': m.medical_notes || 'None',
      'Verification Status': (m.verification_status || 'pending').toUpperCase(),
      'Due 1 (₹4,000)': formatDueExportCell(due1),
      'Due 2 (₹3,000)': formatDueExportCell(due2),
      'Due 3 (₹3,000)': formatDueExportCell(due3),
      'Total Verified Paid (₹)': duesSummary.verifiedTotal,
      'Balance Due (₹)': duesSummary.balanceDue,
      'Admin Notes': m.admin_notes || '',
      'Photo File': m.photo_path || '',
      'Registered At': m.created_at
        ? new Date(m.created_at).toLocaleString('en-IN')
        : '',
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet['!cols'] = [
    { wch: 6 },  // S.No
    { wch: 22 }, // Full Name
    { wch: 15 }, // Roll Number
    { wch: 28 }, // Email
    { wch: 12 }, // Year
    { wch: 24 }, // Dept
    { wch: 15 }, // Residence Type
    { wch: 22 }, // Subsystem
    { wch: 16 }, // Role
    { wch: 12 }, // Blood
    { wch: 14 }, // Phone
    { wch: 16 }, // Emergency
    { wch: 20 }, // Father
    { wch: 20 }, // Mother
    { wch: 36 }, // Address
    { wch: 12 }, // T-Shirt
    { wch: 18 }, // DL
    { wch: 18 }, // FMSCI
    { wch: 26 }, // Medical
    { wch: 16 }, // Status
    { wch: 24 }, // Due 1
    { wch: 24 }, // Due 2
    { wch: 24 }, // Due 3
    { wch: 20 }, // Total Verified Paid
    { wch: 16 }, // Balance Due
    { wch: 24 }, // Admin Notes
    { wch: 28 }, // Photo
    { wch: 20 }, // Registered At
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Gepard Roster');

  const dateTag = new Date().toISOString().slice(0, 10);
  const safeScope = scopeLabel.replace(/[^a-zA-Z0-9]+/g, '_');
  XLSX.writeFile(workbook, `Gepard_Racing_Roster_${safeScope}_${dateTag}.xlsx`);
}

/**
 * Downloads photos from private Supabase bucket and packages them into Gepard_Racing_Passport_Photos.zip
 */
export async function downloadMemberPhotosZip(members, onProgress) {
  const zip = new JSZip();
  const folder = zip.folder('Gepard_Racing_Passport_Photos');
  const validMembers = members.filter((m) => Boolean(m.photo_path));

  let downloaded = 0;
  const failed = [];

  for (let i = 0; i < validMembers.length; i++) {
    const member = validMembers[i];
    if (onProgress) {
      onProgress({
        current: i + 1,
        total: validMembers.length,
        currentName: member.full_name,
      });
    }

    try {
      const { data, error } = await supabase.storage
        .from(PHOTO_BUCKET)
        .download(member.photo_path);

      if (error || !data) {
        failed.push({
          roll_number: member.roll_number,
          full_name: member.full_name,
          reason: error?.message || 'File not found',
        });
        continue;
      }

      const cleanRoll = (member.roll_number || 'UNKNOWN').trim().toUpperCase();
      const cleanName = (member.full_name || 'Member')
        .trim()
        .replace(/[\\/:*?"<>|]/g, '')
        .replace(/\s+/g, '_');

      const filename = `${cleanRoll}_${cleanName}.jpg`;
      folder.file(filename, data);
      downloaded++;
    } catch (err) {
      failed.push({
        roll_number: member.roll_number,
        full_name: member.full_name,
        reason: err?.message || 'Download error',
      });
    }
  }

  if (downloaded > 0) {
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    saveAs(zipBlob, 'Gepard_Racing_Passport_Photos.zip');
  }

  return {
    total: validMembers.length,
    downloaded,
    failed,
  };
}
