// utils/db.js
const app = getApp()

function getUserId() { return app.globalData.userId }

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function weekKey(offset = 0) {
  const now = new Date()
  const day = now.getDay() || 7
  const mon = new Date(now)
  mon.setDate(now.getDate() - day + 1 + offset * 7)
  return `${mon.getFullYear()}-${String(mon.getMonth()+1).padStart(2,'0')}-${String(mon.getDate()).padStart(2,'0')}`
}

function monthKey(offset = 0) {
  const d = new Date()
  d.setMonth(d.getMonth() + offset)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
}

// ── 用户配置 ──
async function getProfile() {
  const uid = getUserId()
  const res = await app.select('user_profile', `?user_id=eq.${uid}`)
  return res[0] || null
}
async function saveProfile(data) {
  const uid = getUserId()
  const existing = await getProfile()
  if (existing) {
    return app.update('user_profile', { ...data, updated_at: new Date().toISOString() }, `?user_id=eq.${uid}`)
  } else {
    return app.insert('user_profile', { user_id: uid, ...data, updated_at: new Date().toISOString() })
  }
}

// ── 今日任务 ──
async function getTodayTasks() {
  const uid = getUserId()
  return app.select('day_tasks', `?user_id=eq.${uid}&date=eq.${todayKey()}&order=created_at.asc`)
}
async function addTask(text) {
  const uid = getUserId()
  return app.insert('day_tasks', { id: `${uid}_${Date.now()}`, user_id: uid, date: todayKey(), text, done: false })
}
async function toggleTask(id, done) { return app.update('day_tasks', { done }, `?id=eq.${id}`) }
async function deleteTask(id) { return app.delete('day_tasks', `?id=eq.${id}`) }
async function setTaskBlockReason(id, reason) {
  return app.update('day_tasks', { block_reason: reason }, `?id=eq.${id}`)
}
async function getTasksInRange(startDate, endDate) {
  const uid = getUserId()
  return app.select('day_tasks', `?user_id=eq.${uid}&date=gte.${startDate}&date=lte.${endDate}&order=date.asc`)
}

// ── 每日日志（心情+感悟）──
async function getTodayLog() {
  const uid = getUserId()
  const res = await app.select('run_logs', `?user_id=eq.${uid}&date=eq.${todayKey()}`)
  return res[0] || null
}
async function saveDailyLog({ mood, note }) {
  const uid = getUserId()
  const today = todayKey()
  const existing = await getTodayLog()
  if (existing) {
    return app.update('run_logs', { mood, note }, `?id=eq.${existing.id}`)
  } else {
    return app.insert('run_logs', { id: `${uid}_log_${today}`, user_id: uid, date: today, mood, note })
  }
}
async function getLogsInRange(startDate, endDate) {
  const uid = getUserId()
  return app.select('run_logs', `?user_id=eq.${uid}&date=gte.${startDate}&date=lte.${endDate}&order=date.asc`)
}

// ── 月度目标 ──
async function getMonthGoals(month) {
  const uid = getUserId()
  return app.select('month_goals', `?user_id=eq.${uid}&month=eq.${month}&order=created_at.asc`)
}
async function addMonthGoal({ month, goal, blueprint_year }) {
  const uid = getUserId()
  return app.insert('month_goals', { id: `${uid}_mg_${Date.now()}`, user_id: uid, month, goal, blueprint_year: blueprint_year || '', done: false })
}
async function toggleMonthGoal(id, done) { return app.update('month_goals', { done }, `?id=eq.${id}`) }
async function deleteMonthGoal(id) { return app.delete('month_goals', `?id=eq.${id}`) }
async function getGoalsByBlueprintYear(year) {
  const uid = getUserId()
  return app.select('month_goals', `?user_id=eq.${uid}&blueprint_year=eq.${year}&order=month.asc`)
}

// ── 周冲刺任务 ──
async function getWeekSprintTasks(weekStart) {
  const uid = getUserId()
  return app.select('week_sprint_tasks', `?user_id=eq.${uid}&week_start=eq.${weekStart}&order=created_at.asc`)
}
async function addWeekSprintTask({ text, week_start, week_end, month }) {
  const uid = getUserId()
  return app.insert('week_sprint_tasks', { id: `${uid}_wst_${Date.now()}`, user_id: uid, text, week_start, week_end, month, done: false })
}
async function toggleWeekSprintTask(id, done) { return app.update('week_sprint_tasks', { done }, `?id=eq.${id}`) }
async function deleteWeekSprintTask(id) { return app.delete('week_sprint_tasks', `?id=eq.${id}`) }

// ── 周复盘 ──
async function getWeekReflection(weekStart) {
  const uid = getUserId()
  const res = await app.select('week_feedbacks', `?user_id=eq.${uid}&week_key=eq.${weekStart}`)
  return res[0] || null
}
async function saveWeekReflection({ week_start, my_win, my_next, ai_feedback }) {
  const uid = getUserId()
  return app.upsert('week_feedbacks', { user_id: uid, week_key: week_start, my_win: my_win||'', my_next: my_next||'', ai_feedback: ai_feedback||'' })
}

// ── 月复盘 ──
async function getMonthReflection(month) {
  const uid = getUserId()
  const res = await app.select('month_feedbacks', `?user_id=eq.${uid}&month_key=eq.${month}`)
  return res[0] || null
}
async function saveMonthReflection({ month, note, ai_feedback }) {
  const uid = getUserId()
  return app.upsert('month_feedbacks', { user_id: uid, month_key: month, note: note||'', ai_feedback: ai_feedback||'' })
}

// ── 蓝图年份 ──
async function getBlueprintYears() {
  const uid = getUserId()
  const data = await app.select('blueprint_years', `?user_id=eq.${uid}&order=sort_order.asc`)
  return data && data.length ? data.map(d => d.year) : null
}
async function saveBlueprintYears(yearsArr) {
  const uid = getUserId()
  await app.delete('blueprint_years', `?user_id=eq.${uid}`)
  if (!yearsArr.length) return
  return app.insert('blueprint_years', yearsArr.map((y, i) => ({ id: `${uid}_by_${i}`, user_id: uid, year: y, sort_order: i })))
}
async function getBlueprintVision(year) {
  const uid = getUserId()
  const res = await app.select('blueprint_visions', `?user_id=eq.${uid}&year=eq.${year}`)
  return res[0] || null
}
async function saveBlueprintVision(year, vision) {
  const uid = getUserId()
  const existing = await getBlueprintVision(year)
  if (existing) {
    return app.update('blueprint_visions', { vision }, `?user_id=eq.${uid}&year=eq.${year}`)
  } else {
    return app.insert('blueprint_visions', { user_id: uid, year, vision: vision||'' })
  }
}

// ── 五年部门 ──
async function getDeptData(year) {
  const uid = getUserId()
  const res = await app.select('dept_data', `?user_id=eq.${uid}&year=eq.${year}`)
  const map = {}
  res.forEach(r => { map[r.dept_key] = r })
  return map
}
async function saveDeptData(year, deptKey, data) {
  const uid = getUserId()
  const res = await app.select('dept_data', `?user_id=eq.${uid}&year=eq.${year}&dept_key=eq.${deptKey}`)
  const existing = res && res[0]
  if (existing) {
    return app.update('dept_data', { ...data }, `?user_id=eq.${uid}&year=eq.${year}&dept_key=eq.${deptKey}`)
  } else {
    return app.insert('dept_data', { user_id: uid, year, dept_key: deptKey, ...data })
  }
}

// ── 里程碑 ──
async function getMilestones() {
  const uid = getUserId()
  return app.select('milestones', `?user_id=eq.${uid}&order=month.desc`)
}
async function saveMilestone(data) {
  const uid = getUserId()
  return app.insert('milestones', { id: `${uid}_ms_${Date.now()}`, user_id: uid, ...data })
}
async function deleteMilestone(id) { return app.delete('milestones', `?id=eq.${id}`) }
async function updateMilestoneProgress(id, progress) {
  return app.update('milestones', { progress }, `?id=eq.${id}`)
}

module.exports = {
  getUserId, todayKey, weekKey, monthKey,
  getProfile, saveProfile,
  getTodayTasks, addTask, toggleTask, deleteTask, setTaskBlockReason, getTasksInRange,
  getTodayLog, saveDailyLog, getLogsInRange,
  getMonthGoals, addMonthGoal, toggleMonthGoal, deleteMonthGoal, getGoalsByBlueprintYear,
  getWeekSprintTasks, addWeekSprintTask, toggleWeekSprintTask, deleteWeekSprintTask,
  getWeekReflection, saveWeekReflection,
  getMonthReflection, saveMonthReflection,
  getBlueprintYears, saveBlueprintYears, getBlueprintVision, saveBlueprintVision,
  getDeptData, saveDeptData,
  getMilestones, saveMilestone, deleteMilestone, updateMilestoneProgress,
}
