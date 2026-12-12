/**
 * 生成页面 JSON-LD（schema.org 结构化数据）。
 *
 * 输入来自 base.njk 里的 seo 对象：
 *   { siteUrl, siteName, url, title, description,
 *     sectionTitle, navTitle, summary, keywords, schemaType, faq }
 *
 * 输出始终是一个 @graph：
 *   Organization + WebSite + WebPage
 * 并按页面情况追加：
 *   BreadcrumbList（非首页）、主实体（写了 schemaType 时）、FAQPage（有 faq 时）
 *
 * 不预设内容类型：工具、文章、随笔、作品都可以用，靠 front matter 的 schemaType 决定主实体。
 *   schemaType 例：SoftwareApplication / WebApplication / Article / BlogPosting / CreativeWork / Product
 */

function escapeForScript(json) {
  // 防止内容里出现 </script> 提前截断
  return json.replace(/</g, "\\u003c");
}

function parseKeywords(value) {
  if (!value) return null;
  const list = Array.isArray(value) ? value : String(value).split(/[,，]/);
  const cleaned = list.map((item) => String(item).trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : null;
}

function humanize(slug) {
  return decodeURIComponent(slug).replace(/[-_]+/g, " ");
}

module.exports = function buildJsonLd(input) {
  if (!input) return "";

  const siteUrl = String(input.siteUrl || "").replace(/\/+$/, "");
  const url = input.url || "/";
  const abs = siteUrl + url;
  const siteName = input.siteName || "";
  const pageName = input.title || siteName;
  const pageDesc = input.description || "";
  const leafName = input.navTitle || pageName;
  const keywords = parseKeywords(input.keywords);

  const orgId = siteUrl + "/#organization";
  const websiteId = siteUrl + "/#website";
  const pageId = abs + "#webpage";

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
      "@id": pageId,
      url: abs,
      name: pageName,
      description: pageDesc,
      inLanguage: "zh-CN",
      isPartOf: { "@id": websiteId },
      ...(keywords ? { keywords } : {}),
    },
  ];

  // 主实体：由 front matter 的 schemaType 决定，没写就不加
  if (input.schemaType) {
    graph.push({
      "@type": input.schemaType,
      "@id": abs + "#main",
      name: leafName,
      description: input.summary || pageDesc,
      url: abs,
      inLanguage: "zh-CN",
      ...(keywords ? { keywords } : {}),
      isPartOf: { "@id": websiteId },
      mainEntityOfPage: { "@id": pageId },
    });
  }

  // 面包屑：任何非首页都按 URL 层级生成，板块名优先取 sectionTitle
  const segs = url.split("/").filter(Boolean);
  if (segs.length > 0) {
    const crumbs = [{ name: "首页", item: siteUrl + "/" }];
    let path = "";
    segs.forEach((seg, index) => {
      path += "/" + seg;
      const isLast = index === segs.length - 1;
      let name;
      if (index === 0) name = input.sectionTitle || humanize(seg);
      else if (isLast) name = leafName;
      else name = humanize(seg);
      crumbs.push({ name, item: siteUrl + path + "/" });
    });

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
  }

  // 常见问题：页面上必须真实展示同样的问答
  if (Array.isArray(input.faq) && input.faq.length > 0) {
    const questions = input.faq
      .map((item) => ({
        "@type": "Question",
        name: item.q || item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a || item.answer,
        },
      }))
      .filter((q) => q.name && q.acceptedAnswer.text);

    if (questions.length > 0) {
      graph.push({
        "@type": "FAQPage",
        "@id": abs + "#faq",
        mainEntity: questions,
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
