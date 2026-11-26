import React from 'react';
import {
  Search,
  Eye,
  FilterX,
  UserCheck,
  Phone,
  Users,
} from 'lucide-react';
import {
  YEARS_OF_STUDY,
  SUBSYSTEMS,
  BLOOD_GROUPS,
  VERIFICATION_STATUSES,
  DUES_FILTER_OPTIONS,
  TOTAL_TEAM_FEE,
  formatINR,
} from '../constants/teamOptions';
import { VerificationBadge, BloodGroupBadge } from './StatusBadge';

function MemberAvatar({ url, name }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className="h-12 w-9 shrink-0 rounded-md border border-[#171e19]/20 bg-[#f8f9fa] object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-md border border-[#171e19]/20 bg-[#171e19] font-mono text-xs font-bold text-[#ffe17c]">
      {initials || '?'}
    </div>
  );
}

function DuesStatusCell({ summary }) {
  const verifiedTotal = summary?.verifiedTotal || 0;
  const pendingCount = summary?.pendingCount || 0;

  let badgeCls =
    'border-[#171e19]/15 bg-[#f8f9fa] text-[#171e19]/65';
  if (verifiedTotal >= TOTAL_TEAM_FEE) {
    badgeCls = 'border-emerald-700 bg-emerald-100 text-emerald-900';
  } else if (verifiedTotal > 0 || pendingCount > 0) {
    badgeCls = 'border-[#171e19] bg-[#ffe17c] text-[#171e19]';
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${badgeCls}`}
      >
        {formatINR(verifiedTotal)} / ₹8,000
      </span>
      {pendingCount > 0 && (
        <span className="font-mono text-[10px] font-bold text-[#171e19]">
          {pendingCount} pending proof{pendingCount > 1 ? 's' : ''}
        </span>
      )}
    </div>
  );
}

export default function MemberTable({
  members,
  signedUrls,
  loading,
  filters,
  onFilterChange,
  onResetFilters,
  onInspect,
}) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.year_of_study ||
      filters.subsystem ||
      filters.blood_group ||
      filters.verification_status ||
      filters.dues_status
  );

  const selectCls =
    'rounded-lg border border-[#171e19]/20 bg-[#f8f9fa] px-3 py-2 text-sm font-medium text-[#171e19] outline-none transition focus:border-[#171e19] focus:bg-white';

  return (
    <div className="overflow-hidden rounded-2xl border border-[#171e19]/15 bg-white shadow-sm">
      {/* Search & Filter Controls */}
      <div className="border-b border-[#171e19]/10 bg-[#f8f9fa] p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#171e19]/45" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder="Search name or roll number..."
              className="w-full rounded-lg border border-[#171e19]/20 bg-white py-2 pl-9 pr-3 text-sm font-medium text-[#171e19] placeholder-[#171e19]/40 outline-none transition focus:border-[#171e19] focus:ring-2 focus:ring-[#ffe17c]"
            />
          </div>

          <select
            value={filters.year_of_study}
            onChange={(e) => onFilterChange('year_of_study', e.target.value)}
            aria-label="Filter by Year"
            className={selectCls}
          >
            <option value="">All Years</option>
            {YEARS_OF_STUDY.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={filters.subsystem}
            onChange={(e) => onFilterChange('subsystem', e.target.value)}
            aria-label="Filter by Subsystem"
            className={selectCls}
          >
            <option value="">All Subsystems</option>
            {SUBSYSTEMS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filters.blood_group}
            onChange={(e) => onFilterChange('blood_group', e.target.value)}
            aria-label="Filter by Blood Group"
            className={selectCls}
          >
            <option value="">All Blood Groups</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>

          <select
            value={filters.verification_status}
            onChange={(e) =>
              onFilterChange('verification_status', e.target.value)
            }
            aria-label="Filter by Status"
            className={selectCls}
          >
            <option value="">All Statuses</option>
            {VERIFICATION_STATUSES.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            value={filters.dues_status}
            onChange={(e) => onFilterChange('dues_status', e.target.value)}
            aria-label="Filter by Dues Status"
            className={selectCls}
          >
            <option value="">All Dues</option>
            {DUES_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#171e19]/65">
          <span>
            Showing <strong className="text-[#171e19]">{members.length}</strong>{' '}
            {members.length === 1 ? 'member' : 'members'}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 rounded-full bg-[#ffe17c] px-3 py-1 text-xs font-bold text-[#171e19] ring-1 ring-[#171e19]/20 hover:bg-[#ffd64f]"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading ? (
        <div className="space-y-3 p-5">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-xl bg-[#171e19]/10"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#171e19] text-[#ffe17c]">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="font-display text-2xl text-[#171e19]">
            NO MATCHING TEAM MEMBERS
          </h3>
          <p className="mt-1 max-w-sm text-xs font-medium text-[#171e19]/60">
            {hasActiveFilters
              ? 'Try adjusting or clearing your search and filter criteria.'
              : 'New student registrations submitted via the onboarding form will appear here.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#171e19]/15 bg-[#171e19] text-[11px] font-bold uppercase tracking-wider text-[#b7c6c2]">
                  <th className="px-4 py-3.5">Photo</th>
                  <th className="px-4 py-3.5">Name &amp; Roll No</th>
                  <th className="px-4 py-3.5">Year &amp; Dept</th>
                  <th className="px-4 py-3.5">Subsystem &amp; Role</th>
                  <th className="px-4 py-3.5">Blood</th>
                  <th className="px-4 py-3.5">Phone</th>
                  <th className="px-4 py-3.5">Dues Status</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171e19]/10">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => onInspect(member)}
                    className="cursor-pointer transition duration-150 hover:bg-[#ffe17c]/15"
                  >
                    <td className="px-4 py-3">
                      <MemberAvatar
                        url={signedUrls[member.photo_path]}
                        name={member.full_name}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#171e19]">
                        {member.full_name}
                      </div>
                      <div className="font-mono text-xs font-bold text-[#171e19]/65">
                        {member.roll_number}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#171e19]">
                        {member.year_of_study}
                      </div>
                      <div className="max-w-[160px] truncate text-xs text-[#171e19]/60">
                        {member.department}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#171e19]">
                        {member.subsystem}
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-[#171e19]/60">
                        <UserCheck className="h-3 w-3" />
                        {member.team_role}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <BloodGroupBadge bloodGroup={member.blood_group} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#171e19]">
                      {member.phone_number}
                    </td>
                    <td className="px-4 py-3">
                      <DuesStatusCell summary={member.duesSummary} />
                    </td>
                    <td className="px-4 py-3">
                      <VerificationBadge status={member.verification_status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspect(member);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#171e19]/20 bg-[#f8f9fa] px-3.5 py-1.5 text-xs font-bold text-[#171e19] transition hover:border-[#171e19] hover:bg-[#ffe17c]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect / Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-[#171e19]/10 md:hidden">
            {members.map((member) => (
              <div
                key={member.id}
                onClick={() => onInspect(member)}
                className="flex items-start gap-3.5 p-4 transition active:bg-[#ffe17c]/20"
              >
                <MemberAvatar
                  url={signedUrls[member.photo_path]}
                  name={member.full_name}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="truncate font-bold text-[#171e19]">
                        {member.full_name}
                      </p>
                      <p className="font-mono text-xs font-bold text-[#171e19]/65">
                        {member.roll_number}
                      </p>
                    </div>
                    <BloodGroupBadge bloodGroup={member.blood_group} />
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-[#171e19]">
                    {member.subsystem} · {member.team_role}
                  </p>
                  <p className="text-xs text-[#171e19]/60">
                    {member.year_of_study} · {member.department}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VerificationBadge status={member.verification_status} />
                      <DuesStatusCell summary={member.duesSummary} />
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-[#171e19]/75">
                      <Phone className="h-3 w-3" />
                      {member.phone_number}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
