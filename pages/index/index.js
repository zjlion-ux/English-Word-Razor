const app = getApp()

Page({
  data: {
    currentDate: '',
    todayStudyCount: 0,
    totalStudyCount: 0,
    masteryRate: 0,
    currentUnit: 1,
    dailyTarget: 20,
    learnedToday: 0,
    progress: 0
  },

  onLoad: function () {
    this.initPage()
  },

  onShow: function () {
    this.loadStudyData()
  },

  // 初始化页面
  initPage: function () {
    const now = new Date()
    const dateStr = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
    this.setData({
      currentDate: dateStr,
      currentUnit: app.globalData.currentUnit
    })
  },

  // 加载学习数据
  loadStudyData: function () {
    const progress = wx.getStorageSync('wordProgress') || {}
    const today = new Date().toDateString()
    
    let todayCount = 0
    let totalCount = 0
    let masteredCount = 0

    Object.values(progress).forEach(item => {
      totalCount++
      if (new Date(item.lastStudyTime).toDateString() === today) {
        todayCount++
      }
      if (item.proficiency >= 4) {
        masteredCount++
      }
    })

    const totalWords = app.globalData.wordData.length
    const masteryRate = totalWords > 0 ? Math.round((masteredCount / totalWords) * 100) : 0
    const progress = Math.min(Math.round((todayCount / this.data.dailyTarget) * 100), 100)

    this.setData({
      todayStudyCount: todayCount,
      totalStudyCount: totalCount,
      masteryRate: masteryRate,
      learnedToday: todayCount,
      progress: progress
    })
  },

  // 开始学习
  startLearning: function () {
    wx.navigateTo({
      url: `/pages/word-list/word-list?unit=${this.data.currentUnit}`
    })
  },

  // 跳转到单元测验
  goToUnitTest: function () {
    wx.navigateTo({
      url: `/pages/unit-test/unit-test?unit=${this.data.currentUnit}`
    })
  },

  // 跳转到生词本
  goToMistakeBook: function () {
    wx.switchTab({
      url: '/pages/mistake-book/mistake-book'
    })
  },

  // 跳转到单词库
  goToWordList: function () {
    wx.switchTab({
      url: '/pages/word-list/word-list'
    })
  },

  // 显示学习报告
  showStudyReport: function () {
    const { todayStudyCount, totalStudyCount, masteryRate } = this.data
    wx.showModal({
      title: '📊 学习报告',
      content: `今日学习：${todayStudyCount} 个单词\n累计学习：${totalStudyCount} 个单词\n掌握率：${masteryRate}%\n继续加油哦！`,
      showCancel: false,
      confirmText: '知道啦'
    })
  },

  // 分享
  onShareAppMessage: function () {
    return {
      title: '绿宝书单词通，高效背单词！',
      path: '/pages/index/index'
    }
  }
})
