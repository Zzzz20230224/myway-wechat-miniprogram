const db = require('../../utils/db')
const app = getApp()

const EMOJI = ['','😔','😕','😐','🙂','😊']

function fmt(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}
function getMonday(offset=0) {
  const now = new Date()
  const day = now.getDay()||7
  const m = new Date(now); m.setDate(now.getDate()-day+1+offset*7); m.setHours(0,0,0,0)
  return m
}
function mkey(offset=0) {
  const d = new Date(); d.setMonth(d.getMonth()+offset)
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
}

Page({
  data:{
    mode:'day', dayOffset:0, weekOffset:0, monthOffset:0,
    activeDay:'', weekLabel:'', activeMonth:'',
    ds:{totalTasks:0,doneTasks:0,doneRate:0,moodEmoji:'😐',tasks:[]},
    ws:{totalTasks:0,doneTasks:0,doneRate:0,moodEmoji:'😐',blocks:[]},
    ms:{totalTasks:0,doneRate:0,goalDone:0,goalTotal:0,moodEmoji:'😐'},
    monthGoals:[], weekOvr:[],
    generating:false, dayFb:'', weekFb:'', monthFb:'',
    dayNote:'', editingDayNote:false,
    weekWin:'', weekNext:'', editingWeekNote:false,
    monthNote:'', editingMonthNote:false,
  },

  async onShow(){await this.loadDay()},
  onDay(){this.setData({mode:'day'});this.loadDay()},
  onWeek(){this.setData({mode:'week'});this.loadWeek()},
  onMonth(){this.setData({mode:'month'});this.loadMonth()},
  onPrevDay(){this.setData({dayOffset:this.data.dayOffset-1});this.loadDay()},
  onNextDay(){this.setData({dayOffset:this.data.dayOffset+1});this.loadDay()},
  onPrevWeek(){this.setData({weekOffset:this.data.weekOffset-1});this.loadWeek()},
  onNextWeek(){this.setData({weekOffset:this.data.weekOffset+1});this.loadWeek()},
  onPrevMonth(){this.setData({monthOffset:this.data.monthOffset-1});this.loadMonth()},
  onNextMonth(){this.setData({monthOffset:this.data.monthOffset+1});this.loadMonth()},

  async loadDay(){
    app.showLoading()
    try {
      const date = new Date()
      date.setDate(date.getDate() + this.data.dayOffset)
      const dateStr = fmt(date)
      const [tasks, log] = await Promise.all([
        db.getTasksInRange(dateStr, dateStr),
        db.getLogsInRange(dateStr, dateStr)
      ])
      const done = tasks.filter(t=>t.done).length
      const mood = log[0]?.mood || 0
      this.setData({
        activeDay: dateStr,
        ds:{
          totalTasks: tasks.length,
          doneTasks: done,
          doneRate: tasks.length ? Math.round(done/tasks.length*100) : 0,
          moodEmoji: EMOJI[mood] || '😐',
          tasks: tasks
        },
        dayNote: log[0]?.note || '',
        editingDayNote: false
      })
    } catch(e){console.error(e)}
    app.hideLoading()
  },

  async loadWeek(){
    app.showLoading()
    try {
      const mon = getMonday(this.data.weekOffset)
      const sun = new Date(mon); sun.setDate(mon.getDate()+6)
      const s=fmt(mon), e=fmt(sun)
      const month = `${mon.getFullYear()}-${String(mon.getMonth()+1).padStart(2,'0')}`
      const [tasks,logs,goals,saved] = await Promise.all([
        db.getTasksInRange(s,e), db.getLogsInRange(s,e),
        db.getMonthGoals(month), db.getWeekReflection(s)
      ])
      const done = tasks.filter(t=>t.done).length
      const mvals = logs.filter(l=>l.mood>0).map(l=>l.mood)
      const avg = mvals.length ? Math.round(mvals.reduce((a,b)=>a+b,0)/mvals.length) : 3
      const bmap={}; tasks.filter(t=>t.block_reason).forEach(t=>{bmap[t.block_reason]=(bmap[t.block_reason]||0)+1})
      const btotal = Object.values(bmap).reduce((a,b)=>a+b,0)
      const blocks = Object.entries(bmap).map(([reason,count])=>({reason,count,pct:btotal?Math.round(count/btotal*100):0})).sort((a,b)=>b.count-a.count)
      const monthGoals = goals.map(g=>({...g, aligned:tasks.some(t=>t.done&&t.text.includes(g.goal.substring(0,4)))}))
      this.setData({
        weekLabel:`${s} ~ ${e}`,
        ws:{totalTasks:tasks.length,doneTasks:done,doneRate:tasks.length?Math.round(done/tasks.length*100):0,moodEmoji:EMOJI[avg]||'😐',blocks},
        monthGoals, weekFb:saved?.ai_feedback||'', weekWin:saved?.my_win||'', weekNext:saved?.my_next||'',
        editingWeekNote: false
      })
    } catch(e){console.error(e)}
    app.hideLoading()
  },

  async loadMonth(){
    app.showLoading()
    try {
      const month = mkey(this.data.monthOffset)
      const [y,m] = month.split('-').map(Number)
      const s=`${month}-01`, e=`${month}-${String(new Date(y,m,0).getDate()).padStart(2,'0')}`
      const [tasks,logs,goals,saved] = await Promise.all([
        db.getTasksInRange(s,e), db.getLogsInRange(s,e),
        db.getMonthGoals(month), db.getMonthReflection(month)
      ])
      const done = tasks.filter(t=>t.done).length
      const mvals = logs.filter(l=>l.mood>0).map(l=>l.mood)
      const avg = mvals.length ? Math.round(mvals.reduce((a,b)=>a+b,0)/mvals.length) : 3
      // 四周概览
      const weekOvr=[]
      let cur=new Date(y,m-1,1),n=1
      while(cur.getMonth()===m-1&&n<=5){
        const ws=new Date(cur),we=new Date(cur);we.setDate(we.getDate()+6)
        const wsStr=fmt(ws),weStr=fmt(we)
        const wt=tasks.filter(t=>{const d=(t.date||'').substring(0,10);return d>=wsStr&&d<=weStr})
        const wd=wt.filter(t=>t.done).length
        weekOvr.push({n,pct:wt.length?Math.round(wd/wt.length*100):0})
        cur.setDate(cur.getDate()+7);n++
      }
      this.setData({
        activeMonth:month,
        ms:{totalTasks:tasks.length,doneRate:tasks.length?Math.round(done/tasks.length*100):0,goalDone:goals.filter(g=>g.done).length,goalTotal:goals.length,moodEmoji:EMOJI[avg]||'😐'},
        weekOvr, monthFb:saved?.ai_feedback||'', monthNote:saved?.note||'',
        editingMonthNote: false
      })
    } catch(e){console.error(e)}
    app.hideLoading()
  },

  async callAI(prompt){
    const r = await new Promise((res,rej)=>wx.request({
      url:'https://api.anthropic.com/v1/messages', method:'POST',
      header:{'Content-Type':'application/json','x-api-key':app.globalData.anthropicKey||'','anthropic-version':'2023-06-01'},
      data:JSON.stringify({model:'claude-haiku-4-5-20251001',max_tokens:600,messages:[{role:'user',content:prompt}]}),
      success:res,fail:rej
    }))
    return r.statusCode===200 ? r.data?.content?.[0]?.text : null
  },

  async onGenDay(){
    const {ds, activeDay, dayNote} = this.data
    if (!ds.totalTasks && !dayNote){wx.showToast({title:'今日还没有任务或感悟记录',icon:'none'});return}
    this.setData({generating:true})
    const tasksText = ds.tasks.map(t=>`${t.done?'✓':'✗'} ${t.text}${t.block_reason?'（卡点：'+t.block_reason+'）':''}`).join('\n')
    const prompt = `你是温柔有力量的成长教练。${activeDay}数据：\n任务${ds.totalTasks}个，完成${ds.doneTasks}个（${ds.doneRate}%），心情${ds.moodEmoji}。\n今日任务：\n${tasksText||'无'}\n\n今日感悟：\n${dayNote||'无'}\n\n请写100-150字日复盘反馈：①完成情况肯定 ②亮点捕捉 ③明日小建议。语气像好朋友。`
    let fb = await this.callAI(prompt).catch(()=>null)
    if (!fb) {
      const r=ds.doneRate
      fb = r>=80?`今天完成率${r}%，超棒！每一个完成的任务都是对自己的肯定。明天继续保持这个节奏。`:r>=50?`今天完成了${ds.doneTasks}件事（${r}%），已经很好了。${dayNote?'你今天的感悟很有深度，继续保持记录。':'记得记录一下今天的感悟，会让你更清晰。'}`:r>0?`今天完成了${ds.doneTasks}件事，开始就是胜利。明天从一件小事做起，你可以的！`:`今天没有完成任务，没关系，休息也是重要的。明天重新开始，你已经准备好了。`
    }
    this.setData({dayFb:fb,generating:false})
  },

  async onGenWeek(){
    if (!this.data.ws.totalTasks){wx.showToast({title:'本周还没有任务记录',icon:'none'});return}
    this.setData({generating:true})
    const {ws,weekLabel,monthGoals} = this.data
    const gtext = monthGoals.map((g,i)=>`${i+1}. ${g.goal}（${g.aligned?'有推进':'未涉及'}）`).join('\n')
    const btext = ws.blocks.map(b=>`${b.reason}×${b.count}`).join('、')||'无'
    const prompt = `你是温柔有力量的成长教练。${weekLabel}数据：\n任务${ws.totalTasks}个，完成${ws.doneTasks}个（${ws.doneRate}%），心情${ws.moodEmoji}，卡点：${btext}。\n月目标：\n${gtext||'（无）'}\n\n请写150-200字周复盘反馈：①完成情况肯定 ②卡点洞察 ③下周具体建议。语气像好朋友。`
    let fb = await this.callAI(prompt).catch(()=>null)
    if (!fb) {
      const r=ws.doneRate
      fb = r>=80?`这周完成率${r}%，表现出色！每一个✓都是真实的前进。下周可以挑战一件更难的事了。`:
           r>=50?`这周完成了${ws.doneTasks}件（${r}%），已经很好了。${ws.blocks[0]?'最常见的卡点是'+ws.blocks[0].reason+'，下周可以提前做好心理准备。':'继续稳步推进。'}`:
           `这周完成率${r}%，先不评判。你记录、你面对，这本身就是勇气。下周从最小的一件事开始，做完就庆祝。`
    }
    this.setData({weekFb:fb,generating:false})
  },

  async onGenMonth(){
    this.setData({generating:true})
    const {ms,activeMonth,weekOvr} = this.data
    const wtext = weekOvr.map(w=>`W${w.n}:${w.pct}%`).join(' | ')
    const prompt = `你是温柔有力量的成长教练。${activeMonth}月度数据：\n完成率${ms.doneRate}%，目标${ms.goalDone}/${ms.goalTotal}，心情${ms.moodEmoji}，各周：${wtext}\n\n请写200-250字月度报告：①整体表现 ②最值得肯定的 ③需要优化的模式 ④下月建议。温柔有力量。`
    let fb = await this.callAI(prompt).catch(()=>null)
    if (!fb) fb = `本月完成率${ms.doneRate}%，月度目标完成${ms.goalDone}/${ms.goalTotal}个。${ms.doneRate>=60?'整体表现稳健，保持这个节奏。':'这个月遇到了挑战，但你坚持到了最后。下月可以减少目标数量，专注最重要的一件事。'}`
    this.setData({monthFb:fb,generating:false})
  },

  onDayNoteInput(e){this.setData({dayNote:e.detail.value})},
  onEditDayNote(){this.setData({editingDayNote:true})},
  onEditWeekNote(){this.setData({editingWeekNote:true})},
  onWinInput(e){this.setData({weekWin:e.detail.value})},
  onNextInput(e){this.setData({weekNext:e.detail.value})},
  onEditMonthNote(){this.setData({editingMonthNote:true})},
  onMonthNoteInput(e){this.setData({monthNote:e.detail.value})},

  async onSaveDayNote(){
    app.showLoading()
    try {
      const date = new Date()
      date.setDate(date.getDate() + this.data.dayOffset)
      const dateStr = fmt(date)
      // 调用数据库方法保存感悟
      const uid = app.globalData.userId
      const existing = await db.getLogsInRange(dateStr, dateStr)
      if (existing.length > 0) {
        await app.update('run_logs', { note: this.data.dayNote }, `?id=eq.${existing[0].id}`)
      } else {
        await app.insert('run_logs', { id: `${uid}_log_${dateStr}`, user_id: uid, date: dateStr, mood: 0, note: this.data.dayNote })
      }
      this.setData({ editingDayNote: false })
      wx.showToast({ title: '感悟已保存 ✓' })
    } catch(e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
    app.hideLoading()
  },

  async onSaveWeek(){
    app.showLoading()
    const mon = getMonday(this.data.weekOffset)
    try{
      await db.saveWeekReflection({week_start:fmt(mon),my_win:this.data.weekWin,my_next:this.data.weekNext,ai_feedback:this.data.weekFb})
      this.setData({editingWeekNote: false})
      wx.showToast({title:'感悟已保存 ✓'})
    }catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },

  async onSaveMonth(){
    app.showLoading()
    try{
      await db.saveMonthReflection({month:this.data.activeMonth,note:this.data.monthNote,ai_feedback:this.data.monthFb})
      this.setData({editingMonthNote: false})
      wx.showToast({title:'月总结已保存 ✓'})
    }catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },
})
