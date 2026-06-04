Component({
  properties: {
    rating: {
      type: Number,
      value: null,
    },
    readonly: {
      type: Boolean,
      value: false,
    },
    size: {
      type: String,
      value: 'md',
    },
  },

  data: {
    stars: [1, 2, 3, 4, 5],
    animatingStar: -1,
    labels: ['', '需要加油', '还可以更好', '不错哦', '很棒', '完美！🌟'],
  },

  methods: {
    onTapStar(e) {
      if (this.properties.readonly) return;
      const star = Number(e.currentTarget.dataset.star);
      if (!star || star < 1 || star > 5) return;

      this.setData({ animatingStar: star });
      setTimeout(() => this.setData({ animatingStar: -1 }), 500);

      // Trigger rate event
      this.triggerEvent('rate', { rating: star }, { bubbles: true, composed: true });
    },
  },
});
