const db = require('../../utils/db')
const app = getApp()

const DEPTS = [
  {key:'health',name:'健康',icon:'💪',color:'#7aaa7a'},
  {key:'english',name:'英语能力',icon:'🗣',color:'#80b0d0'},
  {key:'finance',name:'存钱理财',icon:'💰',color:'#d4a040'},
  {key:'family',name:'家庭关系',icon:'🏡',color:'#e8a0b0'},
  {key:'travel',name:'旅游见闻',icon:'🌍',color:'#70c0a8'},
  {key:'self',name:'自我认知',icon:'🔮',color:'#a090c8'},
  {key:'social',name:'人际边界',icon:'🤝',color:'#c09070'},
  {key:'emotion',name:'情绪管理',icon:'🧘',color:'#d4708a'},
  {key:'output',name:'输出记录',icon:'📝',color:'#7aaa7a'},
  {key:'career',name:'工作发展',icon:'🚀',color:'#80b0d0'},
]

const DEFAULT_YEARS = ['2026','2027','2028','2030','2035']

Page({
  data:{
    years:[], activeYear:'', userAge:null, canDel:false,
    vision:'', editingVision:false, depts:DEPTS, deptData:{},
    editDept:null, editScore:5, editGoal:'', editVision:'',
    showAdd:false, newYear:'', linkedGoals:[],
  },

  async onShow(){
    app.showLoading()
    try{
      const profile = await db.getProfile()
      const birthYear = profile?.birth_year || null
      let yrs = await db.getBlueprintYears()
      if (!yrs || !yrs.length) yrs = DEFAULT_YEARS
      const now = new Date().getFullYear()
      const years = yrs.map(y=>({year:String(y), hasData:false}))
      const activeYear = this.data.activeYear || String(now)
      this.setData({years, activeYear, _birthYear:birthYear})
      await this.loadYear(activeYear)
    }catch(e){console.error(e)}
    app.hideLoading()
  },

  async loadYear(year){
    try{
      const [deptData, vd, linked] = await Promise.all([
        db.getDeptData(year), db.getBlueprintVision(year), db.getGoalsByBlueprintYear(year)
      ])
      const depts = DEPTS.map(d=>({...d, score:(deptData[d.key]||{}).score||0, pct:((deptData[d.key]||{}).score||0)*10}))
      const birthYear = this.data._birthYear
      const userAge = birthYear ? parseInt(year)-birthYear : null
      const canDel = !DEFAULT_YEARS.includes(String(year))
      this.setData({depts, deptData, vision:vd?.vision||'', editingVision:false, userAge, canDel, linkedGoals:linked, editDept:null})
    }catch(e){console.error(e)}
  },

  onYearTap(e){
    const year = e.currentTarget.dataset.year
    this.setData({activeYear:year})
    this.loadYear(year)
  },

  onVisionInput(e){this.setData({vision:e.detail.value})},
  onEditVision(){this.setData({editingVision:true})},
  async onSaveVision(){
    app.showLoading()
    try{
      await db.saveBlueprintVision(this.data.activeYear,this.data.vision)
      this.setData({editingVision:false})
      wx.showToast({title:'愿景已保存 ✦'})
    }catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },

  onShowAdd(){this.setData({showAdd:true})},
  onCancelAdd(){this.setData({showAdd:false,newYear:''})},
  onYearInput(e){this.setData({newYear:e.detail.value})},
  async onAddYear(){
    const y = this.data.newYear.trim(); if(!y)return
    const years = [...this.data.years]
    if (!years.find(x=>x.year===y)) {
      years.push({year:y,hasData:false})
      years.sort((a,b)=>{const na=parseInt(a.year),nb=parseInt(b.year);return(!isNaN(na)&&!isNaN(nb))?na-nb:0})
      await db.saveBlueprintYears(years.map(x=>x.year)).catch(()=>{})
    }
    this.setData({years, showAdd:false, newYear:'', activeYear:y})
    await this.loadYear(y)
  },
  async onDelYear(e){
    // 获取要删除的年份，优先从事件参数中获取，否则使用当前激活年份
    const year = e.currentTarget?.dataset?.year || this.data.activeYear
    if (!year) return
    
    wx.showModal({title:'删除年份',content:`确认删除 ${year}？`,success:async res=>{
      if(res.confirm){
        const years = this.data.years.filter(y=>y.year!==year)
        await db.saveBlueprintYears(years.map(y=>y.year)).catch(()=>{})
        // 如果删除的是当前激活的年份，切换到第一个年份
        let nextActiveYear = this.data.activeYear
        if (year === this.data.activeYear) {
          nextActiveYear = years[0]?.year||''
        }
        this.setData({years,activeYear:nextActiveYear})
        if(nextActiveYear) await this.loadYear(nextActiveYear)
      }
    }})
  },

  onDeptTap(e){
    const key = e.currentTarget.dataset.key
    const dept = DEPTS.find(d=>d.key===key)
    const data = this.data.deptData[key]||{}
    this.setData({editDept:dept, editScore:data.score||5, editGoal:data.goal||'', editVision:data.vision||''})
  },
  onCloseEdit(){this.setData({editDept:null})},
  onScore(e){this.setData({editScore:e.detail.value})},
  onGoalInput(e){this.setData({editGoal:e.detail.value})},
  onEditVisionInput(e){this.setData({editVision:e.detail.value})},
  async onSaveDept(){
    app.showLoading()
    try{
      await db.saveDeptData(this.data.activeYear,this.data.editDept.key,{score:this.data.editScore,goal:this.data.editGoal,vision:this.data.editVision})
      await this.loadYear(this.data.activeYear)
      wx.showToast({title:'已保存 ✓'})
    }catch(e){wx.showToast({title:'保存失败',icon:'none'})}
    app.hideLoading()
  },
})
