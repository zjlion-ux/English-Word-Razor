const app = getApp()

Page({
  data: {
    unit: 1,
    questionList: [],
    currentQuestion: null,
    currentIndex: 0,
    totalQuestions: 0,
    progress: 0,
    questionType: 'spelling', // spelling: 拼写题, pronunciation: 发音题
    userAnswer: '',
    selectedOption: null,
    canSubmit: false,
    answerResult: null,
    options: [],
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    wrongQuestions: [],
    isComplete: false,
    startTime: null,
    timeSpent: 0,
    scoreRate: 0,      // 补充初始字段，防止 WXML 首次渲染空白
    wordDataLoaded: false
  },

  onLoad: function (options) {
    // audioContext 是原生对象，不放入 data，改用实例属性
    this._audioContext = wx.createInnerAudioContext()
    // startTime 始终初始化，避免 finishTest 出现 NaN
    this.setData({
      unit: options.unit ? parseInt(options.unit) : 1,
      startTime: Date.now()
    })

    // 检查单词数据是否已加载
    if (app.globalData.wordData.length > 0) {
      this.setData({ wordDataLoaded: true })
      this.generateTestQuestions()
    } else {
      this._waitTimer = setInterval(() => {
        if (app.globalData.wordData.length > 0) {
          clearInterval(this._waitTimer)
          this._waitTimer = null
          this.setData({ wordDataLoaded: true })
          this.generateTestQuestions()
        }
      }, 100)
    }
  },

  onUnload: function () {
    if (this._audioContext) {
      this._audioContext.stop()
      this._audioContext.destroy()
      this._audioContext = null
    }
    if (this._waitTimer) {
      clearInterval(this._waitTimer)
      this._waitTimer = null
    }
  },

  // 生成测验题目
  generateTestQuestions: function () {
    const allWords = app.globalData.wordData
    // 如果没有单词数据，显示提示
    if (allWords.length === 0) {
      wx.showToast({
        title: '单词数据加载中',
        icon: 'none'
      })
      return
    }
    const unitWords = allWords.filter(word => word.unit === this.data.unit)
    
    // 打乱单词顺序
    const shuffledWords = [...unitWords].sort(() => Math.random() - 0.5)
    
    // 生成题目，一半拼写题，一半发音题
    const questions = shuffledWords.map((word, index) => {
      const type = index % 2 === 0 ? 'spelling' : 'pronunciation'
      return {
        id: word.id,
        word: word.word,
        meaning: word.meaning,
        audio: word.audio,
        type: type
      }
    })

    this.setData({
      questionList: questions,
      totalQuestions: questions.length
    })

    this.loadCurrentQuestion()
  },

  // 加载当前题目
  loadCurrentQuestion: function () {
    if (this.data.currentIndex >= this.data.questionList.length) {
      this.finishTest()
      return
    }

    const currentQuestion = this.data.questionList[this.data.currentIndex]
    const progress = Math.round(((this.data.currentIndex) / this.data.totalQuestions) * 100)

    let options = []
    if (currentQuestion.type === 'pronunciation') {
      // 生成发音题的选项，3个干扰项
      const allWords = app.globalData.wordData
      const otherWords = allWords
        .filter(w => w.id !== currentQuestion.id && w.word !== currentQuestion.word)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(w => w.word)
      
      options = [...otherWords, currentQuestion.word].sort(() => Math.random() - 0.5)
    }

    this.setData({
      currentQuestion: currentQuestion,
      questionType: currentQuestion.type,
      userAnswer: '',
      selectedOption: null,
      canSubmit: false,
      answerResult: null,
      options: options,
      progress: progress
    })
  },

  // 拼写题输入
  onAnswerInput: function (e) {
    const value = e.detail.value
    this.setData({
      userAnswer: value,
      canSubmit: value.length > 0
    })
  },

  // 发音题选择选项
  selectOption: function (e) {
    // dataset 传来的值是字符串，需转为数字，否则 selectedOption === index 严格比较永远 false
    const index = parseInt(e.currentTarget.dataset.index)
    this.setData({
      selectedOption: index,
      canSubmit: true
    })
  },

  // 播放题目发音
  playQuestionAudio: function () {
    if (this.data.currentQuestion?.audio) {
      const audioContext = this._audioContext
      audioContext.src = this.data.currentQuestion.audio
      audioContext.play()
      audioContext.onError(() => {
        wx.showToast({
          title: '播放失败',
          icon: 'none'
        })
      })
    }
  },

  // 提交答案
  submitAnswer: function () {
    if (!this.data.canSubmit) return

    const currentQuestion = this.data.currentQuestion
    let isCorrect = false

    if (currentQuestion.type === 'spelling') {
      // 拼写题判断
      isCorrect = this.data.userAnswer.toLowerCase().trim() === currentQuestion.word.toLowerCase()
    } else {
      // 发音题判断
      isCorrect = this.data.options[this.data.selectedOption] === currentQuestion.word
    }

    if (isCorrect) {
      const newCorrectCount = this.data.correctCount + 1
      this.setData({
        correctCount: newCorrectCount,
        score: newCorrectCount,   // score 与 correctCount 保持同步，不能二次叠加
        answerResult: 'correct',
        canSubmit: false
      })
      // 更新熟练度
      app.updateWordProficiency(currentQuestion.id, 5)
    } else {
      this.setData({
        wrongCount: this.data.wrongCount + 1,
        answerResult: 'wrong',
        wrongQuestions: [...this.data.wrongQuestions, currentQuestion],
        canSubmit: false
      })
      // 答错加入生词本
      app.addToMistakeBook(currentQuestion.id)
    }
  },

  // 下一题
  nextQuestion: function () {
    this.setData({
      currentIndex: this.data.currentIndex + 1
    })
    this.loadCurrentQuestion()
  },

  // 完成测验
  finishTest: function () {
    const timeSpent = Math.round((Date.now() - this.data.startTime) / 1000 / 60)
    const total = this.data.totalQuestions
    const scoreRate = total > 0 ? Math.round((this.data.correctCount / total) * 100) : 0

    this.setData({
      isComplete: true,
      timeSpent: timeSpent,
      scoreRate: scoreRate
    })

    // 保存测验结果
    const testResults = wx.getStorageSync('testResults') || []
    testResults.push({
      unit: this.data.unit,
      score: this.data.correctCount,
      total: this.data.totalQuestions,
      scoreRate: scoreRate,
      timeSpent: timeSpent,
      date: new Date().toISOString(),
      wrongQuestions: this.data.wrongQuestions.map(q => q.id)
    })
    wx.setStorageSync('testResults', testResults)
  },

  // 查看错题
  reviewMistakes: function () {
    if (this.data.wrongQuestions.length === 0) {
      wx.showToast({
        title: '太棒了，没有错题！',
        icon: 'success'
      })
      return
    }
    wx.showModal({
      title: '错题回顾',
      content: this.data.wrongQuestions.map(q => `${q.word} - ${q.meaning}`).join('\n\n'),
      showCancel: false
    })
  },

  // 重新测验
  restartTest: function () {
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
    return {
      title: `我在Unit ${this.data.unit}测验中得了${this.data.scoreRate}分，你也来试试吧！`,
      path: '/pages/index/index'
    }
  }
})
