const { seedIfEmpty } = require('./utils/db');
const { AVATAR_EMOJIS } = require('./utils/colors');

App({
  onLaunch() {
    wx.cloud.init({ env: 'cloud1-d4g8c2uv13f5b49c5' });

    // 数据迁移：老学生补上 avatarEmoji
    const ver = wx.getStorageSync('data_ver');
    if (ver !== 3) {
      this._migrateStudents();
      wx.removeStorageSync('userRole');
      wx.removeStorageSync('userId');
      wx.removeStorageSync('userName');
      wx.setStorageSync('data_ver', 3);
    }

    setTimeout(() => { seedIfEmpty(); }, 500);
  },

  // 给老数据补上 avatarEmoji
  _migrateStudents() {
    try {
      const raw = wx.getStorageSync('music_hw_students');
      if (!raw) return;
      const list = JSON.parse(raw);
      let changed = false;
      const used = [];
      const newList = list.map((s, i) => {
        if (!s.avatarEmoji) {
          // 给每个学生挑一个不同的乐器 emoji
          const available = AVATAR_EMOJIS.filter(e => !used.includes(e));
          const emoji = available.length > 0 ? available[0] : AVATAR_EMOJIS[i % AVATAR_EMOJIS.length];
          used.push(emoji);
          changed = true;
          return { ...s, avatarEmoji: emoji };
        }
        used.push(s.avatarEmoji);
        return s;
      });
      if (changed) {
        wx.setStorageSync('music_hw_students', JSON.stringify(newList));
      }
    } catch (e) {}
  },

  globalData: {},

  getRole() { return wx.getStorageSync('userRole') || null; },
  isTeacher() { return wx.getStorageSync('userRole') === 'teacher'; },

  logout() {
    wx.removeStorageSync('userRole');
    wx.removeStorageSync('userName');
    wx.removeStorageSync('userId');
    wx.reLaunch({ url: '/pages/login/login' });
  },
});
