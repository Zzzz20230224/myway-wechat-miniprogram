const db = require('../../utils/db')
const cycleUtil = require('../../utils/cycle')
const app = getApp()

const MOODS = [
  {val:1,emoji:'😔',color:'#c0807a'},
  {val:2,emoji:'😕',color:'#c0a07a'},
  {val:3,emoji:'😐',color:'#b0b070'},
  {val:4,emoji:'🙂',color:'#80b070'},
  {val:5,emoji:'😊',color:'#5a8a5a'},
]
const BLOCK_REASONS = [
  {val:'情绪干扰',label:'😣 情绪'},
  {val:'能力不足',label:'🧩 能力'},
  {val:'外部突发',label:'⚡ 突发'},
  {val:'优先级变化',label:'🔄 优先级'},
  {val:'拖延',label:'🐢 拖延'},
]

Page({
  data: {
    nickname:'', today:'', greeting:'', phaseEmoji:'',
    phase:null, weekPhases:[],
    tasks:[], doneCount:0, taskProgress:0, blockedTasks:[],
    newTask:'',
    moods:MOODS, mood:0, moodColor:'#b0b070',
    note:'', blockReasons:BLOCK_REASONS,
  },

  onLoad() {
    const nickname = wx.getStorageSync('nickname') || '你'
    const now = new Date()
    const h = now.getHours()
    const greeting = h<6?'深夜安好':h<12?'早上好':h<18?'下午好':'晚上好'
    const days = ['周日','周一','周二','周三','周四','周五','周六']
    const today = `${now.getMonth()+1}月${now.getDate()}日 ${days[now.getDay()]}`
    this.setData({nickname, today, greeting})
  },

  async onShow() {
    app.showLoading()
    try {
      const [profile, tasks, log] = await Promise.all([
        db.getProfile(), db.getTodayTasks(), db.getTodayLog()
      ])
      const phase = cycleUtil.getCurrentPhase(profile?.cycle_start, profile?.cycle_length)
      const weekPhases = cycleUtil.getWeekPhases(profile?.cycle_start, profile?.cycle_length)
      const done = tasks.filter(t=>t.done).length
      const pct = tasks.length ? Math.round(done/tasks.length*100) : 0
      const moodVal = log?.mood || 0
      this.setData({
        phase, weekPhases, tasks, doneCount:done, taskProgress:pct,
        blockedTasks: tasks.filter(t=>!t.done),
        phaseEmoji: phase ? phase.icon : '',
        mood: moodVal, note: log?.note||'',
        moodColor: (MOODS.find(m=>m.val===moodVal)||MOODS[2]).color,
      })
    } catch(e){console.error(e)}
    app.hideLoading()
  },

  onTaskInput(e){this.setData({newTask:e.detail.value})},

  async onAddTask() {
    const text = this.data.newTask.trim()
    if (!text) {wx.showToast({title:'请写下要做什么',icon:'none'});return}
    app.showLoading()
    try {
      await db.addTask(text)
      this.setData({newTask:''})
      await this._reload()
      wx.showToast({title:'已添加 ✓'})
    } catch(e){wx.showToast({title:'添加失败',icon:'none'})}
    app.hideLoading()
  },

  async onToggle(e) {
    const {id,done} = e.currentTarget.dataset
    await db.toggleTask(id, !done)
    await this._reload()
    if (!done) wx.showToast({title:'✦ 完成！这就是赢'})
  },

  async onDelTask(e) {
    wx.showModal({title:'删除任务',content:'确认删除？',success:async res=>{
      if (res.confirm) { await db.deleteTask(e.currentTarget.dataset.id); await this._reload() }
    }})
  },

  async _reload() {
    const tasks = await db.getTodayTasks()
    const done = tasks.filter(t=>t.done).length
    const pct = tasks.length ? Math.round(done/tasks.length*100) : 0
    this.setData({tasks, doneCount:done, taskProgress:pct, blockedTasks:tasks.filter(t=>!t.done)})
  },

  onMoodTap(e) {
    const val = e.currentTarget.dataset.val
    const color = (MOODS.find(m=>m.val===val)||MOODS[2]).color
    this.setData({mood:val, moodColor:color})
  },

  async onSetBlock(e) {
    const {taskid, reason} = e.currentTarget.dataset
    await db.setTaskBlockReason(taskid, reason)
    await this._reload()
  },

  onNoteInput(e){this.setData({note:e.detail.value})},

  async onSaveLog() {
    app.showLoading('保存中')
    try {
      await db.saveDailyLog({mood:this.data.mood, note:this.data.note})
      wx.showToast({title:'日志已记录 🌿'})
    } catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },

  goToCycle(){wx.navigateTo({url:'/pages/cycle/cycle'})},
})
