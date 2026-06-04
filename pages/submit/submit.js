const db = require('../../utils/db');
const { generateId } = require('../../utils/id');

Page({
  data: {
    studentId: '', student: null,
    videoPath: '', poster: '', cloudFileID: '', title: '', desc: '',
    uploading: false, uploadErr: '', submitting: false,
  },

  onLoad(opts) {
    if (opts.studentId) {
      db.getStudentById(opts.studentId).then(s => {
        if (s) {
          this.setData({ studentId: s._id || s.id, student: s });
          wx.setNavigationBarTitle({ title: s.name + ' - 提交作业' });
        }
      });
    }
  },

  pickVideo() {
    const that = this;
    wx.chooseMedia({
      count: 1, mediaType: ['video'], sourceType: ['album'], maxDuration: 300,
      success(res) {
        const f = res.tempFiles[0];
        if (f.size > 500 * 1024 * 1024) { wx.showToast({ title: '不能超过500MB', icon: 'none' }); return; }
        if (f.duration > 300) { wx.showToast({ title: '不能超过5分钟', icon: 'none' }); return; }
        that._upload(f.tempFilePath);
      },
      fail(err) {
        if (String(err.errMsg || '').indexOf('cancel') > -1) return;
        wx.chooseVideo({
          sourceType: ['album'], maxDuration: 300,
          success(r) { if (r.size > 500 * 1024 * 1024) { wx.showToast({ title: '不能超过500MB', icon: 'none' }); return; } that._upload(r.tempFilePath); },
          fail(e) { if (String(e.errMsg || '').indexOf('cancel') > -1) return; wx.showToast({ title: '选择失败', icon: 'none' }); }
        });
      }
    });
  },

  _upload(tempPath) {
    const that = this;
    this.setData({ uploading: true, uploadErr: '' });

    wx.cloud.uploadFile({
      cloudPath: 'videos/' + Date.now() + '_' + Math.random().toString(36).slice(2, 8) + '.mp4',
      filePath: tempPath,
      success(res) {
        wx.cloud.getTempFileURL({
          fileList: [res.fileID],
          success(r) {
            // 获取视频缩略图
            wx.getVideoInfo({
              src: r.fileList[0].tempFileURL,
              success(videoInfo) {
                that.setData({ 
                  uploading: false, 
                  cloudFileID: res.fileID, 
                  videoPath: r.fileList[0].tempFileURL,
                  poster: videoInfo.thumbImage // 自动生成缩略图
                });
              },
              fail() {
                that.setData({ 
                  uploading: false, 
                  cloudFileID: res.fileID, 
                  videoPath: r.fileList[0].tempFileURL
                });
              }
            });
            wx.showToast({ title: '上传成功', icon: 'success' });
          },
          fail() {
            that.setData({ uploading: false, cloudFileID: res.fileID, videoPath: res.fileID });
          }
        });
      },
      fail(err) {
        that.setData({ uploading: false });
        console.error('[upload]', JSON.stringify(err));
        that.setData({ uploadErr: '上传失败，请重试' });
      }
    });
  },

  onTitle(e) { this.setData({ title: e.detail.value }); },
  onDesc(e) { this.setData({ desc: e.detail.value }); },

  onVideoErr(e) {
    wx.showToast({ title: '视频加载失败', icon: 'none' });
    console.error('Video error:', e);
  },

  async submit() {
    if (!this.data.cloudFileID) { wx.showToast({ title: '请先选择视频', icon: 'none' }); return; }
    if (!this.data.title.trim()) { wx.showToast({ title: '请填写标题', icon: 'none' }); return; }
    this.setData({ submitting: true });
    await db.addHomework({
      studentId: this.data.studentId, title: this.data.title.trim(), description: this.data.desc.trim(),
      videoPath: this.data.cloudFileID, videoType: 'video/mp4', isDemo: false,
      rating: null, comment: '', createdAt: Date.now(), ratedAt: null,
    });
    wx.showToast({ title: '提交成功', icon: 'success' });
    setTimeout(() => wx.navigateBack(), 1200);
  },

  reset() { this.setData({ videoPath: '', poster: '', cloudFileID: '', title: '', desc: '', uploading: false, uploadErr: '', submitting: false }); },
});
