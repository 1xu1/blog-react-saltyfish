"use client";
import { useEffect } from "react";
import { AppProgressBar as ProgressBar, startProgress } from "next-nprogress-bar";

const DEBUG = process.env.NODE_ENV !== "production";

const NprogressProvider = ({ children }) => {
  useEffect(() => {
    if (DEBUG) {
      console.log("[NProgress] provider mounted");
    }

    // AppProgressBar 只在包初始化后发生 DOM 变化时才给 <a> 绑定监听，
    // 首屏已存在的链接可能漏绑；这里用文档级捕获监听兜底，确保所有站内跳转都会启动进度条。
    const handleAnchorClick = (event) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      const anchor = target instanceof Element ? target.closest("a") : null;
      if (!anchor) return;
      if (anchor.target === "_blank") return;
      if (anchor.hasAttribute("download")) return;
      if (
        anchor.getAttribute("data-prevent-nprogress") === "true" ||
        anchor.getAttribute("data-disable-nprogress") === "true"
      ) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("javascript:")) return;

      let url;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // 同页面仅 hash 变化（如锚点、登录弹窗 href="#"）不显示整页进度条
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }

      startProgress();

      if (DEBUG) {
        console.log("[NProgress] click start:", url.href);
        requestAnimationFrame(() => {
          const bar = document.querySelector(".nprogress .bar");
          console.log(
            "[NProgress] .nprogress .bar:",
            bar,
            bar ? `background=${getComputedStyle(bar).backgroundColor}` : "not found"
          );
        });
      }
    };

    document.addEventListener("click", handleAnchorClick, true);
    return () => document.removeEventListener("click", handleAnchorClick, true);
  }, []);

  return (
    <>
      {children}
      <ProgressBar
        height="3px"
        color="#4f46e5"
        stopDelay={150}
        options={{ showSpinner: false, trickleSpeed: 100, minimum: 0.1 }}
      />
    </>
  );
};

export default NprogressProvider;
