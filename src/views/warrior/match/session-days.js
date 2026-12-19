export const parseSlot = value => /^(\d{1,2}:\d{2})\s*[-~～—–]\s*(\d{1,2}:\d{2})$/.exec(value || '')?.slice(1).map(s => s.padStart(5, '0'))

export function sessionKey(row) {
  return [row.projectName?.trim(), row.raceDate, parseSlot(row.startSlot)?.join('-') || row.startSlot].join('|')
}

export function sessionIssue(rows, startDate, endDate) {
  const seen = new Map()
  for (const [index, row] of rows.entries()) {
    const times = parseSlot(row.startSlot)
    const legacy = row.projectId && row.startSlot && row._startTime === undefined && !times
    let message = ''
    if (!row.raceDate || !row.projectName?.trim()) message = '请填写参赛日期和组别名称'
    else if (startDate && row.raceDate < startDate || endDate && row.raceDate > endDate) message = '参赛日期必须在赛事起止日期内'
    else if (!legacy && (!times || times.some(t => !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)) || times[0] >= times[1])) message = '请填写有效起止时间，结束时间必须晚于开始时间'
    else if (Number(row.quota) > 0 && Number(row.quota) < Number(row.sold)) message = '名额不能小于已报名人数'
    else if (Number(row.maxAge) > 0 && Number(row.minAge) > Number(row.maxAge)) message = '最大年龄不能小于最小年龄'
    const key = sessionKey(row)
    if (!message && seen.has(key)) message = `与场次 ${seen.get(key) + 1} 重复：${row.raceDate} ${times?.join('-') || row.startSlot}「${row.projectName.trim()}」。如需安排另一天，请修改参赛日期，或使用“增加比赛日期”。`
    if (message) return { index, message: `场次 ${index + 1}：${message}` }
    seen.set(key, index)
  }
  return null
}

/** Copy configuration only. New days must never inherit IDs or registrations. */
export function copySessionDays(rows, sourceDate, targetDates) {
  const dates = [...new Set(targetDates || [])].filter(Boolean).sort()
  const source = rows.filter(row => row.raceDate === sourceDate)
  if (!source.length) return { error: '请选择已有场次的来源日期', additions: [] }
  if (!dates.length) return { error: '请选择需要增加的参赛日期，可一次选择多天', additions: [] }
  if (dates.includes(sourceDate)) return { error: '新增参赛日期不能包含来源日期，请选择其他日期', additions: [] }
  for (const date of dates) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) return { error: '请选择有效的参赛日期', additions: [] }
  }
  const issue = sessionIssue(source)
  if (issue) return { error: `请先完善来源日期的场次：${issue.message}`, additions: [] }
  if (source.some(row => !parseSlot(row.startSlot))) return { error: '来源场次包含旧版时间，请先改为完整的开始和结束时间', additions: [] }
  const fields = ['projectName', 'participantType', 'price', 'quota', 'minAge', 'maxAge', 'splitName', 'requireCity', 'shirtSizes', 'cover', 'status', 'remark']
  const seen = new Set(rows.map(sessionKey)), additions = []
  let skipped = 0
  const nextSort = Math.max(-1, ...rows.map(row => Number(row.sortNo) || 0)) + 1
  for (const raceDate of dates) for (const original of source) {
    const row = Object.fromEntries(fields.map(key => [key, original[key]]))
    Object.assign(row, { projectId: null, raceDate, startSlot: parseSlot(original.startSlot).join('-'), sold: 0, sortNo: nextSort + additions.length })
    const key = sessionKey(row)
    if (seen.has(key)) { skipped++; continue }
    seen.add(key)
    additions.push(row)
  }
  if (rows.length + additions.length > 500) return { error: '一次最多保存 500 个场次，请减少新增日期', additions: [] }
  return { additions, skipped, error: '' }
}
