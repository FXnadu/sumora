/**
 * 全站深浅色主题（通用，配置一次全站生效）
 * - 首次访问跟随系统偏好，手动切换后记住选择
 * - 任何带 data-theme-toggle 的元素都能触发切换
 * - 对外暴露 window.SumoraTheme：get() / set(theme) / toggle() / system()
 */

(function () {
  "use strict";

  const STORAGE_KEY = "sumora-theme";
  const root = document.documentElement;

  function readStored() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function writeStored(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // 忽略隐私模式下的存储异常
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function get() {
    return root.getAttribute("data-theme") || systemTheme();
  }

  function apply(theme, persist) {
    // 切换瞬间禁用页面过渡：避免几十个元素同时做 0.3~0.6s 过渡导致掉帧，下一帧自动恢复
    root.classList.add("theme-switching");
    root.setAttribute("data-theme", theme);
    requestAnimationFrame(() => root.classList.remove("theme-switching"));
    if (persist) writeStored(theme);
  }

  function set(theme) {
    if (theme === "light" || theme === "dark") apply(theme, true);
  }

  function toggle() {
    apply(get() === "dark" ? "light" : "dark", true);
  }

  window.SumoraTheme = { get, set, toggle, system: systemTheme };

  // 事件委托：页面里任意位置加 data-theme-toggle 即可切换，无需额外绑定
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest && event.target.closest("[data-theme-toggle]");
    if (!trigger) return;
    event.preventDefault();
    toggle();
  });

  // 用户没手动选过时，跟随系统深浅色的实时变化
  if (window.matchMedia) {
    const query = window.matchMedia("(prefers-color-scheme: light)");
    const onSystemChange = () => {
      if (!readStored()) apply(systemTheme(), false);
    };
    if (query.addEventListener) query.addEventListener("change", onSystemChange);
    else if (query.addListener) query.addListener(onSystemChange);
  }
})();
