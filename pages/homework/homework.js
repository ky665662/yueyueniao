const db = require('../../utils/db');
const { formatDateTime } = require('../../utils/time');

Page({
  data: {
    homeworkId: '', studentId: '', homework: null, student: null,
    comment: '', showCelebration: false, isTeacher: false,
  },

  onLoad(options) {
    this.setData({ homeworkId: options.homeworkId, studentId: options.studentId });
  },

  onShow() {
    this.setData({ isTeacher: getApp().isTeacher() });
    this.loadData();
  },

  async loadData() {
    const [homework, student] = await Promise.all([
      db.getHomeworkById(this.data.homeworkId),
      db.getStudentById(this.data.studentId),
    ]);
    if (!homework) { wx.showToast({ title: '作业不存在', icon: 'none' }); setTimeout(() => wx.navigateBack(), 1200); return; }

    const hw = { ...homework, id: homework._id || homework.id, createdAtStr: formatDateTime(homework.createdAt), ratedAtStr: homework.ratedAt ? formatDateTime(homework.ratedAt) : '' };
    this.setData({ homework: hw, student, comment: homework.comment || '' });
    wx.setNavigationBarTitle({ title: homework.title });

    // 云存储转临时链接
    if (hw.videoPath && String(hw.videoPath).startsWith('cloud://')) {
      wx.cloud.getTempFileURL({
        fileList: [hw.videoPath],
        success: (r) => this.setData({ 'homework.videoPath': r.fileList[0].tempFileURL }),
      });
    }
  },

  async onRate(e) {
    if (!this.data.isTeacher) return;
    const rating = Number(e.detail.rating);
    if (!rating || rating < 1 || rating > 5) return;
    const now = Date.now();
    await db.updateHomework(this.data.homeworkId, { rating, ratedAt: now });
    const hw = { ...this.data.homework, rating, ratedAt: now, ratedAtStr: formatDateTime(now) };
    this.setData({ homework: hw });
    wx.showToast({ title: '已评 ' + rating + ' 星', icon: 'none', duration: 800 });
    if (rating === 5) setTimeout(() => this.setData({ showCelebration: true }), 400);
  },

  onCelebrationComplete() { this.setData({ showCelebration: false }); },
  onCommentInput(e) { this.setData({ comment: e.detail.value }); },

  async saveComment() {
    if (!this.data.isTeacher) { wx.showToast({ title: '只有老师可以评分', icon: 'none' }); return; }
    await db.updateHomework(this.data.homeworkId, { comment: this.data.comment });
    this.setData({ 'homework.comment': this.data.comment });
    wx.showToast({ title: '评语已保存', icon: 'success' });
  },

  async deleteHomework() {
    const r = await new Promise(r => wx.showModal({ title: '确认删除', content: '确定删除这个作业吗?', success: r }));
    if (r.confirm) { await db.deleteHomework(this.data.homeworkId); wx.navigateBack(); }
  },
});
