import React, { useState } from 'react';
import {
  Search,
  Eye,
  FilterX,
  SlidersHorizontal,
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
        className="h-12 w-9 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover"
        loading="lazy"
      />
    );
  }

  return (
    <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 font-mono text-xs font-bold text-slate-600">
      {initials || '?'}
    </div>
  );
}

function DuesStatusCell({ summary }) {
  const verifiedTotal = summary?.verifiedTotal || 0;
  const pendingCount = summary?.pendingCount || 0;

  let badgeCls = 'border-slate-200 bg-slate-100 text-slate-600';
  if (verifiedTotal >= TOTAL_TEAM_FEE) {
    badgeCls = 'border-emerald-200 bg-emerald-50 text-emerald-700';
  } else if (verifiedTotal > 0 || pendingCount > 0) {
    badgeCls = 'border-amber-200 bg-amber-50 text-amber-800';
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badgeCls}`}
      >
        {formatINR(verifiedTotal)} / ₹8,000
      </span>
      {pendingCount > 0 && (
        <span className="font-mono text-[10px] font-semibold text-amber-700">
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
    'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE] sm:text-sm';

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Progressive Filter Bar */}
      <div className="border-b border-slate-200 bg-[#FAFAFA] p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Primary Search */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
              placeholder="Search by full name or roll number..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm font-medium text-[#111111] placeholder-slate-400 outline-none transition-all duration-300 ease-out focus:border-[#E63214] focus:ring-2 focus:ring-[#FBD5CE]"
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
                  ? 'border-[#111111] bg-[#111111] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#111111]'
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
            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-slate-300 hover:text-[#111111] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FilterX className="h-3.5 w-3.5" />
                Clear All
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
          <span>
            Showing <strong className="text-[#111111]">{members.length}</strong>{' '}
            {members.length === 1 ? 'member' : 'members'}
          </span>
          {hasActiveFilters && !filtersExpanded && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 underline underline-offset-4 hover:text-[#111111]"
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
              className="h-16 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      ) : members.length === 0 ? (
        /* Empty State */
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="font-display text-2xl text-[#111111]">
            NO MATCHING TEAM MEMBERS
          </h3>
          <p className="mt-1 max-w-sm text-xs font-medium text-slate-500">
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
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-4 py-3.5">Academic</th>
                  <th className="px-4 py-3.5">Team &amp; Role</th>
                  <th className="px-4 py-3.5">Blood</th>
                  <th className="px-4 py-3.5">Dues</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member) => (
                  <tr
                    key={member.id}
                    onClick={() => onInspect(member)}
                    className="group cursor-pointer transition-colors duration-150 hover:bg-slate-50/90"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <MemberAvatar
                          url={signedUrls[member.photo_path]}
                          name={member.full_name}
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#111111]">
                            {member.full_name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              {member.roll_number}
                            </span>
                            <span>·</span>
                            <span>{member.phone_number}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">
                        {member.year_of_study}
                      </div>
                      <div className="max-w-[180px] truncate text-xs text-slate-500">
                        {member.department}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-800">
                        {member.subsystem}
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs text-slate-500">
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
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition-all duration-300 ease-out hover:border-[#E63214] hover:bg-[#FEF3F1] hover:text-[#E63214] active:scale-95"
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
          <div className="divide-y divide-slate-100 md:hidden">
            {members.map((member) => (
              <div
                key={member.id}
                onClick={() => onInspect(member)}
                className="flex items-start gap-3.5 p-4 transition active:bg-slate-50"
              >
                <MemberAvatar
                  url={signedUrls[member.photo_path]}
                  name={member.full_name}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="truncate font-bold text-[#111111]">
                        {member.full_name}
                      </p>
                      <p className="font-mono text-xs font-semibold text-slate-600">
                        {member.roll_number}
                      </p>
                    </div>
                    <BloodGroupBadge bloodGroup={member.blood_group} />
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-slate-700">
                    {member.subsystem} · {member.team_role}
                  </p>
                  <p className="text-xs text-slate-500">
                    {member.year_of_study} · {member.department}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <VerificationBadge status={member.verification_status} />
                      <DuesStatusCell summary={member.duesSummary} />
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-600">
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
