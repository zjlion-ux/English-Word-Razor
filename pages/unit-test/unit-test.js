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
    audioContext: null
  },

  onLoad: function (options) {
    if (options.unit) {
      this.setData({
        unit: parseInt(options.unit),
        startTime: Date.now(),
        audioContext: wx.createInnerAudioContext()
      })
    }
    this.generateTestQuestions()
  },

  onUnload: function () {
    if (this.data.audioContext) {
      this.data.audioContext.stop()
    }
  },

  // 生成测验题目
  generateTestQuestions: function () {
    const allWords = app.globalData.wordData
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
    const index = e.currentTarget.dataset.index
    this.setData({
      selectedOption: index,
      canSubmit: true
    })
  },

  // 播放题目发音
  playQuestionAudio: function () {
    if (this.data.currentQuestion?.audio) {
      const audioContext = this.data.audioContext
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
      this.setData({
        correctCount: this.data.correctCount + 1,
        answerResult: 'correct'
      })
      // 更新熟练度
      app.updateWordProficiency(currentQuestion.id, 5)
    } else {
      this.setData({
        wrongCount: this.data.wrongCount + 1,
        answerResult: 'wrong',
        wrongQuestions: [...this.data.wrongQuestions, currentQuestion]
      })
      // 添加到生词本
      app.addToMistakeBook(currentQuestion.id)
    }

    this.setData({
      score: this.data.correctCount + (isCorrect ? 1 : 0),
      canSubmit: false
    })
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
    const scoreRate = Math.round((this.data.correctCount / this.data.totalQuestions) * 100)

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
