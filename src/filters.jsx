export const dateRangeOptions = ['All Time', 'Today', 'Last Week', 'This Week', 'Last Month', 'This Month', 'Last FY', 'This FY', 'Custom Range']

export const marketOptions = ['All Markets', 'APMC Vashi Main Market']

const monthMap = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }

export function parseAppDate(value) {
  if (!value) return null
  const match = String(value).match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/)
  if (!match) return null
  const month = monthMap[match[2].slice(0, 3)]
  if (month === undefined) return null
  return new Date(Number(match[3]), month, Number(match[1]))
}

function startOfDay(date) { const d = new Date(date); d.setHours(0, 0, 0, 0); return d }
function endOfDay(date) { const d = new Date(date); d.setHours(23, 59, 59, 999); return d }
function startOfWeek(date) { const d = startOfDay(date); const day = d.getDay(); const diff = (day === 0 ? -6 : 1) - day; d.setDate(d.getDate() + diff); return d }
function endOfWeek(date) { const start = startOfWeek(date); const end = new Date(start); end.setDate(start.getDate() + 6); return endOfDay(end) }
function financialYearStartYear(date) { return date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1 }

export function resolveDateRange(option, referenceDate = new Date(), custom) {
  const now = new Date(referenceDate)
  switch (option) {
    case 'Today': return { start: startOfDay(now), end: endOfDay(now) }
    case 'This Week': return { start: startOfWeek(now), end: endOfWeek(now) }
    case 'Last Week': { const ref = new Date(now); ref.setDate(now.getDate() - 7); return { start: startOfWeek(ref), end: endOfWeek(ref) } }
    case 'This Month': return { start: new Date(now.getFullYear(), now.getMonth(), 1), end: endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0)) }
    case 'Last Month': return { start: new Date(now.getFullYear(), now.getMonth() - 1, 1), end: endOfDay(new Date(now.getFullYear(), now.getMonth(), 0)) }
    case 'This FY': { const y = financialYearStartYear(now); return { start: new Date(y, 3, 1), end: endOfDay(new Date(y + 1, 2, 31)) } }
    case 'Last FY': { const y = financialYearStartYear(now); return { start: new Date(y - 1, 3, 1), end: endOfDay(new Date(y, 2, 31)) } }
    case 'Custom Range': {
      if (!custom?.from && !custom?.to) return null
      const start = custom?.from ? startOfDay(new Date(custom.from)) : null
      const end = custom?.to ? endOfDay(new Date(custom.to)) : null
      return { start: start || new Date(-8640000000000000), end: end || new Date(8640000000000000) }
    }
    default: return null
  }
}

export function matchesDateRange(value, option, custom) {
  if (!option || option === 'All Time') return true
  const range = resolveDateRange(option, new Date(), custom)
  const parsed = parseAppDate(value)
  if (!range || !parsed) return true
  return parsed >= range.start && parsed <= range.end
}

export function DateRangeField({ value, onChange, custom, onCustomChange, label = 'Date Range' }) {
  return <>
    <label>{label}<select value={value} onChange={(event) => onChange(event.target.value)}>{dateRangeOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
    {value === 'Custom Range' && <>
      <label>From<input type="date" value={custom?.from || ''} onChange={(event) => onCustomChange('from', event.target.value)}/></label>
      <label>To<input type="date" value={custom?.to || ''} onChange={(event) => onCustomChange('to', event.target.value)}/></label>
    </>}
  </>
}
