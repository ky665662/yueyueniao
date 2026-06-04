const db = require('../../utils/db');
const { getInitial } = require('../../utils/colors');

Page({
  data: {
    studentId: '', student: null, homeworks: [], stats: null, isTeacher: false,
  },

  onLoad(options) { if (options.id) this.setData({ studentId: options.id }); },

  onShow() {
    this.setData({ isTeacher: getApp().isTeacher() });
    this.loadData();
  },

  async loadData() {
    if (!this.data.studentId) return;
    const student = await db.getStudentById(this.data.studentId);
    if (!student) { wx.showToast({ title: '学生不存在', icon: 'none' }); wx.navigateBack(); return; }
    const homeworks = await db.getHomeworksByStudent(this.data.studentId);
    const stats = await db.getStudentStats(this.data.studentId);

    wx.setNavigationBarTitle({ title: student.name });
    this.setData({
      student: {
        ...student,
        id: student._id || student.id,
        initial: getInitial(student.name),
        avatarEmoji: student.avatarEmoji || '🎵',
      },
      homeworks: homeworks.map(h => ({ ...h, id: h._id || h.id, _student: student })),
      stats,
    });
  },

  goSubmit() { wx.navigateTo({ url: '/pages/submit/submit?studentId=' + this.data.studentId }); },

  onHomeworkTap(e) {
    const { id, studentId } = e.detail;
    wx.navigateTo({ url: '/pages/homework/homework?studentId=' + studentId + '&homeworkId=' + id });
  },

  onHomeworkQuickRate(e) {
    const { id, studentId } = e.detail;
    wx.navigateTo({ url: '/pages/homework/homework?studentId=' + studentId + '&homeworkId=' + id });
  },

  async onHomeworkDelete(e) {
    if (!this.data.isTeacher) { wx.showToast({ title: '只有老师可以删除', icon: 'none' }); return; }
    await db.deleteHomework(e.detail.id);
    this.loadData();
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
