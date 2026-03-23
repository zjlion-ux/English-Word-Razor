const app = getApp()

Page({
  data: {
    mode: 'view', // view: 查看模式, study: 学习模式
    wordId: null,
    unit: null,
    currentWord: null,
    wordList: [],
    currentIndex: 0,
    totalWords: 0,
    progress: 0,
    showMeaning: false,
    isMarked: false,
    isRecording: false,
    pronunciationScore: null,
    isComplete: false,
    wordDataLoaded: false
  },

  onLoad: function (options) {
    // recorderManager 是原生对象，不放入 data（setData 会序列化报错），改用实例属性
    this._recorderManager = wx.getRecorderManager()

    this.setData({
      mode: options.mode || 'view',
      wordId: options.wordId ? parseInt(options.wordId) : null,
      unit: options.unit ? parseInt(options.unit) : null,
    })

    this.initRecorder()

    // 检查单词数据是否已加载
    if (app.globalData.wordData.length > 0) {
      this.setData({ wordDataLoaded: true })
      this.initData()
    } else {
      // 等待单词数据加载
      const timer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(timer)
          this.setData({ wordDataLoaded: true })
          this.initData()
        }
      }, 100)
    }
  },

  initData: function() {
    if (this.data.mode === 'study' && this.data.unit) {
      this.initStudyMode()
    } else if (this.data.wordId) {
      this.loadWordDetail()
    }
  },

  onUnload: function () {
    if (this._recorderManager) {
      this._recorderManager.stop()
    }
  },

  // 初始化录音管理器
  initRecorder: function () {
    const recorderManager = this._recorderManager
    
    recorderManager.onStop((res) => {
      console.log('录音结束', res)
      this.setData({ isRecording: false })
      this.analyzePronunciation(res.tempFilePath)
    })

    recorderManager.onError((err) => {
      console.error('录音错误', err)
      this.setData({ isRecording: false })
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      })
    })
  },

  // 初始化学习模式
  initStudyMode: function () {
    const allWords = app.globalData.wordData
    // 检查是否有单词数据
    if (allWords.length === 0) {
      wx.showToast({
        title: '单词数据加载中',
        icon: 'none'
      })
      return
    }

    const unitWords = allWords.filter(word => word.unit === this.data.unit)

    this.setData({
      wordList: unitWords,
      totalWords: unitWords.length,
      currentIndex: 0
    })

    this.loadCurrentWord()
  },

  // 加载单词详情
  loadWordDetail: function () {
    const allWords = app.globalData.wordData
    if (allWords.length === 0) return

    const word = allWords.find(w => w.id === this.data.wordId)
    if (word) {
      const mistakeWords = wx.getStorageSync('mistakeWords') || []
      this.setData({
        currentWord: word,
        isMarked: mistakeWords.includes(word.id)
      })
    }
  },

  // 加载当前学习的单词
  loadCurrentWord: function () {
    if (this.data.wordList.length === 0) {
      return
    }

    if (this.data.currentIndex >= this.data.wordList.length) {
      this.setData({ isComplete: true })
      return
    }

    const currentWord = this.data.wordList[this.data.currentIndex]
    const mistakeWords = wx.getStorageSync('mistakeWords') || []
    const progress = Math.min(Math.round((this.data.currentIndex / this.data.totalWords) * 100), 100)

    this.setData({
      currentWord: currentWord,
      showMeaning: false,
      pronunciationScore: null,
      isMarked: mistakeWords.includes(currentWord.id),
      progress: progress
    })
  },

  // 播放单词发音
  playWordAudio: function () {
    if (this.data.currentWord?.audio) {
      app.playWordAudio(this.data.currentWord.audio)
    }
  },

  // 切换释义显示
  toggleMeaning: function () {
    this.setData({
      showMeaning: !this.data.showMeaning
    })
  },

  // 标记熟练度
  markProficiency: function (e) {
    // 防重复点击：已完成或正在切换时忽略
    if (this.data.isComplete || this._proficiencyLocked) return
    this._proficiencyLocked = true

    const level = parseInt(e.currentTarget.dataset.level)
    const currentWord = this.data.currentWord
    if (!currentWord) {
      this._proficiencyLocked = false
      return
    }

    app.updateWordProficiency(currentWord.id, level)

    // 下一个单词
    this.nextWord()
  },

  // 下一个单词
  nextWord: function () {
    const nextIndex = this.data.currentIndex + 1
    this.setData({ currentIndex: nextIndex }, () => {
      this.loadCurrentWord()
      // setData 回调后再解锁，确保 loadCurrentWord 读到最新 index
      this._proficiencyLocked = false
    })
  },

  // 切换录音状态
  toggleRecording: function () {
    const recorderManager = this._recorderManager
    
    if (this.data.isRecording) {
      recorderManager.stop()
    } else {
      wx.authorize({
        scope: 'scope.record',
        success: () => {
          recorderManager.start({
            duration: 5000,
            sampleRate: 16000,
            numberOfChannels: 1,
            encodeBitRate: 48000,
            format: 'mp3'
          })
          this.setData({ isRecording: true })
          
          // 5秒后自动停止
          setTimeout(() => {
            if (this.data.isRecording) {
              recorderManager.stop()
            }
          }, 5000)
        },
        fail: () => {
          wx.showModal({
            title: '需要录音权限',
            content: '请在设置中开启录音权限，以便进行发音测评',
            showCancel: false
          })
        }
      })
    }
  },

  // 分析发音
  analyzePronunciation: function (audioPath) {
    wx.showLoading({ title: '分析中...' })
    
    // 模拟发音分析，实际应调用语音识别API
    setTimeout(() => {
      wx.hideLoading()
      const score = Math.floor(Math.random() * 40) + 60 // 模拟60-100分
      this.setData({ pronunciationScore: score })
    }, 1500)
  },

  // 切换生词标记
  toggleMark: function () {
    const wordId = this.data.currentWord.id
    const isMarked = this.data.isMarked

    if (isMarked) {
      app.removeFromMistakeBook(wordId)
      wx.showToast({ title: '已移出生词本' })
    } else {
      app.addToMistakeBook(wordId)
      wx.showToast({ title: '已加入生词本' })
    }

    this.setData({ isMarked: !isMarked })
  },

  // 前往单元测验
  goToTest: function () {
    wx.redirectTo({
      url: `/pages/unit-test/unit-test?unit=${this.data.unit}`
    })
  },

  // 返回
  goBack: function () {
    wx.navigateBack()
  },

  // 分享
  onShareAppMessage: function () {
    const word = this.data.currentWord
    return {
      title: word ? `我正在背单词：${word.word} - ${word.meaning}` : '一起来背单词吧！',
      path: '/pages/index/index'
    }
  }
})
