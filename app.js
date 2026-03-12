// app.js
const SUPABASE_URL = 'https://jidqnbhrrnpjkyydelka.supabase.co'
const SUPABASE_KEY = 'sb_publishable_qUR99yS5VuRnl2141j2gVg_D9wVe0-G'

App({
  globalData: {
    userId: null,
    userProfile: null,
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_KEY,
  },

  onLaunch() {
    // 检查是否已登录
    const userId = wx.getStorageSync('userId')
    if (userId) {
      this.globalData.userId = userId
    }
  },

  // 通用 Supabase 请求
  async supabase(method, table, data = null, query = '') {
    const url = `${SUPABASE_URL}/rest/v1/${table}${query}`
    const header = {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': method === 'POST' ? 'return=representation' : 
                method === 'PATCH' ? 'return=representation' : '',
    }

    return new Promise((resolve, reject) => {
      wx.request({
        url,
        method,
        header,
        data: data ? JSON.stringify(data) : undefined,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data)
          } else {
            console.error('Supabase error:', res)
            reject(res.data)
          }
        },
        fail: (err) => {
          console.error('Request fail:', err)
          reject(err)
        }
      })
    })
  },

  // 查询
  async select(table, query = '') {
    return this.supabase('GET', table, null, query)
  },

  // 插入
  async insert(table, data) {
    return this.supabase('POST', table, data)
  },

  // 更新
  async update(table, data, query) {
    return this.supabase('PATCH', table, data, query)
  },

  // 删除
  async delete(table, query) {
    return this.supabase('DELETE', table, null, query)
  },

  // upsert（插入或更新）- 409冲突时自动改用PATCH
  async upsert(table, data) {
    const url = `${SUPABASE_URL}/rest/v1/${table}`
    const header = {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'resolution=merge-duplicates,return=representation',
    }
    return new Promise((resolve, reject) => {
      wx.request({
        url, method: 'POST', header,
        data: JSON.stringify(data),
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(res.data)
          } else if (res.statusCode === 409) {
            const uid = data.user_id
            let filter = `user_id=eq.${uid}`
            if (data.week_key) filter += `&week_key=eq.${data.week_key}`
            else if (data.month_key) filter += `&month_key=eq.${data.month_key}`
            else if (data.year && data.dept_key) filter += `&year=eq.${data.year}&dept_key=eq.${data.dept_key}`
            else if (data.year) filter += `&year=eq.${data.year}`
            wx.request({
              url: `${SUPABASE_URL}/rest/v1/${table}?${filter}`,
              method: 'PATCH',
              header: { ...header, 'Prefer': 'return=representation' },
              data: JSON.stringify(data),
              success: (r) => {
                if (r.statusCode >= 200 && r.statusCode < 300) resolve(r.data)
                else reject(r.data)
              },
              fail: reject
            })
          } else {
            reject(res.data)
          }
        },
        fail: reject
      })
    })
  },

  showToast(title, icon = 'success') {
    wx.showToast({ title, icon, duration: 2000 })
  },

  showLoading(title = '加载中') {
    wx.showLoading({ title, mask: true })
  },

  hideLoading() {
    wx.hideLoading()
  }
})
