/**
 * 视觉识别模块 - 豆包/火山引擎
 * 配置 API_KEY 和 MODEL 后即可调用
 */

// ═══════════════════════════════════════
// 填入你的豆包模型和 Key
// ═══════════════════════════════════════
const API_KEY = 'ark-0e3c4c5a-e3dc-4fef-b599-19afe0b3fdf0-911e3';
const MODEL = 'doubao-vision-pro-32k';
const API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

/**
 * 调用视觉模型识别图片
 * @param {string} imagePath  - 图片临时路径 (wx.chooseImage 返回的 tempFilePath)
 * @param {string} prompt     - 识别指令，如 "这张乐谱是什么曲目？"
 * @returns {Promise<string>} 模型返回的文字
 */
function recognize(imagePath, prompt) {
  return new Promise((resolve, reject) => {
    if (!API_KEY || !MODEL) {
      reject(new Error('请先配置 API_KEY 和 MODEL'));
      return;
    }

    // 图片转 base64
    const fs = wx.getFileSystemManager();
    const base64 = fs.readFileSync(imagePath, 'base64');

    wx.request({
      url: API_URL,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + API_KEY,
      },
      data: {
        model: MODEL,
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + base64 } },
            { type: 'text', text: prompt },
          ]
        }],
        max_tokens: 2048,
      },
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.choices) {
          resolve(res.data.choices[0].message.content);
        } else {
          reject(new Error('API 返回异常: ' + JSON.stringify(res)));
        }
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

/**
 * 拍照 + 识别
 * @param {string} prompt - 识别指令
 * @returns {Promise<{image:string, result:string}>}
 */
function takePhotoAndRecognize(prompt) {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera'],
      success(res) {
        const imagePath = res.tempFilePaths[0];
        recognize(imagePath, prompt).then(result => {
          resolve({ image: imagePath, result });
        }).catch(reject);
      },
      fail: reject,
    });
  });
}

/**
 * 从相册选图 + 识别
 * @param {string} prompt - 识别指令
 * @returns {Promise<{image:string, result:string}>}
 */
function pickPhotoAndRecognize(prompt) {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],
      success(res) {
        const imagePath = res.tempFilePaths[0];
        recognize(imagePath, prompt).then(result => {
          resolve({ image: imagePath, result });
        }).catch(reject);
      },
      fail: reject,
    });
  });
}

module.exports = {
  recognize,
  takePhotoAndRecognize,
  pickPhotoAndRecognize,
};
