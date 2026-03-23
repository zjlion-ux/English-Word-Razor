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
    progress: 0,
    wordDataLoaded: false
  },

  onLoad: function () {
    this.initPage()

    // 优先从本地 words.js 加载数据
    if (app.globalData.wordData.length === 0) {
      this.loadWordDataFromLocalFile()
    }

    // 检查单词数据是否已加载
    if (app.globalData.wordData.length > 0) {
      this.setData({ wordDataLoaded: true })
      this.loadStudyData()
    } else {
      this._waitTimer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(this._waitTimer)
          this._waitTimer = null
          this.setData({ wordDataLoaded: true })
          this.loadStudyData()
        }
      }, 100)
    }
  },

  onShow: function () {
    // 每次显示页面时都检查单词数据
    if (app.globalData.wordData.length > 0) {
      this.setData({ wordDataLoaded: true })
      this.loadStudyData()
    } else {
      // 避免重复开启定时器
      if (this._waitTimer) return
      this._waitTimer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(this._waitTimer)
          this._waitTimer = null
          this.setData({ wordDataLoaded: true })
          this.loadStudyData()
        }
      }, 100)
    }
  },

  onUnload: function () {
    if (this._waitTimer) {
      clearInterval(this._waitTimer)
      this._waitTimer = null
    }
  },

  // 从本地 JS 文件加载单词数据
  loadWordDataFromLocalFile: function() {
    try {
      const data = require('../../data/words.js')
      if (data && data.words && data.words.length > 0) {
        app.loadWordDataFromLocal(data.words, data.totalUnits)
      }
    } catch (e) {
      console.error('加载 words.js 失败', e)
    }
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
    // 检查单词数据是否已加载
    if (app.globalData.wordData.length === 0) {
      return
    }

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
    const todayProgress = Math.min(Math.round((todayCount / this.data.dailyTarget) * 100), 100)

    this.setData({
      todayStudyCount: todayCount,
      totalStudyCount: totalCount,
      masteryRate: masteryRate,
      learnedToday: todayCount,
      progress: todayProgress
    })
  },

  // 开始学习
  startLearning: function () {
    // 保存当前单元到全局数据
    app.globalData.currentUnit = this.data.currentUnit
    wx.switchTab({
      url: '/pages/word-list/word-list'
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
