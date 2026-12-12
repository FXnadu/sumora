/**
 * 链接转换工具
 * - 抖音：口令 / 短链 / 带 alkey 参数的长链接 → 商品长链接
 * - 淘宝：商品长链接 → 商品短链
 */

(function () {
  "use strict";

  // 浏览器无法读取跨域 302 的 Location，短链解析借助第三方服务拿到最终地址
  const SHORT_URL_RESOLVERS = [
    (url) => `https://api.microlink.io/?url=${encodeURIComponent(url)}&meta=false`
  ];

  const isNumericId = (value) => !!value && /^\d+$/.test(value);

  function buildProductUrl(productId) {
    return `https://haohuo.jinritemai.com/ecommerce/trade/detail/index.html?id=${productId}&origin_type=604#/`;
  }

  function parseAlkeyAndBuildUrl(urlString) {
    try {
      let decoded = urlString;
      try {
        decoded = decodeURIComponent(urlString);
      } catch (error) {
        // 含非法百分号转义时保留原串继续解析
      }
      const url = new URL(decoded);

      // 商品 ID 优先取 id 参数，其次取 alkey 的第 4 段（形如 1128_<达人id>_0_<商品id>_<批次>）
      const idParam = url.searchParams.get("id");
      const alkeyValue = url.searchParams.get("alkey");
      const alkeyId = alkeyValue ? alkeyValue.split("_")[3] : null;
      const productId = isNumericId(idParam) ? idParam : isNumericId(alkeyId) ? alkeyId : null;

      if (!productId) {
        return { error: "这条链接里没有找到商品编号，请换一条商品链接再试。" };
      }

      return { url: buildProductUrl(productId) };
    } catch (error) {
      return { error: "链接格式不正确，请检查后重新粘贴。" };
    }
  }

  async function resolveShortUrl(shortUrl) {
    for (const buildUrl of SHORT_URL_RESOLVERS) {
      try {
        const response = await fetch(buildUrl(shortUrl));
        if (!response.ok) continue;
        const data = await response.json();
        const finalUrl = data && data.data && data.data.url;
        if (finalUrl && finalUrl !== shortUrl) return finalUrl;
      } catch (error) {
        // 当前解析服务异常，换下一个
      }
    }
    return null;
  }

  async function convertDouyinInput(inputString) {
    const longLinkMatch = inputString.match(/https?:\/\/[^\s`"'）)】]*haohuo\.jinritemai\.com[^\s`"'）)】]*/);
    if (longLinkMatch) {
      return parseAlkeyAndBuildUrl(longLinkMatch[0]);
    }

    const shortUrlMatch = inputString.match(/https?:\/\/v\.douyin\.com\/[A-Za-z0-9_\-\/]+/);
    if (shortUrlMatch) {
      const finalUrl = await resolveShortUrl(shortUrlMatch[0]);
      if (!finalUrl) {
        return {
          error: "短链接暂时无法解析，没能取到最终的页面地址。",
          hint: "用浏览器打开这条短链接，把它跳转后的商品长链接粘贴回来即可转换。"
        };
      }
      if (!finalUrl.includes("haohuo.jinritemai.com")) {
        return { error: "这条短链接没有跳转到商品页面，可能已失效，或不是商品分享链接。" };
      }
      return parseAlkeyAndBuildUrl(finalUrl);
    }

    return { error: "没有识别到抖音链接，请粘贴完整的抖音口令或商品链接。" };
  }

  function simplifyTaobaoUrl(urlString) {
    const idMatch = urlString.match(/[?&](?:id|itemId)=(\d+)/);
    if (!idMatch) {
      return { error: "没有从链接中找到商品编号，请检查链接是否完整。" };
    }

    const itemId = idMatch[1];
    if (urlString.includes("tmall.com")) {
      return { url: `https://detail.tmall.com/item.htm?id=${itemId}` };
    }
    return { url: `https://item.taobao.com/item.htm?id=${itemId}` };
  }

  function splitInput(value) {
    return value.split("\n").filter((line) => line.trim() !== "");
  }

  // ── 图标（与页面模板里的图标同一套线性风格） ──
  const ICONS = {
    copy: '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>',
    alert:
      '<svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 8v4" /><path d="M12 16h.01" /></svg>',
    inbox:
      '<svg class="tool-icon tool-empty-icon" viewBox="0 0 24 24" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>'
  };

  // ── 结果渲染 ──
  async function copyText(text, button) {
    const label = button.querySelector(".tool-copy-text") || button;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // 非安全上下文下的兜底方案
        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      label.textContent = "已复制";
      button.classList.add("is-copied");
    } catch (error) {
      label.textContent = "复制失败";
    }
    setTimeout(() => {
      label.textContent = "复制";
      button.classList.remove("is-copied");
    }, 1600);
  }

  function displayResult(container, index, original, result) {
    const item = document.createElement("article");
    item.className = "tool-result";

    const order = document.createElement("span");
    order.className = "tool-result-index";
    order.textContent = String(index + 1).padStart(2, "0");
    item.appendChild(order);

    const body = document.createElement("div");
    body.className = "tool-result-body";

    const source = document.createElement("p");
    source.className = "tool-result-original";
    source.textContent = `原始输入：${original}`;
    source.title = original;
    body.appendChild(source);

    if (result.url) {
      const link = document.createElement("a");
      link.className = "tool-result-link";
      link.href = result.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = result.url;
      body.appendChild(link);
    } else {
      const errorText = document.createElement("p");
      errorText.className = "tool-result-error";
      errorText.innerHTML = ICONS.alert;
      errorText.appendChild(document.createTextNode(`转换失败：${result.error}`));
      body.appendChild(errorText);

      if (result.hint) {
        const hint = document.createElement("p");
        hint.className = "tool-result-hint";
        hint.textContent = result.hint;
        body.appendChild(hint);
      }
    }

    item.appendChild(body);

    if (result.url) {
      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "tool-copy";
      copyBtn.innerHTML = ICONS.copy;
      const copyLabel = document.createElement("span");
      copyLabel.className = "tool-copy-text";
      copyLabel.textContent = "复制";
      copyBtn.appendChild(copyLabel);
      copyBtn.addEventListener("click", () => copyText(result.url, copyBtn));
      item.appendChild(copyBtn);
    }

    container.appendChild(item);
  }

  // ── 选项卡切换 ──
  function initTabs() {
    const tabs = document.querySelectorAll(".tool-switch-btn");
    const panels = document.querySelectorAll(".tool-panel");
    if (!tabs.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const name = tab.dataset.tool;
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        panels.forEach((panel) => {
          panel.classList.toggle("is-active", panel.dataset.panel === name);
        });
      });
    });
  }

  // ── 抖音转链 ──
  function initDouyin() {
    const input = document.getElementById("douyin-input");
    const convertBtn = document.getElementById("douyin-convert-btn");
    const clearBtn = document.getElementById("douyin-clear-btn");
    const status = document.getElementById("douyin-status");
    const count = document.getElementById("douyin-count");
    const results = document.getElementById("douyin-results");
    if (!input || !convertBtn) return;

    convertBtn.addEventListener("click", async () => {
      const inputs = splitInput(input.value);
      if (!inputs.length) {
        status.textContent = "请先粘贴至少一条内容。";
        input.focus();
        return;
      }

      results.innerHTML = "";
      status.textContent = "正在转换...";
      count.textContent = "处理中";
      convertBtn.disabled = true;

      for (let i = 0; i < inputs.length; i++) {
        status.textContent = `正在转换 ${i + 1}/${inputs.length}...`;
        const result = await convertDouyinInput(inputs[i]);
        displayResult(results, i, inputs[i], result);
      }

      status.textContent = "转换完成";
      count.textContent = `共 ${inputs.length} 条`;
      convertBtn.disabled = false;
    });

    clearBtn.addEventListener("click", () => {
      input.value = "";
      results.innerHTML = emptyState("还没有转换结果", "粘贴内容后点击「开始转换」，结果会逐条显示在这里，并可直接复制。");
      status.textContent = "";
      count.textContent = "等待转换";
      input.focus();
    });
  }

  // ── 淘宝简链 ──
  function initTaobao() {
    const input = document.getElementById("taobao-input");
    const convertBtn = document.getElementById("taobao-convert-btn");
    const clearBtn = document.getElementById("taobao-clear-btn");
    const status = document.getElementById("taobao-status");
    const count = document.getElementById("taobao-count");
    const results = document.getElementById("taobao-results");
    if (!input || !convertBtn) return;

    convertBtn.addEventListener("click", () => {
      const inputs = splitInput(input.value);
      if (!inputs.length) {
        status.textContent = "请先粘贴至少一条链接。";
        input.focus();
        return;
      }

      results.innerHTML = "";
      status.textContent = "正在生成...";
      count.textContent = "处理中";

      inputs.forEach((line, i) => {
        displayResult(results, i, line, simplifyTaobaoUrl(line));
      });

      status.textContent = "生成完成";
      count.textContent = `共 ${inputs.length} 条`;
    });

    clearBtn.addEventListener("click", () => {
      input.value = "";
      results.innerHTML = emptyState("还没有简化结果", "粘贴链接后点击「生成简链」，结果会逐条显示在这里，并可直接复制。");
      status.textContent = "";
      count.textContent = "等待转换";
      input.focus();
    });
  }

  function emptyState(title, desc) {
    return (
      '<div class="tool-empty">' +
      ICONS.inbox +
      `<p class="tool-empty-title">${title}</p>` +
      `<p class="tool-empty-desc">${desc}</p>` +
      "</div>"
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    initDouyin();
    initTaobao();
  });
})();
