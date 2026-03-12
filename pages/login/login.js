const app = getApp()

Page({
  data: { nickname: '', loading: false },

  onLoad() {
    const userId = wx.getStorageSync('userId')
    if (userId) {
      app.globalData.userId = userId
      wx.switchTab({ url: '/pages/focus/focus' })
    }
  },

  onNicknameInput(e) { this.setData({ nickname: e.detail.value }) },

  async onLogin() {
    if (!this.data.nickname.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' }); return
    }
    this.setData({ loading: true })
    try {
      let userId = wx.getStorageSync('userId')
      if (!userId) {
        userId = `user_${Date.now()}_${Math.random().toString(36).slice(2,8)}`
        wx.setStorageSync('userId', userId)
        wx.setStorageSync('nickname', this.data.nickname.trim())
      }
      app.globalData.userId = userId
      const db = require('../../utils/db')
      const existing = await db.getProfile()
      if (!existing) await db.saveProfile({ keywords: [], kw_meanings: [] })
      wx.switchTab({ url: '/pages/focus/focus' })
    } catch(err) {
      console.error(err)
      wx.showToast({ title: '登录失败，请重试', icon: 'none' })
    }
    this.setData({ loading: false })
  },
})
