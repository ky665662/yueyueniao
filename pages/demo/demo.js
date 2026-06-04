const db = require('../../utils/db');
const { relativeTime } = require('../../utils/time');
const { getInitial } = require('../../utils/colors');

Page({
  data: {
    demos: [], expandedId: null, isTeacher: false,
    showUpload: false, demoVideoPath: '', demoTitle: '', demoDesc: '', uploading: false,
  },

  onShow() {
    this.setData({ isTeacher: getApp().isTeacher() });
    this.loadData();
  },

  async loadData() {
    const demos = await db.getDemoHomeworks();
    const arr = [];
    for (const d of demos) {
      const s = d.studentId ? await db.getStudentById(d.studentId).catch(() => null) : null;
      arr.push({
        ...d, id: d._id || d.id,
        studentName: s ? s.name : '老师', studentColor: s ? s.avatarColor : '#6C5CE7',
        studentInitial: s ? getInitial(s.name) : '师', timeText: relativeTime(d.createdAt),
      });
    }
    this.setData({ demos: arr });
  },

  toggleExpand(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.demos.find(d => d.id === id);
    if (item && item.videoPath && String(item.videoPath).startsWith('cloud://') && !item._cv) {
      const that = this;
      wx.cloud.getTempFileURL({
        fileList: [item.videoPath],
        success(r) {
          const u = r.fileList[0].tempFileURL;
          that.setData({ demos: that.data.demos.map(d => d.id === id ? { ...d, videoPath: u, _cv: true } : d), expandedId: id });
        },
        fail() { that.setData({ expandedId: id }); }
      });
    } else {
      this.setData({ expandedId: this.data.expandedId === id ? null : id });
    }
  },

  toggleUpload() {
    if (!this.data.isTeacher) { wx.showToast({ title: '只有老师可以上传', icon: 'none' }); return; }
    this.setData({ showUpload: !this.data.showUpload, demoVideoPath: '', demoTitle: '', demoDesc: '' });
  },

  pickDemoVideo() {
    const that = this;
    wx.chooseVideo({
      sourceType: ['album'], maxDuration: 600,
      success(r) { that.setData({ demoVideoPath: r.tempFilePath }); },
      fail() {
        wx.chooseMedia({
          count: 1, mediaType: ['video'], sourceType: ['album'], maxDuration: 600,
          success(r) { that.setData({ demoVideoPath: r.tempFiles[0].tempFilePath }); },
          fail(err) { if (String(err.errMsg || '').indexOf('cancel') > -1) return; wx.showToast({ title: '选择失败', icon: 'none' }); }
        });
      }
    });
  },

  onDemoTitleInput(e) { this.setData({ demoTitle: e.detail.value }); },
  onDemoDescInput(e) { this.setData({ demoDesc: e.detail.value }); },

  submitDemo() {
    if (!this.data.demoVideoPath) { wx.showToast({ title: '请先选择视频', icon: 'none' }); return; }
    if (!this.data.demoTitle.trim()) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    const that = this;
    this.setData({ uploading: true });
    wx.cloud.uploadFile({
      cloudPath: 'demos/' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.mp4',
      filePath: this.data.demoVideoPath,
      success(res) {
        db.addHomework({
          studentId: 'teacher', title: that.data.demoTitle.trim(), description: that.data.demoDesc.trim(),
          videoPath: res.fileID, videoType: 'video/mp4', isDemo: true,
          rating: null, comment: '', createdAt: Date.now(), ratedAt: null,
        }).then(() => {
          wx.showToast({ title: '上传成功', icon: 'success' });
          that.setData({ showUpload: false, demoVideoPath: '', demoTitle: '', demoDesc: '', uploading: false });
          that.loadData();
        });
      },
      fail() { wx.showToast({ title: '上传失败', icon: 'none' }); that.setData({ uploading: false }); }
    });
  },

  async onDelete(e) {
    const r = await new Promise(r => wx.showModal({ title: '确认删除', content: '确定删除?', success: r }));
    if (r.confirm) { await db.deleteHomework(e.currentTarget.dataset.id); this.loadData(); }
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
