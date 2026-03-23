// 单词数据版本号，用于数据更新
const WORD_DATA_VERSION = '1.0.0'

App({
  onLaunch: function () {
    console.log('绿宝书单词通启动')

    // 初始化本地存储
    this.initStorage()

    // 加载新东方绿宝书单词数据
    this.loadWordData()
  },

  globalData: {
    userInfo: null,
    wordData: [], // 所有单词数据
    currentUnit: 1, // 当前学习单元
    totalUnits: 40 // 总单元数 - 从words.json中获取的实际单元数
  },

  // 初始化存储
  initStorage: function() {
    // 初始化学习进度
    if (!wx.getStorageSync('wordProgress')) {
      wx.setStorageSync('wordProgress', {})
    }

    // 初始化生词本
    if (!wx.getStorageSync('mistakeWords')) {
      wx.setStorageSync('mistakeWords', [])
    }

    // 初始化单词数据版本
    if (!wx.getStorageSync('wordDataVersion')) {
      wx.setStorageSync('wordDataVersion', WORD_DATA_VERSION)
    }
  },

  // 加载单词数据（仅从存储加载，数据由页面负责读取 words.json）
  loadWordData: function() {
    const storedData = wx.getStorageSync('wordData')
    const storedVersion = wx.getStorageSync('wordDataVersion')

    // 如果存储中有数据且版本匹配，使用存储的数据
    if (storedData && storedVersion === WORD_DATA_VERSION) {
      this.globalData.wordData = storedData
      // 从存储的数据中计算总单元数
      if (storedData.length > 0) {
        const units = [...new Set(storedData.map(word => word.unit))]
        this.globalData.totalUnits = Math.max(...units)
      }
      console.log('从本地存储加载单词数据，共' + storedData.length + '个单词')
      return
    }

    // 数据加载由页面负责，App.js 只负责从存储读取
    console.log('等待页面加载本地 words.json 文件')
  },

  // 从本地文件加载单词数据（供页面调用，App.js 中不直接读取文件）
  loadWordDataFromLocal: function(wordData, totalUnits) {
    if (wordData && wordData.length > 0) {
      this.saveWordData(wordData)
      this.globalData.wordData = wordData
      this.globalData.totalUnits = totalUnits || 40
      console.log('单词数据加载成功，共' + wordData.length + '个单词')
      return true
    }
    console.error('单词数据为空')
    return false
  },

  // 保存单词数据到本地
  saveWordData: function(wordData) {
    wx.setStorageSync('wordData', wordData)
    wx.setStorageSync('wordDataVersion', WORD_DATA_VERSION)
  },

  // 更新单词数据（用于后续扩展从服务器获取数据）
  updateWordData: function(newData) {
    if (newData && newData.length > 0) {
      wx.setStorageSync('wordData', newData)
      wx.setStorageSync('wordDataVersion', WORD_DATA_VERSION)
      this.globalData.wordData = newData
      console.log('单词数据更新完成，共' + newData.length + '个单词')
    }
  },

  // 更新单词熟练度
  updateWordProficiency: function(wordId, proficiency) {
    const progress = wx.getStorageSync('wordProgress') || {}
    // 创建新对象，避免直接修改原对象
    const newProgress = {
      ...progress,
      [wordId]: {
        lastStudyTime: new Date().toISOString(),
        proficiency: proficiency, // 0-5，0=未学习，5=熟练掌握
        studyCount: (progress[wordId]?.studyCount || 0) + 1
      }
    }
    wx.setStorageSync('wordProgress', newProgress)
    console.log('单词熟练度更新: ' + wordId + ' => ' + proficiency)
  },

  // 添加到生词本
  addToMistakeBook: function(wordId) {
    const mistakeWords = wx.getStorageSync('mistakeWords') || []
    // 创建新数组，避免直接修改原数组
    if (!mistakeWords.includes(wordId)) {
      const newMistakeWords = [...mistakeWords, wordId]
      wx.setStorageSync('mistakeWords', newMistakeWords)
      console.log('单词已加入生词本: ' + wordId)
      return true
    }
    console.log('单词已在生词本中: ' + wordId)
    return false
  },

  // 从生词本移除
  removeFromMistakeBook: function(wordId) {
    const mistakeWords = wx.getStorageSync('mistakeWords') || []
    const index = mistakeWords.indexOf(wordId)
    if (index > -1) {
      // 创建新数组，避免直接修改原数组
      const newMistakeWords = mistakeWords.filter((id, i) => i !== index)
      wx.setStorageSync('mistakeWords', newMistakeWords)
      console.log('单词已移出生词本: ' + wordId)
      return true
    }
    console.log('单词不在生词本中: ' + wordId)
    return false
  },

  // 播放单词发音（复用单例，避免 InnerAudioContext 泄漏）
  playWordAudio: function(audioUrl) {
    // 销毁上一个未释放的实例
    if (this._audioContext) {
      this._audioContext.stop()
      this._audioContext.destroy()
    }
    const innerAudioContext = wx.createInnerAudioContext()
    innerAudioContext.src = audioUrl
    innerAudioContext.play()
    innerAudioContext.onError((res) => {
      console.error('音频播放失败', res)
      wx.showToast({
        title: '发音播放失败',
        icon: 'none'
      })
    })
    innerAudioContext.onEnded(() => {
      innerAudioContext.destroy()
      this._audioContext = null
    })
    this._audioContext = innerAudioContext
  }
})
