const app = getApp()

Page({
  data: {
    mistakeWordIds: [],
    mistakeWords: [],
    filteredWords: [],
    mistakeWordCount: 0,
    searchKeyword: '',
    currentFilter: 'all',
    selectedUnitIndex: -1,
    selectedProficiency: null,
    unitList: [],
    proficiencyLevels: [
      { level: 0, text: '未学习' },
      { level: 1, text: '不认识' },
      { level: 2, text: '不太熟' },
      { level: 3, text: '有点印象' },
      { level: 4, text: '比较熟悉' },
      { level: 5, text: '完全掌握' }
    ],
    emptyTip: '你的生词本是空的，快去学习吧~',
    loading: true,
    wordDataLoaded: false
  },

  onLoad: function () {
    this.loadMistakeWords()

    // 检查单词数据是否已加载
    if (app.globalData.wordData.length > 0) {
      this.setData({ wordDataLoaded: true })
    } else {
      // 等待单词数据加载
      const timer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(timer)
          this.setData({ wordDataLoaded: true })
          this.loadMistakeWords()
        }
      }, 100)
    }
  },

  onShow: function () {
    if (this.data.wordDataLoaded) {
      this.loadMistakeWords()
    }
  },

  // 加载生词本单词
  loadMistakeWords: function () {
    // 检查单词数据是否已加载
    if (app.globalData.wordData.length === 0) {
      return
    }

    this.setData({ loading: true })

    const mistakeWordIds = wx.getStorageSync('mistakeWords') || []
    const progress = wx.getStorageSync('wordProgress') || {}
    const allWords = app.globalData.wordData

    // 获取生词本的单词详情，跳过在单词库中已不存在的 id
    const mistakeWords = mistakeWordIds.reduce((acc, wordId) => {
      const word = allWords.find(w => w.id === wordId)
      if (!word) return acc   // 单词库中找不到，直接跳过
      const wordProgress = progress[wordId] || {}
      acc.push({
        ...word,
        proficiency: wordProgress.proficiency || 0,
        studyCount: wordProgress.studyCount || 0,
        addTime: this.formatAddTime(wordProgress.lastStudyTime || new Date().toISOString())
      })
      return acc
    }, [])

    // 提取单元列表
    const units = [...new Set(mistakeWords.map(word => word.unit))].sort((a, b) => a - b)

    this.setData({
      mistakeWordIds: mistakeWordIds,
      mistakeWords: mistakeWords,
      mistakeWordCount: mistakeWords.length,
      unitList: units,
      loading: false
    })

    this.applyFilters()
  },

  // 格式化添加时间
  formatAddTime: function (timeStr) {
    const date = new Date(timeStr)
    const now = new Date()
    const diffMs = now - date
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) {
      return '今天'
    } else if (diffDays === 1) {
      return '昨天'
    } else if (diffDays < 7) {
      return `${diffDays}天前`
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7)
      return `${weeks}周前`
    } else {
      return `${date.getMonth() + 1}月${date.getDate()}日`
    }
  },

  // 搜索输入
  onSearchInput: function (e) {
    const keyword = e.detail.value
    this.setData({
      searchKeyword: keyword.trim().toLowerCase()
    })
    this.applyFilters()
  },

  // 清除搜索
  clearSearch: function () {
    this.setData({
      searchKeyword: ''
    })
    this.applyFilters()
  },

  // 切换筛选方式
  switchFilter: function (e) {
    const filter = e.currentTarget.dataset.filter
    this.setData({
      currentFilter: filter,
      selectedUnitIndex: -1,
      selectedProficiency: null
    })
    this.applyFilters()
  },

  // 单元选择
  onUnitChange: function (e) {
    const index = parseInt(e.detail.value)
    this.setData({
      selectedUnitIndex: index
    })
    this.applyFilters()
  },

  // 熟练度选择
  selectProficiency: function (e) {
    const level = parseInt(e.currentTarget.dataset.level)
    this.setData({
      selectedProficiency: this.data.selectedProficiency === level ? null : level
    })
    this.applyFilters()
  },

  // 应用筛选条件
  applyFilters: function () {
    let filtered = [...this.data.mistakeWords]
    let emptyTip = '没有找到匹配的单词'

    // 关键词搜索
    if (this.data.searchKeyword) {
      filtered = filtered.filter(word => 
        word.word.toLowerCase().includes(this.data.searchKeyword) ||
        word.meaning.includes(this.data.searchKeyword)
      )
    }

    // 单元筛选
    if (this.data.currentFilter === 'unit' && this.data.selectedUnitIndex > -1) {
      const selectedUnit = this.data.unitList[this.data.selectedUnitIndex]
      filtered = filtered.filter(word => word.unit === selectedUnit)
    }

    // 熟练度筛选
    if (this.data.currentFilter === 'proficiency' && this.data.selectedProficiency !== null) {
      filtered = filtered.filter(word => word.proficiency === this.data.selectedProficiency)
    }

    if (filtered.length === 0 && this.data.searchKeyword === '' && this.data.currentFilter === 'all') {
      emptyTip = '你的生词本是空的，快去学习吧~'
    }

    this.setData({
      filteredWords: filtered,
      emptyTip: emptyTip
    })
  },

  // 查看单词详情
  viewWordDetail: function (e) {
    const wordId = parseInt(e.currentTarget.dataset.wordId)
    wx.navigateTo({
      url: `/pages/word-detail/word-detail?wordId=${wordId}`
    })
  },

  // 播放发音
  playAudio: function (e) {
    const audioUrl = e.currentTarget.dataset.audio
    app.playWordAudio(audioUrl)
  },

  // 从生词本移除
  removeFromMistakeBook: function (e) {
    const wordId = parseInt(e.currentTarget.dataset.wordId)
    wx.showModal({
      title: '确认移除',
      content: '确定要将这个单词移出生词本吗？',
      success: (res) => {
        if (res.confirm) {
          app.removeFromMistakeBook(wordId)
          wx.showToast({ title: '已移除', icon: 'success' })
          this.loadMistakeWords()
        }
      }
    })
  },

  // 全部复习
  reviewAll: function () {
    if (this.data.filteredWords.length === 0) {
      wx.showToast({
        title: '没有可复习的单词',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '开始复习',
      content: `共有 ${this.data.filteredWords.length} 个单词需要复习，是否现在开始？`,
      success: (res) => {
        if (res.confirm) {
          // 这里可以跳转到复习页面
          wx.showToast({
            title: '开始复习',
            icon: 'success'
          })
        }
      }
    })
  },

  // 跳转到学习页面
  goToStudy: function () {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 分享
  onShareAppMessage: function () {
    return {
      title: `我的生词本有 ${this.data.mistakeWordCount} 个单词，一起加油背单词！`,
      path: '/pages/index/index'
    }
  }
})
