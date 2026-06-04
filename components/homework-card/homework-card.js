const { getInitial } = require('../../utils/colors');
const { relativeTime } = require('../../utils/time');

Component({
  properties: {
    homework: {
      type: Object,
      value: {},
    },
    student: {
      type: Object,
      value: null,
    },
  },

  data: {
    timeText: '',
    studentInitial: '',
    studentEmoji: '🎵',
    isTeacher: false,
  },

  lifetimes: {
    attached() {
      this.updateRole();
    },
  },

  pageLifetimes: {
    show() {
      this.updateRole();
    },
  },

  observers: {
    'homework'(val) {
      if (val) {
        this.setData({ timeText: relativeTime(val.createdAt || Date.now()) });
      }
    },
    'student'(val) {
      if (val) {
        this.setData({
          studentInitial: getInitial(val.name || ''),
          studentEmoji: val.avatarEmoji || '🎵',
        });
      }
    },
  },

  methods: {
    updateRole() {
      const app = getApp();
      this.setData({ isTeacher: app.isTeacher() });
    },

    onTap() {
      this.triggerEvent('tap', {
        id: this.properties.homework.id,
        studentId: this.properties.homework.studentId,
      });
    },

    onQuickRate() {
      this.triggerEvent('quickrate', {
        id: this.properties.homework.id,
        studentId: this.properties.homework.studentId,
      });
    },

    onDelete() {
      wx.showModal({
        title: '确认删除',
        content: '确定要删除这个作业吗？',
        success: (res) => {
          if (res.confirm) {
            this.triggerEvent('delete', { id: this.properties.homework.id });
          }
        },
      });
    },
  },
});
