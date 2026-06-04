Component({
  properties: {
    src: {
      type: String,
      value: '',
    },
    poster: {
      type: String,
      value: '',
    },
  },

  data: {
    playing: false,
    currentTime: 0,
    duration: 0,
    progress: 0,
    showControls: true,
  },

  methods: {
    onPlay() {
      this.setData({ playing: true });
    },
    onPause() {
      this.setData({ playing: false, showControls: true });
    },
    onEnd() {
      this.setData({ playing: false, showControls: true });
    },
    onTimeUpdate(e) {
      const { currentTime, duration } = e.detail;
      const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
      this.setData({ currentTime, duration, progress });
    },
    onError(e) {
      console.error('Video player error:', e.detail);
    },
    togglePlay() {
      const ctx = wx.createVideoContext('video-player', this);
      if (this.data.playing) {
        ctx.pause();
      } else {
        ctx.play();
      }
    },
    formatTime(seconds) {
      const m = Math.floor(seconds / 60);
      const s = Math.floor(seconds % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },
  },
});
