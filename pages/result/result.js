const app = getApp()

Page({
  data: {
    unit: 1,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    totalQuestions: 0,
    accuracy: 0,
    timeSpent: 0,
    timeSpentText: '',
    wrongQuestions: [],
    starRating: 0,
    isPass: false
  },

  onLoad: function (options) {
    const result = wx.getStorageSync('testResult') || {}
    const timeSpentMs = result.timeSpent || 0
    
    this.setData({
      unit: result.unit || 1,
      score: result.score || 0,
      correctCount: result.correctCount || 0,
      wrongCount: result.wrongCount || 0,
      totalQuestions: result.totalQuestions || 0,
      accuracy: result.accuracy || 0,
      timeSpent: timeSpentMs,
      timeSpentText: this.formatTime(timeSpentMs), // 预格式化，供 WXML 绑定
      wrongQuestions: result.wrongQuestions || [],
      starRating: this.calculateStarRating(result.accuracy || 0),
      isPass: (result.accuracy || 0) >= 60
    })

    // 保存错题到生词本
    this.saveWrongQuestionsToMistakeBook()
  },

  calculateStarRating: function (accuracy) {
    if (accuracy >= 90) return 3
    if (accuracy >= 70) return 2
    if (accuracy >= 60) return 1
    return 0
  },

  saveWrongQuestionsToMistakeBook: function () {
    const { wrongQuestions } = this.data
    if (wrongQuestions.length === 0) return

    // 统一调用 app.addToMistakeBook，传 id（数字）与其他页面一致
    wrongQuestions.forEach(question => {
      if (question.id) {
        app.addToMistakeBook(question.id)
      }
    })
  },

  formatTime: function (ms) {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}分${seconds}秒`
  },

  onRetest: function () {
    wx.redirectTo({
      url: `/pages/unit-test/unit-test?unit=${this.data.unit}`
    })
  },

  onBackToList: function () {
    wx.navigateBack({
      delta: 2
    })
  },

  onViewMistakeBook: function () {
    wx.switchTab({
      url: '/pages/mistake-book/mistake-book'
    })
  },

  onShareAppMessage: function () {
    return {
      title: `我在绿宝书单词通Unit ${this.data.unit}测验中获得了${this.data.score}分！`,
      path: '/pages/index/index'
    }
  }
})
