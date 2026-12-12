/**
 * 生成页面 JSON-LD（schema.org 结构化数据）。
 *
 * 输入来自 base.njk 里的 seo 对象：
 *   { siteUrl, siteName, url, title, description, toolName, toolSummary, faq }
 *
 * 输出始终是一个 @graph，包含：
 *   Organization + WebSite + WebPage
 * 工具详情页额外包含：
 *   SoftwareApplication + BreadcrumbList + FAQPage（有 faq 时）
 *
 * 这样 AI 引擎和搜索引擎都能明确知道：这是谁、这是什么页面、这个工具解决什么问题。
 */

const SECTION_LABELS = {
  tools: "小工具",
  ailab: "AI 实验室",
};

function escapeForScript(json) {
  // 防止内容里出现 </script> 提前截断
  return json.replace(/</g, "\\u003c");
}

function parseKeywords(value) {
  if (!value) return null;
  const list = Array.isArray(value)
    ? value
    : String(value).split(/[,，]/);
  const cleaned = list.map((item) => String(item).trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
}

module.exports = function buildJsonLd(input) {
  if (!input) return "";

  const siteUrl = String(input.siteUrl || "").replace(/\/+$/, "");
  const url = input.url || "/";
  const abs = siteUrl + url;
  const siteName = input.siteName || "";
  const pageName = input.title || siteName;
  const pageDesc = input.description || "";

  const orgId = siteUrl + "/#organization";
  const websiteId = siteUrl + "/#website";
  const keywords = parseKeywords(input.toolKeywords);

  // 判断是否为「工具详情页」：/tools/<名称>/ 这类两级路径
  const segs = url.split("/").filter(Boolean);
  const section = segs[0];
  const isToolPage = segs.length === 2 && Boolean(input.toolName);

  const graph = [
    {
      "@type": "Organization",
      "@id": orgId,
      name: siteName,
      url: siteUrl + "/",
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: siteUrl + "/",
      name: siteName,
      description: input.siteDescription || pageDesc,
      inLanguage: "zh-CN",
      publisher: { "@id": orgId },
    },
    {
      "@type": "WebPage",
      "@id": abs + "#webpage",
      url: abs,
      name: pageName,
      description: pageDesc,
      inLanguage: "zh-CN",
      isPartOf: { "@id": websiteId },
      ...(keywords ? { keywords } : {}),
    },
  ];

  if (isToolPage) {
    graph.push({
      "@type": "SoftwareApplication",
      "@id": abs + "#app",
      name: input.toolName,
      description: input.toolSummary || pageDesc,
      url: abs,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "需要启用 JavaScript，支持现代浏览器。",
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "CNY",
      },
      publisher: { "@id": orgId },
      mainEntityOfPage: { "@id": abs + "#webpage" },
      ...(keywords ? { keywords } : {}),
    });

    const crumbs = [
      { name: "首页", item: siteUrl + "/" },
      { name: SECTION_LABELS[section] || section, item: `${siteUrl}/${section}/` },
      { name: input.toolName, item: abs },
    ];
    graph.push({
      "@type": "BreadcrumbList",
      "@id": abs + "#breadcrumb",
      itemListElement: crumbs.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: crumb.name,
        item: crumb.item,
      })),
    });

    if (Array.isArray(input.faq) && input.faq.length > 0) {
      graph.push({
        "@type": "FAQPage",
        "@id": abs + "#faq",
        mainEntity: input.faq
          .map((item) => ({
            "@type": "Question",
            name: item.q || item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a || item.answer,
            },
          }))
          .filter((q) => q.name && q.acceptedAnswer.text),
      });
    }
  }

  const doc = { "@context": "https://schema.org", "@graph": graph };
  return (
    '<script type="application/ld+json">' +
    escapeForScript(JSON.stringify(doc)) +
    "</script>"
  );
};
