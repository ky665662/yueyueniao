const { getInitial } = require('../../utils/colors');
const { relativeTime } = require('../../utils/time');

Component({
  properties: {
    student: { type: Object, value: {} },
    stats: { type: Object, value: {} },
  },

  data: { initial: '', timeText: '' },

  observers: {
    'student'(val) {
      if (val) {
        this.setData({
          initial: getInitial(val.name || ''),
          timeText: relativeTime(val.createdAt || Date.now()),
        });
      }
    },
  },

  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.properties.student.id });
    },

    // 长按删除
    onLongPress() {
      const that = this;
      wx.showModal({
        title: '删除学生',
        content: '确定删除「' + this.properties.student.name + '」及其所有作业吗？',
        confirmText: '删除',
        confirmColor: '#E07B7B',
        success(res) {
          if (res.confirm) {
            that.triggerEvent('delete', { id: that.properties.student.id });
          }
        },
      });
    },
  },
});
