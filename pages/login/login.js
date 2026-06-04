const db = require('../../utils/db');
const TEACHER_PWD = '1997';

Page({
  data: {
    mode: '',          // '' | 'teacher' | 'student'
    account: '',
    password: '',
    error: '',
    logging: false,
  },

  onLoad() {
    // 老师每次都要输密码，不自动登录
    // 学生记住登录状态
    const role = wx.getStorageSync('userRole');
    if (role === 'student' && wx.getStorageSync('userId')) {
      wx.reLaunch({ url: '/pages/student/student?id=' + wx.getStorageSync('userId') });
    }
  },

  /* ══════════ 选择身份 ══════════ */

  // 点「我是老师」→ 输入密码
  showTeacherLogin() {
    this.setData({ mode: 'teacher', error: '', password: '' });
  },

  // 点「我是学生」→ 输入账号密码
  showStudentLogin() {
    this.setData({ mode: 'student', error: '', account: '', password: '' });
  },

  backToChoice() {
    this.setData({ mode: '', error: '' });
  },

  /* ══════════ 输入 ══════════ */

  onAccountInput(e) { this.setData({ account: e.detail.value, error: '' }); },
  onPasswordInput(e) { this.setData({ password: e.detail.value, error: '' }); },

  /* ══════════ 老师登录 ══════════ */

  teacherLogin() {
    const pwd = String(this.data.password || '').trim();
    if (!pwd) {
      this.setData({ error: '请输入密码' });
      return;
    }
    if (pwd !== TEACHER_PWD) {
      this.setData({ error: '密码错误' });
      return;
    }

    wx.setStorageSync('userRole', 'teacher');
    wx.setStorageSync('userName', '老师');
    wx.removeStorageSync('userId');
    wx.showToast({ title: '欢迎，老师！', icon: 'success' });
    setTimeout(() => wx.switchTab({ url: '/pages/index/index' }), 600);
  },

  /* ══════════ 学生登录 ══════════ */

  async studentLogin() {
    const account = String(this.data.account || '').trim();
    const password = String(this.data.password || '').trim();

    if (!account || !password) {
      this.setData({ error: '请输入账号和密码' });
      return;
    }

    this.setData({ logging: true, error: '' });

    try {
      const student = await db.loginStudent(account, password);
      if (!student) {
        this.setData({ error: '账号或密码错误', logging: false });
        return;
      }

      const sid = student._id || student.id;
      wx.setStorageSync('userRole', 'student');
      wx.setStorageSync('userId', sid);
      wx.setStorageSync('userName', student.name);
      wx.showToast({ title: '欢迎，' + student.name + '！', icon: 'success' });
      setTimeout(() => wx.reLaunch({ url: '/pages/student/student?id=' + sid }), 800);
    } catch (err) {
      // 本地降级
      const raw = wx.getStorageSync('music_hw_students');
      if (raw) {
        try {
          const list = JSON.parse(raw);
          const s = list.find(s => s.account === account && s.password === password);
          if (s) {
            wx.setStorageSync('userRole', 'student');
            wx.setStorageSync('userId', s.id);
            wx.setStorageSync('userName', s.name);
            wx.showToast({ title: '欢迎，' + s.name + '！', icon: 'success' });
            setTimeout(() => wx.reLaunch({ url: '/pages/student/student?id=' + s.id }), 800);
            return;
          }
        } catch (e) {}
      }
      this.setData({ error: '登录失败，请检查网络', logging: false });
    }
  },
});
