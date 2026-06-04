const db = require('../../utils/db');
const { AVATAR_COLORS, AVATAR_EMOJIS, getRandomAvatarEmoji } = require('../../utils/colors');

Page({
  data: {
    students: [],
    stats: { totalHomeworks: 0, ratedCount: 0, avgRating: 0 },
    showAdd: false, newName: '', newNameInitial: '?', newAvatarEmoji: '🎵',
    loading: true, isTeacher: false, roleName: '',
    showCredential: false, newStudentName: '', newStudentAccount: '', newStudentPassword: '',
  },

  onShow() {
    const role = wx.getStorageSync('userRole');
    if (!role) { wx.reLaunch({ url: '/pages/login/login' }); return; }
    this.setData({ isTeacher: role === 'teacher', roleName: role === 'teacher' ? '👩‍🏫 老师' : '🎒 学生' });
    this.loadData();
  },

  async loadData() {
    const [students, homeworks] = await Promise.all([db.getAllStudents(), db.getAllHomeworks()]);
    const nonDemo = homeworks.filter(h => !h.isDemo);
    const rated = nonDemo.filter(h => h.rating != null);
    const avgRating = rated.length > 0 ? Math.round((rated.reduce((s, h) => s + h.rating, 0) / rated.length) * 10) / 10 : 0;

    const arr = [];
    for (const s of students) {
      const stats = await db.getStudentStats(s._id || s.id);
      arr.push({ ...s, id: s._id || s.id, stats });
    }

    this.setData({ students: arr, stats: { totalHomeworks: nonDemo.length, ratedCount: rated.length, avgRating }, loading: false });
  },

  toggleAdd() {
    this.setData({
      showAdd: !this.data.showAdd, newName: '', newNameInitial: '?',
      newAvatarEmoji: getRandomAvatarEmoji()
    });
  },
  onNameInput(e) {
    const name = e.detail.value || '';
    this.setData({ newName: name, newNameInitial: name.trim() ? name.trim().slice(-1) : '?' });
  },

  async addStudent() {
    const name = (this.data.newName || '').trim();
    if (!name) { wx.showToast({ title: '请输入姓名', icon: 'none' }); return; }
    const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    try {
      const emoji = getRandomAvatarEmoji();
      const student = await db.addStudent(name, color, emoji);
      this.setData({
        showAdd: false, newName: '', newNameInitial: '?',
        showCredential: true, newStudentName: student.name,
        newStudentAccount: student.account, newStudentPassword: student.password,
      });
      this.loadData();
    } catch (e) {
      wx.showToast({ title: '添加失败', icon: 'none' });
    }
  },

  closeCredential() { this.setData({ showCredential: false }); },

  onStudentTap(e) { wx.navigateTo({ url: '/pages/student/student?id=' + e.detail.id }); },

  async onStudentDelete(e) {
    if (!this.data.isTeacher) return;
    const r = await new Promise(r => wx.showModal({ title: '确认删除', content: '确定删除该学生及所有作业?', success: r }));
    if (r.confirm) { await db.deleteStudent(e.detail.id); this.loadData(); }
  },

  logout() {
    wx.showModal({
      title: '退出登录', content: '确定切换身份吗?',
      success: (r) => {
        if (r.confirm) {
          ['userRole', 'userName', 'userId'].forEach(k => wx.removeStorageSync(k));
          wx.reLaunch({ url: '/pages/login/login' });
        }
      }
    });
  },
});
