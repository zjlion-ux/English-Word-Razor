const app = getApp()

Page({
  data: {
    currentUnit: 1,
    totalUnits: 40,
    wordList: [],
    learnedCount: 0,
    unitTotal: 0,
    unitProgress: 0,
    wordDataLoaded: false,
    // 分页参数
    pageSize: 20, // 每页加载20个单词
    currentPage: 1, // 当前页码
    loadingMore: false, // 是否正在加载更多
    hasMore: true // 是否有更多数据
  },

  onLoad: function (options) {
    // 优先从本地 words.js 加载数据
    if (app.globalData.wordData.length === 0) {
      this.loadWordDataFromLocalFile()
    }

    // 从全局数据获取当前单元和总单元数
    this.setData({
      currentUnit: options.unit ? parseInt(options.unit) : app.globalData.currentUnit,
      totalUnits: app.globalData.totalUnits
    })

    // 根据数据是否就绪选择一条路径，避免竞争
    if (app.globalData.wordData.length > 0) {
      this.loadUnitWords()
    } else {
      this.showLoading()
    }
  },

  onShow: function () {
    // 每次显示页面时都检查单词数据
    if (app.globalData.wordData.length > 0) {
      // 数据已加载，仅更新 totalUnits（保持 currentUnit 不变，避免覆盖用户手动切换的值）
      this.setData({
        totalUnits: app.globalData.totalUnits
      })
      // 仅在当前单词列表为空时才重新加载（避免重复加载）
      if (this.data.wordList.length === 0) {
        this.loadUnitWords()
      }
    } else {
      // 避免重复开启定时器
      if (this._waitTimer) return
      this.setData({
        wordDataLoaded: false,
        totalUnits: app.globalData.totalUnits
      })
      this._waitTimer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(this._waitTimer)
          this._waitTimer = null
          this.loadUnitWords()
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

  // 显示加载中
  showLoading: function() {
    this.setData({ wordDataLoaded: false })
    if (this._waitTimer) return
    this._waitTimer = setInterval(() => {
      if (app.globalData.wordData.length > 0) {
        clearInterval(this._waitTimer)
        this._waitTimer = null
        this.loadUnitWords()
      }
    }, 100)
  },

  // 加载当前单元的单词（初始化）
  loadUnitWords: function () {
    const allWords = app.globalData.wordData
    console.log('[loadUnitWords] 开始加载，currentUnit:', this.data.currentUnit, 'totalWords:', allWords.length)

    // 从全局数据获取最新的总单元数
    const totalUnits = app.globalData.totalUnits

    // 确保当前单元不超过总单元数
    let currentUnit = this.data.currentUnit
    if (currentUnit > totalUnits) {
      currentUnit = totalUnits
    }

    // 检查单词数据是否已加载
    if (allWords.length === 0) {
      this.setData({
        wordDataLoaded: false,
        totalUnits: totalUnits,
        currentUnit: currentUnit
      })
      return
    }

    // 过滤出当前单元的单词
    const unitWords = allWords.filter(word => word.unit === currentUnit)
    console.log('[loadUnitWords] 过滤后 unitWords 数量:', unitWords.length)

    // 计算学习进度
    const progress = wx.getStorageSync('wordProgress') || {}
    const processedWords = unitWords.map(word => {
      const wordProgress = progress[word.id] || {}
      return {
        ...word,
        proficiency: wordProgress.proficiency || 0,
        studyCount: wordProgress.studyCount || 0
      }
    })
    const learnedCount = processedWords.filter(word => word.proficiency > 0).length
    const unitTotal = processedWords.length
    const unitProgress = unitTotal > 0 ? Math.round((learnedCount / unitTotal) * 100) : 0

    // 重置分页并更新进度，等 setData 回调确认后再加载第一页
    this.setData({
      currentPage: 1,
      wordList: [],
      hasMore: true,
      loadingMore: false,
      learnedCount: learnedCount,
      unitTotal: unitTotal,
      unitProgress: unitProgress,
      wordDataLoaded: true,
      totalUnits: app.globalData.totalUnits
    }, () => {
      // setData 完成后再加载第一页，保证读取到最新的 currentPage / hasMore
      this.loadMoreWords()
    })
  },

  // 加载更多单词
  loadMoreWords: function () {
    if (this.data.loadingMore || !this.data.hasMore) {
      return
    }

    const allWords = app.globalData.wordData
    const unitWords = allWords.filter(word => word.unit === this.data.currentUnit)
    const progress = wx.getStorageSync('wordProgress') || {}
    const mistakeWords = wx.getStorageSync('mistakeWords') || []

    // 计算当前页的单词
    const pageSize = this.data.pageSize
    const currentPage = this.data.currentPage
    const startIndex = (currentPage - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedWords = unitWords.slice(startIndex, endIndex)

    // 处理单词数据
    const processedWords = paginatedWords.map(word => {
      const wordProgress = progress[word.id] || {}
      return {
        ...word,
        proficiency: wordProgress.proficiency || 0,
        studyCount: wordProgress.studyCount || 0,
        isMarked: mistakeWords.includes(word.id)
      }
    })

    // 检查是否还有更多数据
    const hasMore = endIndex < unitWords.length

    // 更新页面数据
    this.setData({
      loadingMore: true
    })

    // 模拟加载延迟，提升用户体验
    setTimeout(() => {
      this.setData({
        wordList: [...this.data.wordList, ...processedWords],
        currentPage: currentPage + 1,
        loadingMore: false,
        hasMore: hasMore
      })
    }, 500)
  },

  // 滚动到底部加载更多
  onReachBottom: function () {
    this.loadMoreWords()
  },

  // 上一单元
  prevUnit: function () {
    // 统一使用 data.totalUnits（页面权威状态），避免与 app.globalData 不同步
    if (this.data.currentUnit > 1) {
      const newUnit = this.data.currentUnit - 1
      this.setData({
        currentUnit: newUnit
      }, () => {
        this.loadUnitWords()
      })
    }
  },

  // 下一单元
  nextUnit: function () {
    // 统一使用 data.totalUnits（页面权威状态），避免与 app.globalData 不同步
    if (this.data.currentUnit < this.data.totalUnits) {
      const newUnit = this.data.currentUnit + 1
      this.setData({
        currentUnit: newUnit
      }, () => {
        this.loadUnitWords()
      })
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
    // dataset 传来的值为字符串，需转为数字与 wordList 中的 id（数字）匹配
    const wordId = parseInt(e.currentTarget.dataset.wordId)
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
