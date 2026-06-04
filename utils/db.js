/**
 * 数据库层
 * 优先云数据库，未就绪自动本地兜底
 */

const LK_STUDENTS = 'music_hw_students';
const LK_HOMEWORKS = 'music_hw_homeworks';

function _localGet(key) {
  try { const d = wx.getStorageSync(key); return d ? JSON.parse(d) : []; }
  catch (e) { return []; }
}
function _localSet(key, val) {
  try { wx.setStorageSync(key, JSON.stringify(val)); } catch (e) {}
}

/* ══════════ 懒加载云数据库 ══════════ */

let _db = null;
let _cloudOk = null;

function _getDb() {
  if (_db) return _db;
  try {
    _db = wx.cloud.database();
    return _db;
  } catch (e) {
    return null;
  }
}

async function _checkCloud() {
  if (_cloudOk !== null) return _cloudOk;
  const db = _getDb();
  if (!db) { _cloudOk = false; return false; }
  try {
    await db.collection('students').limit(1).get();
    _cloudOk = true;
  } catch (e) {
    _cloudOk = false;
  }
  return _cloudOk;
}

/* ══════════ Student ══════════ */

async function getAllStudents() {
  if (await _checkCloud()) {
    const r = await _getDb().collection('students').orderBy('createdAt', 'desc').get();
    return r.data.map(s => ({ ...s, id: s._id }));
  }
  return _localGet(LK_STUDENTS).sort((a, b) => b.createdAt - a.createdAt);
}

async function getStudentById(id) {
  if (await _checkCloud()) {
    try {
      const r = await _getDb().collection('students').doc(id).get();
      return { ...r.data, id: r.data._id };
    } catch (e) { return null; }
  }
  return _localGet(LK_STUDENTS).find(s => s.id === id) || null;
}

async function loginStudent(account, password) {
  if (await _checkCloud()) {
    const r = await _getDb().collection('students').where({ account, password }).get();
    const s = r.data[0];
    if (s) return { ...s, id: s._id };
  }
  return _localGet(LK_STUDENTS).find(s => s.account === account && s.password === password) || null;
}

async function addStudent(name, avatarColor, avatarEmoji) {
  const account = String(Math.floor(1000 + Math.random() * 9000));
  const password = String(Math.floor(1000 + Math.random() * 9000));
  const now = Date.now();
  const student = { name: name.trim(), avatarColor, avatarEmoji: avatarEmoji || '🎵', account, password, createdAt: now };

  try {
    if (await _checkCloud()) {
      const r = await _getDb().collection('students').add({ data: student });
      student._id = r._id;
    }
  } catch (e) {}

  // 始终写本地备份
  student.id = student._id || ('s-' + now);
  const arr = _localGet(LK_STUDENTS);
  arr.unshift(student);
  _localSet(LK_STUDENTS, arr);
  return student;
}

async function deleteStudent(id) {
  try {
    if (await _checkCloud()) {
      const hwList = await _getDb().collection('homeworks').where({ studentId: id }).get();
      for (const h of hwList.data) {
        if (h.videoPath && h.videoPath.startsWith('cloud://')) {
          wx.cloud.deleteFile({ fileList: [h.videoPath] }).catch(() => {});
        }
        await _getDb().collection('homeworks').doc(h._id).remove();
      }
      await _getDb().collection('students').doc(id).remove();
    }
  } catch (e) {}

  _localSet(LK_STUDENTS, _localGet(LK_STUDENTS).filter(s => s.id !== id));
  _localSet(LK_HOMEWORKS, _localGet(LK_HOMEWORKS).filter(h => h.studentId !== id));
}

/* ══════════ Homework ══════════ */

async function getAllHomeworks() {
  if (await _checkCloud()) {
    const r = await _getDb().collection('homeworks').orderBy('createdAt', 'desc').get();
    return r.data.map(h => ({ ...h, id: h._id }));
  }
  return _localGet(LK_HOMEWORKS).sort((a, b) => b.createdAt - a.createdAt);
}

async function getHomeworksByStudent(studentId) {
  if (await _checkCloud()) {
    const r = await _getDb().collection('homeworks')
      .where({ studentId, isDemo: false }).orderBy('createdAt', 'desc').get();
    return r.data.map(h => ({ ...h, id: h._id }));
  }
  return _localGet(LK_HOMEWORKS).filter(h => h.studentId === studentId && !h.isDemo)
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function getDemoHomeworks() {
  if (await _checkCloud()) {
    const r = await _getDb().collection('homeworks')
      .where({ isDemo: true }).orderBy('createdAt', 'desc').get();
    return r.data.map(h => ({ ...h, id: h._id }));
  }
  return _localGet(LK_HOMEWORKS).filter(h => h.isDemo)
    .sort((a, b) => b.createdAt - a.createdAt);
}

async function getHomeworkById(id) {
  if (await _checkCloud()) {
    try {
      const r = await _getDb().collection('homeworks').doc(id).get();
      return { ...r.data, id: r.data._id };
    } catch (e) { return null; }
  }
  return _localGet(LK_HOMEWORKS).find(h => h.id === id) || null;
}

async function addHomework(data) {
  let cloudId = null;
  try {
    if (await _checkCloud()) {
      const r = await _getDb().collection('homeworks').add({ data });
      cloudId = r._id;
    }
  } catch (e) {}

  const hw = { ...data, id: cloudId || ('hw-' + Date.now()) };
  const arr = _localGet(LK_HOMEWORKS);
  arr.unshift(hw);
  _localSet(LK_HOMEWORKS, arr);
  return hw;
}

async function updateHomework(id, updates) {
  try {
    if (await _checkCloud()) {
      await _getDb().collection('homeworks').doc(id).update({ data: updates });
    }
  } catch (e) {}

  const arr = _localGet(LK_HOMEWORKS);
  _localSet(LK_HOMEWORKS, arr.map(h => h.id === id ? { ...h, ...updates } : h));
}

async function deleteHomework(id) {
  try {
    if (await _checkCloud()) {
      const h = await _getDb().collection('homeworks').doc(id).get().then(r => r.data).catch(() => null);
      if (h && h.videoPath && h.videoPath.startsWith('cloud://')) {
        wx.cloud.deleteFile({ fileList: [h.videoPath] }).catch(() => {});
      }
      await _getDb().collection('homeworks').doc(id).remove();
    }
  } catch (e) {}
  _localSet(LK_HOMEWORKS, _localGet(LK_HOMEWORKS).filter(h => h.id !== id));
}

/* ══════════ Stats ══════════ */

async function getStudentStats(studentId) {
  const all = await getAllHomeworks();
  const hws = all.filter(h => h.studentId === studentId && !h.isDemo);
  const rated = hws.filter(h => h.rating != null);
  const avg = rated.length > 0 ? rated.reduce((s, h) => s + h.rating, 0) / rated.length : 0;
  return {
    totalHomeworks: hws.length,
    averageRating: Math.round(avg * 10) / 10,
    perfectScores: rated.filter(h => h.rating === 5).length,
    lastSubmitTime: hws.length > 0 ? Math.max(...hws.map(h => h.createdAt)) : null,
  };
}

/* ══════════ Seed ══════════ */

async function seedIfEmpty() {
  const arr = _localGet(LK_STUDENTS);
  if (arr.length > 0) return;

  const now = Date.now(), d = 86400000;
  const students = [
    { id: 's1', name: '小明', avatarColor: '#FFD5C2', avatarEmoji: '🎹', account: '1001', password: '1111', createdAt: now - 30 * d },
    { id: 's2', name: '小红', avatarColor: '#E8D5F5', avatarEmoji: '🎻', account: '1002', password: '2222', createdAt: now - 28 * d },
    { id: 's3', name: '小华', avatarColor: '#C2E0D0', avatarEmoji: '🎸', account: '1003', password: '3333', createdAt: now - 25 * d },
    { id: 's4', name: '小丽', avatarColor: '#FDE8C8', avatarEmoji: '🥁', account: '1004', password: '4444', createdAt: now - 20 * d },
  ];
  _localSet(LK_STUDENTS, students);

  // 异步同步到云
  if (await _checkCloud()) {
    for (const s of students) {
      await _getDb().collection('students').add({
        data: { name: s.name, avatarColor: s.avatarColor, avatarEmoji: s.avatarEmoji, account: s.account, password: s.password, createdAt: s.createdAt }
      }).catch(() => {});
    }
  }
}

module.exports = {
  getAllStudents, getStudentById, loginStudent,
  addStudent, deleteStudent,
  getAllHomeworks, getHomeworksByStudent, getDemoHomeworks, getHomeworkById,
  addHomework, updateHomework, deleteHomework,
  getStudentStats, seedIfEmpty,
};
