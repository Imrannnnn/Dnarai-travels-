import { useState, useEffect, useMemo, useCallback } from 'react'
import * as Lucide from 'lucide-react'
import clsx from 'clsx'
import { fetchDutyAnalytics } from '../../data/api'
import { isSuperAdminUser } from '../../utils/superAdmin'

const MONTHS = [
  { value: 'all', label: 'Entire Year' },
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

export default function DutyProductivityAnalytics({
  staffMembers = [],
  defaultStaffId = '',
  isStaffSelfView = false,
  onClose,
}) {
  const currentYear = new Date().getFullYear().toString()
  const currentMonth = (new Date().getMonth() + 1).toString()

  const [selectedYear, setSelectedYear] = useState(currentYear)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [selectedStaffId, setSelectedStaffId] = useState(defaultStaffId)
  const [loading, setLoading] = useState(true)
  const [analyticsData, setAnalyticsData] = useState(null)
  const [selectedStaffDetail, setSelectedStaffDetail] = useState(null)

  // Generate Year options (current year +/- 2 years)
  const yearOptions = useMemo(() => {
    const y = parseInt(currentYear, 10)
    return [y - 1, y, y + 1].map(String)
  }, [currentYear])

  const loadAnalytics = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchDutyAnalytics({
        year: selectedYear,
        month: selectedMonth,
        staffId: isStaffSelfView ? undefined : selectedStaffId,
      })
      if (res?.ok) {
        setAnalyticsData(res)
      }
    } catch (err) {
      console.error('Failed to load duty productivity analytics:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedYear, selectedMonth, selectedStaffId, isStaffSelfView])

  useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const summary = analyticsData?.periodSummary || {
    totalAssigned: 0,
    completed: 0,
    inProgress: 0,
    pending: 0,
    overdue: 0,
    onTimeCompleted: 0,
    totalChecklistItems: 0,
    completedChecklistItems: 0,
    completionRate: 0,
    onTimeRate: 0,
    checklistRate: 0,
    productivityScore: 0,
    tier: 'Not Evaluated',
    badgeColor: 'slate',
  }

  const monthlyTrends = analyticsData?.monthlyTrends || []
  const staffList = analyticsData?.staffProductivity || []
  const topPerformer = analyticsData?.topPerformer

  // Helper for max assignments in monthly trends to scale chart bars
  const maxMonthlyAssigned = useMemo(() => {
    const max = Math.max(...monthlyTrends.map((m) => m.totalAssigned || 0), 1)
    return max < 5 ? 5 : max
  }, [monthlyTrends])

  // Tier Badge Color Map
  const getTierBadge = (tier, badgeColor) => {
    switch (badgeColor) {
      case 'emerald':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
      case 'ocean':
        return 'bg-sky-100 text-sky-800 dark:bg-sky-950/80 dark:text-sky-300 border-sky-300 dark:border-sky-800'
      case 'blue':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border-blue-300 dark:border-blue-800'
      case 'amber':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-800'
      case 'rose':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border-rose-300 dark:border-rose-800'
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700'
    }
  }

  return (
    <div className="space-y-6">
      {/* HEADER & FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-ocean-50 dark:bg-ocean-950/60 border border-ocean-200 dark:border-ocean-900 text-ocean-700 dark:text-ocean-300 text-[11px] font-black uppercase tracking-wider">
              <Lucide.TrendingUp size={13} className="text-ocean-600 dark:text-ocean-400" />
              <span>Operational Performance Intelligence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {isStaffSelfView ? 'My Task Productivity & Completion' : 'Staff Productivity & Task Analytics'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evaluates staff performance based on task completion, checklist thoroughness, and deadline punctuality by month and year.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadAnalytics}
              disabled={loading}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              title="Refresh Analytics"
            >
              <Lucide.RotateCw size={16} className={clsx(loading && 'animate-spin text-ocean-600')} />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Close View
              </button>
            )}
          </div>
        </div>

        {/* Filter Selectors: Year, Month, Staff */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Year Filter */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
              Select Year:
            </label>
            <div className="relative">
              <Lucide.Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-ocean-500/20"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Month Filter */}
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
              Select Month:
            </label>
            <div className="relative">
              <Lucide.CalendarDays size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-ocean-500/20"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Staff Filter (Admin only) */}
          {!isStaffSelfView ? (
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1.5">
                Staff Filter:
              </label>
              <div className="relative">
                <Lucide.User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-ocean-500/20"
                >
                  <option value="">All Staff Members</option>
                  {staffMembers
                    .filter((s) => !isSuperAdminUser(s))
                    .map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name || s.email.split('@')[0]}
                      </option>
                    ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="flex items-end">
              <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 w-full flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span>Personal Performance View</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* EXECUTIVE KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Productivity Score Card */}
        <div className="bg-gradient-to-br from-slate-900 to-ocean-950 rounded-3xl p-5 text-white border border-slate-800 shadow-md relative overflow-hidden col-span-2 sm:col-span-1">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
              Productivity Score
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-white">
                {summary.productivityScore}%
              </span>
              <span className={clsx('px-2.5 py-0.5 rounded-full text-[10px] font-black border', getTierBadge(summary.tier, summary.badgeColor))}>
                {summary.tier}
              </span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-gradient-to-r from-ocean-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${summary.productivityScore}%` }}
              />
            </div>

            <p className="text-[10px] text-slate-300 pt-1">
              Weighted by task completion (60%), checklist items (25%), & punctuality (15%).
            </p>
          </div>
        </div>

        {/* Total Tasks Assigned & Completed */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
            Tasks Completion Rate
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {summary.completionRate}%
            </span>
            <span className="text-xs font-bold text-slate-400">
              ({summary.completed}/{summary.totalAssigned})
            </span>
          </div>
          <div className="flex items-center gap-2 pt-2 text-[11px] font-semibold text-slate-500">
            <span className="text-emerald-600 font-bold">✓ {summary.completed} done</span>
            <span>•</span>
            <span className="text-amber-600 font-bold">{summary.pending + summary.inProgress} active</span>
          </div>
        </div>

        {/* Punctuality / On-Time Rate */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
            Deadline Punctuality
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {summary.onTimeRate}%
            </span>
            <span className="text-xs font-bold text-slate-400">on-time</span>
          </div>
          <div className="flex items-center gap-2 pt-2 text-[11px] font-semibold text-slate-500">
            <span className="text-rose-500 font-bold">⚠️ {summary.overdue} overdue</span>
            <span>•</span>
            <span>{summary.onTimeCompleted} on schedule</span>
          </div>
        </div>

        {/* Checklist Item Diligence */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
            Checklist Diligence
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-ocean-600 dark:text-ocean-400">
              {summary.checklistRate}%
            </span>
            <span className="text-xs font-bold text-slate-400">
              ({summary.completedChecklistItems}/{summary.totalChecklistItems})
            </span>
          </div>
          <p className="text-[10px] text-slate-400 pt-2">
            {summary.totalChecklistItems} individual sub-checks verified across duties.
          </p>
        </div>
      </div>

      {/* TOP PERFORMER SPOTLIGHT (if available and viewing all staff) */}
      {!isStaffSelfView && topPerformer && (
        <div className="bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-ocean-500/10 border border-amber-300/40 dark:border-amber-700/40 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center font-black shrink-0 border border-amber-400/30">
              <Lucide.Award size={26} />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-300 block">
                Top Performing Staff of the Period
              </span>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                {topPerformer.name} ({topPerformer.email})
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Completed {topPerformer.completed} of {topPerformer.totalAssigned} assigned tasks ({topPerformer.completionRate}% completion rate)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-center">
            <div className="text-right">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400 block">
                Productivity
              </span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {topPerformer.productivityScore}%
              </span>
            </div>
            <span className={clsx('px-3 py-1 rounded-full text-xs font-black border uppercase', getTierBadge(topPerformer.tier, topPerformer.badgeColor))}>
              {topPerformer.tier}
            </span>
          </div>
        </div>
      )}

      {/* 12-MONTH PRODUCTIVITY & COMPLETION TREND CHART */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
              <Lucide.BarChart3 size={16} className="text-ocean-600" />
              <span>{selectedYear} Monthly Task Completion & Volume Breakdown</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Track how staff tasks are completed vs overdue across all 12 months
            </p>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 text-[11px] font-bold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500"></span>
              <span>Completed</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-rose-400"></span>
              <span>Overdue</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-slate-700"></span>
              <span>Total Assigned</span>
            </span>
          </div>
        </div>

        {/* Visual Bar Grid */}
        <div className="pt-4 grid grid-cols-6 sm:grid-cols-12 gap-2 sm:gap-3 items-end h-48">
          {monthlyTrends.map((m) => {
            const isTargetMonth = selectedMonth !== 'all' && parseInt(selectedMonth, 10) === m.month
            const totalH = Math.round(((m.totalAssigned || 0) / maxMonthlyAssigned) * 100)
            const completedH = Math.round(((m.completed || 0) / maxMonthlyAssigned) * 100)
            const overdueH = Math.round(((m.overdue || 0) / maxMonthlyAssigned) * 100)

            return (
              <div
                key={m.month}
                onClick={() => setSelectedMonth(String(m.month))}
                className={clsx(
                  'flex flex-col items-center h-full justify-end cursor-pointer group rounded-xl p-1 transition-all',
                  isTargetMonth
                    ? 'bg-ocean-50/80 dark:bg-ocean-950/40 ring-2 ring-ocean-500'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                )}
                title={`${m.monthName} ${selectedYear}: ${m.completed}/${m.totalAssigned} Completed (${m.completionRate}%)`}
              >
                {/* Rate label on top of bar */}
                <span className="text-[9px] font-black text-slate-400 group-hover:text-ocean-600 mb-1">
                  {m.totalAssigned > 0 ? `${m.completionRate}%` : '—'}
                </span>

                {/* Compound Stacked / Multi Bars Container */}
                <div className="w-full max-w-[28px] h-32 flex items-end gap-0.5 justify-center">
                  {/* Total Bar (Background) */}
                  <div
                    className="w-2.5 rounded-t-md bg-slate-200 dark:bg-slate-700 transition-all"
                    style={{ height: `${Math.max(totalH, 4)}%` }}
                  />
                  {/* Completed Bar (Emerald) */}
                  <div
                    className="w-2.5 rounded-t-md bg-emerald-500 transition-all"
                    style={{ height: `${Math.max(completedH, 4)}%` }}
                  />
                  {/* Overdue Bar (Rose) */}
                  {m.overdue > 0 && (
                    <div
                      className="w-2.5 rounded-t-md bg-rose-400 transition-all"
                      style={{ height: `${Math.max(overdueH, 4)}%` }}
                    />
                  )}
                </div>

                {/* Month Name */}
                <span
                  className={clsx(
                    'text-[10px] font-black uppercase mt-2 tracking-wider',
                    isTargetMonth ? 'text-ocean-600 dark:text-ocean-400' : 'text-slate-500'
                  )}
                >
                  {m.monthName}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* STAFF PRODUCTIVITY LEADERBOARD TABLE */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Lucide.Users size={18} className="text-ocean-600" />
            <h3 className="text-sm font-black uppercase tracking-wide text-slate-900 dark:text-white">
              {isStaffSelfView ? 'My Performance Record' : 'Staff Productivity Roster & Completion Record'}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
              {staffList.length} Staff Evaluated
            </span>
          </div>

          <span className="text-xs text-slate-400 font-semibold">
            Period: {selectedMonth === 'all' ? `Entire Year ${selectedYear}` : `${MONTHS.find(m => m.value === selectedMonth)?.label} ${selectedYear}`}
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-2">
            <Lucide.Loader2 size={24} className="animate-spin text-ocean-600" />
            <span>Calculating productivity metrics...</span>
          </div>
        ) : staffList.length === 0 ? (
          <div className="py-16 text-center text-slate-400 px-4 space-y-2">
            <Lucide.ClipboardCheck size={36} className="mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              No staff duty tasks found for this period
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              There were no operational duties recorded for {selectedMonth === 'all' ? selectedYear : `${MONTHS.find(m => m.value === selectedMonth)?.label} ${selectedYear}`}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4 text-center">Assigned</th>
                  <th className="py-3 px-4 text-center">Completed</th>
                  <th className="py-3 px-4 text-center">Overdue</th>
                  <th className="py-3 px-4 text-center">Checklist Diligence</th>
                  <th className="py-3 px-4 text-center">Completion Rate</th>
                  <th className="py-3 px-4 text-center">Punctuality</th>
                  <th className="py-3 px-4 text-right">Productivity Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-semibold">
                {staffList.map((s, idx) => {
                  const staffColor = s.color || '#2563EB'
                  return (
                    <tr
                      key={s.staffId || idx}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Staff Member Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className="h-8 w-8 rounded-xl flex items-center justify-center font-black text-white text-xs shrink-0 shadow-xs"
                            style={{ backgroundColor: staffColor }}
                          >
                            {s.name?.charAt(0)?.toUpperCase() || 'S'}
                          </span>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-900 dark:text-white block truncate">
                              {s.name}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate block">
                              {s.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Assigned */}
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700 dark:text-slate-300">
                        {s.totalAssigned}
                      </td>

                      {/* Completed */}
                      <td className="py-3.5 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                        {s.completed}
                      </td>

                      {/* Overdue */}
                      <td className="py-3.5 px-4 text-center font-bold text-rose-500">
                        {s.overdue}
                      </td>

                      {/* Checklist Diligence */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {s.checklistRate}%
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          ({s.completedChecklistItems}/{s.totalChecklistItems})
                        </span>
                      </td>

                      {/* Completion Rate with Bar */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-block w-24">
                          <div className="flex items-center justify-between text-[10px] font-bold mb-1">
                            <span>{s.completionRate}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-ocean-600 rounded-full"
                              style={{ width: `${s.completionRate}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Punctuality */}
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700 dark:text-slate-300">
                        {s.onTimeRate}%
                      </td>

                      {/* Productivity Score & Tier */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-sm font-black text-slate-900 dark:text-white">
                            {s.productivityScore}%
                          </span>
                          <span
                            className={clsx(
                              'px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border',
                              getTierBadge(s.tier, s.badgeColor)
                            )}
                          >
                            {s.tier}
                          </span>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
