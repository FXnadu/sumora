const fs = require("fs");
const path = require("path");
const buildJsonLd = require("./lib/structured-data");

module.exports = function (eleventyConfig) {
  // 复制静态资源到输出目录
  eleventyConfig.addPassthroughCopy("src/assets");

  // 板块化目录：src/<板块>/<条目名>/index.njk
  // 每个条目文件夹里的 css/js 原样输出到 /<板块>/<条目名>/，并自动汇总成同名集合供列表页遍历
  // title 会用在面包屑和 llms.txt 里，新增板块只在下面加一项即可
  // （新增条目文件夹后需要重启 dev server，已有文件夹里加文件不用）
  const sections = [
    { key: "tools", title: "小工具" },
    { key: "ailab", title: "AI 实验室" },
  ];
  for (const section of sections) {
    const sectionDir = path.join(__dirname, "src", section.key);
    if (!fs.existsSync(sectionDir)) continue;

    for (const entry of fs.readdirSync(sectionDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      eleventyConfig.addPassthroughCopy({
        [`src/${section.key}/${entry.name}/*.{css,js}`]: `${section.key}/${entry.name}`,
      });
    }

    eleventyConfig.addCollection(section.key, (api) =>
      api
        .getFilteredByGlob(`src/${section.key}/*/index.njk`)
        .sort((a, b) => a.inputPath.localeCompare(b.inputPath))
    );
  }

  // 所有板块的聚合视图，供 llms.txt 之类需要「按板块列出全部内容」的地方使用
  eleventyConfig.addCollection("contentSections", (api) =>
    sections.map((section) => ({
      key: section.key,
      title: section.title,
      items: api
        .getFilteredByGlob(`src/${section.key}/*/index.njk`)
        .sort((a, b) => a.inputPath.localeCompare(b.inputPath))
        .map((item) => ({
          url: item.url,
          title: item.data.navTitle || item.data.title,
          summary: item.data.summary || item.data.description,
        })),
    }))
  );

  // 注册 Nunjucks 自定义过滤器
  eleventyConfig.addNunjucksFilter("year", function () {
    return new Date().getFullYear().toString();
  });

  // 页面 JSON-LD 结构化数据（逻辑见 lib/structured-data.js）
  eleventyConfig.addNunjucksFilter("jsonLd", buildJsonLd);

  // 日期转 ISO 字符串，供 sitemap 的 lastmod 使用
  eleventyConfig.addNunjucksFilter("isoDate", function (value) {
    const date = value instanceof Date ? value : new Date(value);
    return isNaN(date.getTime()) ? "" : date.toISOString();
  });

  // 静态资源版本号：每次构建自动更新，不用手动改 ?v=
  eleventyConfig.addGlobalData("assetVersion", () => Date.now().toString(36));

  // 扫描拍立得图片文件夹，供 hero 随机展示（往文件夹放图后重新构建即自动生效）
  eleventyConfig.addGlobalData("polaroid", () => {
    const dir = path.join(__dirname, "src", "assets", "images", "polaroid");
    const exts = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".svg"];
    let files = [];
    try {
      files = fs
        .readdirSync(dir)
        .filter((f) => exts.includes(path.extname(f).toLowerCase()))
        .sort();
    } catch (e) {
      files = [];
    }
    return files.map((f) => "/assets/images/polaroid/" + encodeURIComponent(f));
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      layouts: "_layouts",
      data: "_data",
    },
    templateFormats: ["njk", "md", "html"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
};
