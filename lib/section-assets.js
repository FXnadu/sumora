const fs = require("fs");
const path = require("path");

/**
 * 板块目录约定（src/tools/、src/ailab/ 等）：
 * 页面所在文件夹里的 .css / .js 会被自动注入到页面，
 * 不需要在 front matter 里手写 pageStyles / pageScripts。
 *
 * 用法：在板块根目录放 <板块>.11tydata.js，内容为
 *   module.exports = require("../../lib/section-assets");
 * 新增条目 = 新建 src/<板块>/<条目名>/index.njk，同目录放样式和脚本。
 */
module.exports = {
  eleventyComputed: {
    pageStyles: (data) => localAssets(data, ".css"),
    pageScripts: (data) => localAssets(data, ".js"),
  },
};

function localAssets(data, ext) {
  const dir = path.dirname(data.page.inputPath);
  let files = [];
  try {
    files = fs
      .readdirSync(dir)
      // 跳过目录数据文件（如 tools.11tydata.js），它不是页面资源
      .filter((file) => path.extname(file) === ext && !file.includes(".11tydata."))
      .sort();
  } catch (e) {
    return [];
  }
  return files.map((file) => `${data.page.url}${file}`);
}
