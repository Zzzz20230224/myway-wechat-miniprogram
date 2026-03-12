const db = require('../../utils/db')
const app = getApp()

function fmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function getWeeks(yearMonth) {
  const [y,m] = yearMonth.split('-').map(Number)
  const first = new Date(y, m-1, 1)
  const last = new Date(y, m, 0)
  const weeks = []
  let cur = new Date(first), n = 1
  while (cur <= last) {
    const s = new Date(cur)
    const e = new Date(cur); e.setDate(e.getDate()+6)
    if (e > last) e.setTime(last.getTime())
    weeks.push({weekNum:n, dateRange:`${s.getMonth()+1}/${s.getDate()}-${e.getMonth()+1}/${e.getDate()}`, startStr:fmt(s), endStr:fmt(e), tasks:[], progress:0})
    cur.setDate(cur.getDate()+7); n++
  }
  return weeks
}

function genMonths() {
  const now = new Date()
  const arr = []
  for (let i=-2;i<=4;i++) {
    const d = new Date(now.getFullYear(), now.getMonth()+i, 1)
    arr.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`)
  }
  return arr
}

Page({
  data: {
    months: genMonths(), activeMonth:'',
    monthGoals:[], weeks:[],
    blueprintYears:[], showAddGoal:false,
    newGoalText:'', newGoalYear:'', newWeekTask:{},
  },

  async onShow() {
    const now = new Date()
    if (!this.data.activeMonth) {
      this.setData({activeMonth:`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`})
    }
    await this.loadAll()
  },

  async loadAll() {
    app.showLoading()
    try {
      const [goals, bpYears] = await Promise.all([
        db.getMonthGoals(this.data.activeMonth),
        db.getBlueprintYears(),
      ])
      const weeks = getWeeks(this.data.activeMonth)
      for (const w of weeks) {
        const tasks = await db.getWeekSprintTasks(w.startStr)
        const done = tasks.filter(t=>t.done).length
        w.tasks = tasks
        w.progress = tasks.length ? Math.round(done/tasks.length*100) : 0
      }
      this.setData({monthGoals:goals, weeks, blueprintYears: bpYears ? bpYears.map(String) : []})
    } catch(e){console.error(e)}
    app.hideLoading()
  },

  onMonthTap(e){this.setData({activeMonth:e.currentTarget.dataset.month});this.loadAll()},
  onShowAddGoal(){this.setData({showAddGoal:true})},
  onCancelGoal(){this.setData({showAddGoal:false,newGoalText:'',newGoalYear:''})},
  onGoalInput(e){this.setData({newGoalText:e.detail.value})},
  onYearPick(e){this.setData({newGoalYear:this.data.blueprintYears[e.detail.value]||''})},

  async onAddGoal() {
    if (this.data.monthGoals.length >= 3){wx.showToast({title:'本月最多设定3个目标',icon:'none'});return}
    if (!this.data.newGoalText.trim()){wx.showToast({title:'请填写目标',icon:'none'});return}
    app.showLoading()
    try {
      await db.addMonthGoal({month:this.data.activeMonth, goal:this.data.newGoalText.trim(), blueprint_year:this.data.newGoalYear})
      this.setData({showAddGoal:false,newGoalText:'',newGoalYear:''})
      await this.loadAll()
      wx.showToast({title:'目标已设定 ✦'})
    } catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },

  async onToggleGoal(e) {
    const {id,done} = e.currentTarget.dataset
    await db.toggleMonthGoal(id, !done)
    await this.loadAll()
  },

  async onDelGoal(e) {
    wx.showModal({title:'删除目标',content:'确认删除？',success:async res=>{
      if(res.confirm){await db.deleteMonthGoal(e.currentTarget.dataset.id);await this.loadAll()}
    }})
  },

  onWeekInput(e) {
    const wn = e.currentTarget.dataset.weeknum
    const map = {...this.data.newWeekTask}; map[wn]=e.detail.value
    this.setData({newWeekTask:map})
  },

  async onAddWeek(e) {
    const wn = e.currentTarget.dataset.weeknum
    const text = (this.data.newWeekTask[wn]||'').trim()
    if (!text) return
    const week = this.data.weeks.find(w=>w.weekNum===wn)
    if (!week) return
    app.showLoading()
    try {
      await db.addWeekSprintTask({text, week_start:week.startStr, week_end:week.endStr, month:this.data.activeMonth})
      const map = {...this.data.newWeekTask}; map[wn]=''
      this.setData({newWeekTask:map})
      await this.loadAll()
      wx.showToast({title:'已添加 ✓'})
    } catch(e){wx.showToast({title:'添加失败',icon:'none'})}
    app.hideLoading()
  },

  async onToggleWeek(e) {
    const {id,done} = e.currentTarget.dataset
    await db.toggleWeekSprintTask(id, !done)
    await this.loadAll()
  },

  async onDelWeek(e) {
    await db.deleteWeekSprintTask(e.currentTarget.dataset.id)
    await this.loadAll()
  },
})
