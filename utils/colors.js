/**
 * 学生头像：卡通圆形 emoji + 柔和底色
 */

const AVATAR_COLORS = [
  '#FFD5C2', '#C2E0D0', '#C2D5F0', '#FDE8C8',
  '#E8D5F5', '#D5F0E8', '#F5E0D0', '#D0E8F5',
  '#F0D5E0', '#E0F0D5', '#D5E0F5', '#F5F0D5',
];

const AVATAR_EMOJIS = [
  '🎹', '🎸', '🎻', '🥁', '🎺', '🎷',
  '🪕', '🎼', '🎵', '🎶', '🪘', '🎤',
];

function getRandomAvatarColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

function getRandomAvatarEmoji() {
  return AVATAR_EMOJIS[Math.floor(Math.random() * AVATAR_EMOJIS.length)];
}

function getInitial(name) {
  if (!name) return '?';
  const t = name.trim();
  if (/[一-鿿]/.test(t)) return t[t.length - 1];
  return t[0].toUpperCase();
}

module.exports = { AVATAR_COLORS, AVATAR_EMOJIS, getRandomAvatarColor, getRandomAvatarEmoji, getInitial };
