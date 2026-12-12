/**
 * 二级域名申请（/apply/ 页面专属）
 * 静态站点无后端，输入用途后拼接 mailto 链接打开本地邮件客户端
 */

(function () {
  "use strict";

  function initDomainApply() {
    const input = document.getElementById("applyReason");
    const btn = document.getElementById("applyBtn");
    if (!input || !btn) return;

    function send() {
      const reason = input.value.trim();
      const subject = encodeURIComponent("二级域名申请");
      const body = encodeURIComponent(
        reason ? `我想申请一个二级域名，用途如下：\n${reason}` : "我想申请一个二级域名。"
      );
      window.location.href = `mailto:deepwhitex@qq.com?subject=${subject}&body=${body}`;
    }

    btn.addEventListener("click", send);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") send();
    });
  }

  document.addEventListener("DOMContentLoaded", initDomainApply);
})();
