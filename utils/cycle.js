// utils/cycle.js - 生理周期引擎

const PHASES = [
  {
    key: 'm', name: '月经期', icon: '🌑',
    color: '#e8a0b0', colorLight: '#fdf0f3',
    coeff: 0.2, energy: '20%',
    task: '⚪ 系统离线 · 复盘、记录、温柔对待自己',
    guide: '这几天，任何一次诚实的自我对话都是赢。\n允许慢下来，系统在重置。',
    tips: '多喝热水 · 轻度整理 · 允许什么都不做',
    days: [1, 5]
  },
  {
    key: 'f', name: '卵泡期', icon: '🌒',
    color: '#d4a040', colorLight: '#fdf5e0',
    coeff: 0.8, energy: '80%',
    task: '🔴 性能全开 · 推进高难度任务',
    guide: '雌激素上升，大脑最清醒。这几天拿下困难任务事半功倍。',
    tips: '写简历 · 学习 · 攻克难点 · 社交合作',
    days: [6, 13]
  },
  {
    key: 'o', name: '排卵期', icon: '🌕',
    color: '#5a8a5a', colorLight: '#e8f3e8',
    coeff: 1.0, energy: '100%',
    task: '🔴 能量峰值 · 最重要的事放今天',
    guide: '你现在是全年能量最高点。最重要的会面、最难的沟通，放这几天。',
    tips: '面试 · 重要汇报 · 关键对话 · 创意输出',
    days: [14, 16]
  },
  {
    key: 'l', name: '黄体期', icon: '🌗',
    color: '#8070b8', colorLight: '#f0edf8',
    coeff: 0.3, energy: '30%',
    task: '🟢 低功耗 · 收尾维护，按时休息就是赢',
    guide: '孕激素升高，情绪波动是正常生理现象，不是你的问题。\n按时休息，不责备自己，就是最大的赢。',
    tips: '整理 · 搜资料 · 小步执行 · 充分休息',
    days: [17, 28]
  }
]

function getDayInCycle(cycleStart, cycleLength = 28) {
  if (!cycleStart) return null
  const start = new Date(cycleStart)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  start.setHours(0, 0, 0, 0)
  const diff = Math.round((today - start) / 86400000)
  const len = cycleLength || 28
  return ((diff % len) + len) % len + 1
}

function getPhaseForDay(dayInCycle, cycleLength = 28) {
  for (const p of PHASES) {
    if (dayInCycle >= p.days[0] && dayInCycle <= Math.min(p.days[1], cycleLength)) {
      return p
    }
  }
  return PHASES[3]
}

function getCurrentPhase(cycleStart, cycleLength = 28) {
  const d = getDayInCycle(cycleStart, cycleLength)
  if (!d) return null
  return { ...getPhaseForDay(d, cycleLength), dayInCycle: d }
}

// 获取一周7天的阶段
function getWeekPhases(cycleStart, cycleLength = 28) {
  if (!cycleStart) return []
  const today = new Date()
  const dayOfWeek = today.getDay() || 7
  const monday = new Date(today)
  monday.setDate(today.getDate() - dayOfWeek + 1)

  const result = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    const start = new Date(cycleStart)
    const diff = Math.round((d - start) / 86400000)
    const len = cycleLength || 28
    const dayNum = ((diff % len) + len) % len + 1
    const phase = getPhaseForDay(dayNum, len)
    const isToday = d.toDateString() === today.toDateString()
    const weekdays = ['一', '二', '三', '四', '五', '六', '日']
    result.push({
      weekday: weekdays[i],
      dayNum,
      phase,
      isToday,
      color: phase.color
    })
  }
  return result
}

module.exports = { PHASES, getDayInCycle, getPhaseForDay, getCurrentPhase, getWeekPhases }
