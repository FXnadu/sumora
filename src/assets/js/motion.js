/**
 * 全站共享动效 (GSAP)
 * - 入场动画
 * - 滚动显现
 * - 轨道呼吸
 * 页面里没有对应元素时自动跳过，可安全地全站引入。
 */

(function () {
  "use strict";

  function prefersReducedMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // ── 入场动画 ──
  function initEntrance() {
    const hero = document.querySelector(".hero-content");
    if (!hero) return;

    const subtitle = document.querySelector(".hero-subtitle");
    const actions = document.querySelector(".hero-actions");

    if (!prefersReducedMotion()) {
      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });

      tl.from(hero, { opacity: 0, duration: 0.4 });

      if (subtitle) {
        tl.from(subtitle, { opacity: 0, y: 18, duration: 0.6, ease: "power2.out", clearProps: "all" }, "-=0.35");
      }

      if (actions) {
        tl.from(actions, { opacity: 0, y: 14, duration: 0.55, ease: "power2.out", clearProps: "all" }, "-=0.25");
      }
    }
  }

  // ── 滚动显现 (ScrollTrigger) ──
  function initScrollReveal() {
    const selectors = [".section-head", ".site-list-item"];
    const elements = document.querySelectorAll(selectors.join(","));
    if (!elements.length) return;

    if (prefersReducedMotion()) {
      elements.forEach((el) => el.style.opacity = "1");
      return;
    }

    elements.forEach((el, index) => {
      gsap.fromTo(el,
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "power2.out",
          delay: index * 0.06,
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );
    });
  }

  // ── 轨道呼吸动画 (GSAP) ──
  // 直接作用于居中的 .orbit-system（≤900px）而非全屏容器，
  // 合成层尺寸大幅缩小；且离屏时暂停，回到视口再恢复，视觉效果不变。
  function initOrbitAnimation() {
    const svg = document.querySelector(".orbit-system");
    if (!svg) return;
    if (prefersReducedMotion()) return;

    const tween = gsap.to(svg, {
      scale: 1.03,
      rotation: 2,
      duration: 16,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

    // hero 不可见时暂停呼吸动画，可见时恢复（离屏零开销）
    ScrollTrigger.create({
      trigger: svg,
      start: "top bottom",
      end: "bottom top",
      onEnter: () => tween.play(),
      onLeave: () => tween.pause(),
      onEnterBack: () => tween.play(),
      onLeaveBack: () => tween.pause(),
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initEntrance();
    initScrollReveal();
    initOrbitAnimation();
  });
})();
