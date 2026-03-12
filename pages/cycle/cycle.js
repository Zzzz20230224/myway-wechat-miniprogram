// pages/cycle/cycle.js
const db = require('../../utils/db')
const cycleUtil = require('../../utils/cycle')
const app = getApp()

Page({
  data: {
    cycleStart: '',
    cycleLength: 28,
    phase: null,
    phases: cycleUtil.PHASES,
    weekPhases: [],
  },

  async onShow() {
    app.showLoading()
    try {
      const profile = await db.getProfile()
      if (profile) {
        const phase = cycleUtil.getCurrentPhase(profile.cycle_start, profile.cycle_length)
        const weekPhases = cycleUtil.getWeekPhases(profile.cycle_start, profile.cycle_length)
        this.setData({
          cycleStart: profile.cycle_start || '',
          cycleLength: profile.cycle_length || 28,
          phase,
          weekPhases,
        })
      }
    } catch (e) { console.error(e) }
    app.hideLoading()
  },

  onStartChange(e) { this.setData({ cycleStart: e.detail.value }) },
  onLengthInput(e) { this.setData({ cycleLength: parseInt(e.detail.value) || 28 }) },

  async onSave() {
    if (!this.data.cycleStart) {
      wx.showToast({ title: '请选择上次月经第一天', icon: 'none' }); return
    }
    app.showLoading('保存中')
    try {
      await db.saveProfile({
        cycle_start: this.data.cycleStart,
        cycle_length: this.data.cycleLength,
      })
      const phase = cycleUtil.getCurrentPhase(this.data.cycleStart, this.data.cycleLength)
      const weekPhases = cycleUtil.getWeekPhases(this.data.cycleStart, this.data.cycleLength)
      this.setData({ phase, weekPhases })
      wx.showToast({ title: '周期已校准 🌙' })
    } catch (e) { wx.showToast({ title: '保存失败', icon: 'none' }) }
    app.hideLoading()
  },
})
