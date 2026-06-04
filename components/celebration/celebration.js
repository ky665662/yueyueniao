Component({
  properties: {
    show: {
      type: Boolean,
      value: false,
    },
  },

  data: {
    particles: [],
    visible: false,
  },

  observers: {
    'show'(val) {
      if (val) {
        this.startCelebration();
      }
    },
  },

  methods: {
    startCelebration() {
      const emojis = ['⭐', '🌟', '✨', '💫', '🎵', '🎶', '💜', '🎉', '🏆'];
      const particles = [];
      for (let i = 0; i < 30; i++) {
        particles.push({
          id: i,
          emoji: emojis[Math.floor(Math.random() * emojis.length)],
          left: Math.random() * 100,
          top: 50 + Math.random() * 30,
          delay: Math.random() * 0.5,
          duration: 1.5 + Math.random() * 1.5,
          size: 30 + Math.random() * 40,
        });
      }
      this.setData({ visible: true, particles });

      // Auto hide after 3.5s
      setTimeout(() => {
        this.setData({ visible: false });
        this.triggerEvent('complete');
      }, 3500);
    },
  },
});
