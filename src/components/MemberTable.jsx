import React, { useState } from 'react';
import {
  Search,
  Eye,
  FilterX,
  SlidersHorizontal,
  UserCheck,
  Phone,
  Users,
  Mail,
} from 'lucide-react';
import {
  YEARS_OF_STUDY,
  SUBSYSTEMS,
  LEGACY_SUBSYSTEMS,
  FIRST_YEAR_ASSIGNMENT,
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
        className="h-12 w-9 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover dark:border-slate-700 dark:bg-[#1B1F27]"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 font-mono text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-300">
      {initials || '?'}
    </div>
  );
}

function DuesStatusCell({ summary }) {
  const verifiedTotal = summary?.verifiedTotal || 0;
  const pendingCount = summary?.pendingCount || 0;

  let badgeCls =
    'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-300';
  if (verifiedTotal >= TOTAL_TEAM_FEE) {
    badgeCls =
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300';
  } else if (verifiedTotal > 0 || pendingCount > 0) {
    badgeCls =
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300';
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badgeCls}`}
      >
        {formatINR(verifiedTotal)} / ₹10,000
      </span>
      {pendingCount > 0 && (
        <span className="font-mono text-[10px] font-semibold text-amber-700 dark:text-amber-400">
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
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const secondaryFilterCount = [
    filters.year_of_study,
    filters.subsystem,
    filters.blood_group,
  ].filter(Boolean).length;

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.verification_status ||
      filters.dues_status ||
      secondaryFilterCount > 0
  );

  const selectCls =
    'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE] sm:text-sm dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-200 dark:focus:ring-[#E63214]/25';

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-colors duration-300 dark:border-slate-800 dark:bg-[#14171D]">
      {/* Progressive Filter Bar */}
      <div className="border-b border-slate-200 bg-[#FAFAFA] p-4 sm:p-5 dark:border-slate-800 dark:bg-[#1B1F27]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Primary Search */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder="Search by name, roll number, or Gmail..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm font-medium text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE] dark:border-slate-700 dark:bg-[#0F1217] dark:text-white dark:placeholder-slate-500 dark:focus:ring-[#E63214]/25"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={filters.verification_status}
              onChange={(e) =>
                onFilterChange('verification_status', e.target.value)
              }
              aria-label="Filter by Verification Status"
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

            <button
              type="button"
              onClick={() => setFiltersExpanded((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                filtersExpanded || secondaryFilterCount > 0
                  ? 'border-[#111111] bg-[#111111] text-white dark:border-[#E63214] dark:bg-[#E63214]'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-200 dark:hover:border-slate-500'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {secondaryFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E63214] px-1.5 font-mono text-[11px] font-bold text-white">
                  {secondaryFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Secondary Filters */}
        <div
          className={`grid transition-all duration-300 ease-out ${
            filtersExpanded
              ? 'mt-3 grid-rows-[1fr] opacity-100'
              : 'pointer-events-none grid-rows-[0fr] opacity-0'
          }`}
          aria-hidden={!filtersExpanded}
        >
          <div className="overflow-hidden">
            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4 dark:border-slate-800">
              <select
                value={filters.year_of_study}
                onChange={(e) => onFilterChange('year_of_study', e.target.value)}
                aria-label="Filter by Year"
                tabIndex={filtersExpanded ? 0 : -1}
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
                tabIndex={filtersExpanded ? 0 : -1}
                className={selectCls}
              >
                <option value="">All Subsystems</option>
                <option value={FIRST_YEAR_ASSIGNMENT}>
                  {FIRST_YEAR_ASSIGNMENT}
                </option>
                {SUBSYSTEMS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {LEGACY_SUBSYSTEMS.map((legacy) => (
                  <option key={legacy} value={legacy}>
                    {legacy} (Legacy)
                  </option>
                ))}
              </select>

              <select
                value={filters.blood_group}
                onChange={(e) => onFilterChange('blood_group', e.target.value)}
                aria-label="Filter by Blood Group"
                tabIndex={filtersExpanded ? 0 : -1}
                className={selectCls}
              >
                <option value="">All Blood Groups</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onResetFilters}
                disabled={!hasActiveFilters}
                tabIndex={filtersExpanded ? 0 : -1}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white"
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>
            Showing{' '}
            <strong className="text-[#111111] dark:text-white">
              {members.length}
            </strong>{' '}
            {members.length === 1 ? 'member' : 'members'}
          </span>
          {hasActiveFilters && !filtersExpanded && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 underline underline-offset-4 hover:text-[#111111] dark:text-slate-300 dark:hover:text-white"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear filters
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
              className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-[#1B1F27]"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-[#1B1F27] dark:text-slate-300">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="font-display text-2xl text-[#111111] dark:text-white">
            NO MATCHING TEAM MEMBERS
          </h3>
          <p className="mt-1 max-w-sm text-xs font-medium text-slate-500 dark:text-slate-400">
            {hasActiveFilters
              ? 'Try adjusting or clearing your search and filter criteria.'
              : 'New student registrations submitted via the onboarding form will appear here.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop 7-Column Airier Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#1B1F27] dark:text-slate-400">
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Academic</th>
                  <th className="px-4 py-3.5">Team &amp; Role</th>
                  <th className="px-4 py-3.5">Blood</th>
                  <th className="px-4 py-3.5">Dues</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => onInspect(member)}
                    className="group cursor-pointer transition-colors duration-150 hover:bg-slate-50/90 dark:hover:bg-[#1B1F27]/80"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <MemberAvatar
                          url={signedUrls[member.photo_path]}
                          name={member.full_name}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#111111] dark:text-white">
                            {member.full_name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-700 dark:text-slate-300">
                              {member.roll_number}
                            </span>
                            <span>·</span>
                            <span>{member.phone_number}</span>
                          </div>
                          <div
                            title={member.email || ''}
                            className="mt-0.5 flex max-w-[230px] items-center gap-1 text-xs text-slate-500 dark:text-slate-400"
                          >
                            <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="truncate font-mono">
                              {member.email || '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {member.year_of_study}
                      </div>
                      <div className="max-w-[180px] truncate text-xs text-slate-500 dark:text-slate-400">
                        {member.department}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {member.subsystem}
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <UserCheck className="h-3 w-3 text-slate-400" />
                        {member.team_role}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <BloodGroupBadge bloodGroup={member.blood_group} />
                    </td>
                    <td className="px-4 py-4">
                      <DuesStatusCell summary={member.duesSummary} />
                    </td>
                    <td className="px-4 py-4">
                      <VerificationBadge status={member.verification_status} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspect(member);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition-all duration-300 ease-out hover:border-[#E63214] hover:bg-[#FEF3F1] hover:text-[#E63214] active:scale-95 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-200 dark:hover:border-[#E63214] dark:hover:bg-[#E63214]/15 dark:hover:text-[#FF6B52]"
                      >
                        <Eye className="h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-0.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {members.map((member) => (
              <div
                key={member.id}
                onClick={() => onInspect(member)}
                className="flex items-start gap-3.5 p-4 transition active:bg-slate-50 dark:active:bg-[#1B1F27]"
              >
                <MemberAvatar
                  url={signedUrls[member.photo_path]}
                  name={member.full_name}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#111111] dark:text-white">
                        {member.full_name}
                      </p>
                      <p className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {member.roll_number}
                      </p>
                      <p
                        title={member.email || ''}
                        className="mt-0.5 flex items-center gap-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400"
                      >
                        <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{member.email || '—'}</span>
                      </p>
                    </div>
                    <BloodGroupBadge bloodGroup={member.blood_group} />
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {member.subsystem} · {member.team_role}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {member.year_of_study} · {member.department}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VerificationBadge status={member.verification_status} />
                      <DuesStatusCell summary={member.duesSummary} />
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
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
