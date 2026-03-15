App({
  onLaunch: function () {
    console.log('绿宝书单词通启动')
    
    // 初始化本地存储
    if (!wx.getStorageSync('wordProgress')) {
      wx.setStorageSync('wordProgress', {})
    }
    
    if (!wx.getStorageSync('mistakeWords')) {
      wx.setStorageSync('mistakeWords', [])
    }
    
    // 加载新东方绿宝书单词数据
    this.loadWordData()
  },

  globalData: {
    userInfo: null,
    wordData: [], // 所有单词数据
    currentUnit: 1, // 当前学习单元
    totalUnits: 50 // 总单元数
  },

  // 加载单词数据
  loadWordData: function() {
    // 这里可以从服务器或本地文件加载绿宝书单词数据
    // 示例数据
    const sampleWords = [
      {
        id: 1,
        word: "abandon",
        phonetic: "/əˈbændən/",
        meaning: "v. 放弃，抛弃；n. 放任，狂热",
        unit: 1,
        usage: "abandon oneself to 沉溺于 | with abandon 尽情地",
        example: "He abandoned his wife and children. 他抛弃了妻子儿女。",
        audio: "https://dict.youdao.com/dictvoice?audio=abandon&type=2"
      },
      {
        id: 2,
        word: "ability",
        phonetic: "/əˈbɪləti/",
        meaning: "n. 能力，才能；才智",
        unit: 1,
        usage: "ability to do sth. 做某事的能力 | to the best of one's ability 尽某人最大努力",
        example: "She has the ability to speak French fluently. 她能流利地说法语。",
        audio: "https://dict.youdao.com/dictvoice?audio=ability&type=2"
      },
      {
        id: 3,
        word: "absence",
        phonetic: "/ˈæbsəns/",
        meaning: "n. 缺席，不在；缺乏，不存在",
        unit: 1,
        usage: "absence of 缺乏 | in the absence of 在缺乏...的情况下",
        example: "His absence from the meeting was noticed. 大家注意到他缺席了会议。",
        audio: "https://dict.youdao.com/dictvoice?audio=absence&type=2"
      }
    ]
    
    this.globalData.wordData = sampleWords
    console.log('单词数据加载完成，共' + sampleWords.length + '个单词')
  },

  // 更新单词熟练度
  updateWordProficiency: function(wordId, proficiency) {
    const progress = wx.getStorageSync('wordProgress')
    progress[wordId] = {
      lastStudyTime: new Date().toISOString(),
      proficiency: proficiency, // 0-5，0=未学习，5=熟练掌握
      studyCount: (progress[wordId]?.studyCount || 0) + 1
    }
    wx.setStorageSync('wordProgress', progress)
  },

  // 添加到生词本
  addToMistakeBook: function(wordId) {
    const mistakeWords = wx.getStorageSync('mistakeWords')
    if (!mistakeWords.includes(wordId)) {
      mistakeWords.push(wordId)
      wx.setStorageSync('mistakeWords', mistakeWords)
      return true
    }
    return false
  },

  // 从生词本移除
  removeFromMistakeBook: function(wordId) {
    const mistakeWords = wx.getStorageSync('mistakeWords')
    const index = mistakeWords.indexOf(wordId)
    if (index > -1) {
      mistakeWords.splice(index, 1)
      wx.setStorageSync('mistakeWords', mistakeWords)
      return true
    }
    return false
  },

  // 播放单词发音
  playWordAudio: function(audioUrl) {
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
  }
})
