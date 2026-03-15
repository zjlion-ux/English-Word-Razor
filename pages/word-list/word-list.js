const app = getApp()

Page({
  data: {
    currentUnit: 1,
    totalUnits: 50,
    wordList: [],
    learnedCount: 0,
    unitTotal: 0,
    unitProgress: 0
  },

  onLoad: function (options) {
    if (options.unit) {
      this.setData({
        currentUnit: parseInt(options.unit),
        totalUnits: app.globalData.totalUnits
      })
    }
    this.loadUnitWords()
  },

  onShow: function () {
    this.loadUnitWords()
  },

  // 加载当前单元的单词
  loadUnitWords: function () {
    const allWords = app.globalData.wordData
    const unitWords = allWords.filter(word => word.unit === this.data.currentUnit)
    const progress = wx.getStorageSync('wordProgress') || {}
    const mistakeWords = wx.getStorageSync('mistakeWords') || []

    const processedWords = unitWords.map(word => {
      const wordProgress = progress[word.id] || {}
      return {
        ...word,
        proficiency: wordProgress.proficiency || 0,
        studyCount: wordProgress.studyCount || 0,
        isMarked: mistakeWords.includes(word.id)
      }
    })

    const learnedCount = processedWords.filter(word => word.proficiency > 0).length
    const unitTotal = processedWords.length
    const unitProgress = unitTotal > 0 ? Math.round((learnedCount / unitTotal) * 100) : 0

    this.setData({
      wordList: processedWords,
      learnedCount: learnedCount,
      unitTotal: unitTotal,
      unitProgress: unitProgress
    })
  },

  // 上一单元
  prevUnit: function () {
    if (this.data.currentUnit > 1) {
      this.setData({
        currentUnit: this.data.currentUnit - 1
      })
      this.loadUnitWords()
    }
  },

  // 下一单元
  nextUnit: function () {
    if (this.data.currentUnit < this.data.totalUnits) {
      this.setData({
        currentUnit: this.data.currentUnit + 1
      })
      this.loadUnitWords()
    }
  },

  // 查看单词详情
  viewWordDetail: function (e) {
    const wordId = e.currentTarget.dataset.wordId
    wx.navigateTo({
      url: `/pages/word-detail/word-detail?wordId=${wordId}`
    })
  },

  // 播放发音
  playAudio: function (e) {
    const audioUrl = e.currentTarget.dataset.audio
    app.playWordAudio(audioUrl)
  },

  // 切换标记生词
  toggleMark: function (e) {
    const wordId = e.currentTarget.dataset.wordId
    const wordList = this.data.wordList
    const wordIndex = wordList.findIndex(word => word.id === wordId)
    
    if (wordIndex > -1) {
      const isMarked = wordList[wordIndex].isMarked
      if (isMarked) {
        app.removeFromMistakeBook(wordId)
        wx.showToast({ title: '已移出生词本', icon: 'success' })
      } else {
        app.addToMistakeBook(wordId)
        wx.showToast({ title: '已加入生词本', icon: 'success' })
      }
      wordList[wordIndex].isMarked = !isMarked
      this.setData({ wordList })
    }
  },

  // 开始学习本单元
  startStudy: function () {
    wx.navigateTo({
      url: `/pages/word-detail/word-detail?unit=${this.data.currentUnit}&mode=study`
    })
  },

  // 分享
  onShareAppMessage: function () {
    return {
      title: `我正在学习绿宝书Unit ${this.data.currentUnit}，一起来背单词吧！`,
      path: '/pages/index/index'
    }
  }
})
