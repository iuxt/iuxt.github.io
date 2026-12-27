(() => {
  // source/js/_main/scroll.js
  function updateScrollPercent(currentTop) {
    const percent = btf.getScrollPercent(currentTop, document.body);
    const goUp = document.getElementById("go-up");
    goUp.classList.toggle("show-percent", percent < 95);
    if (percent < 95) goUp.querySelector(".scroll-percent").textContent = percent;
  }
  function initScroll(nav, rightside, showPercent) {
    const header = document.getElementById("page-header");
    const threshold = 56;
    const isShortPage = () => document.body.scrollHeight <= window.innerHeight + threshold;
    if (isShortPage()) {
      rightside.classList.add("rightside-show");
      return;
    }
    let previousTop = 0;
    const onScroll = btf.throttle(() => {
      const top = window.scrollY || document.documentElement.scrollTop;
      const pastHeader = top > threshold;
      rightside.classList.toggle("rightside-show", pastHeader || isShortPage());
      if (pastHeader) {
        header.classList.add("nav-fixed");
        header.classList.toggle("nav-visible", top <= previousTop);
      } else {
        if (top === 0) header.classList.remove("nav-fixed", "nav-visible");
        if (rightside.parentNode === nav) {
          document.getElementById("card-toc")?.classList.remove("open");
          document.getElementById("rightside-config-hide")?.classList.remove("show");
        }
      }
      previousTop = top;
      if (showPercent) updateScrollPercent(top);
    }, 300);
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // source/js/_main/navigation.js
  var contentWidth = (element) => Array.from(element.children).reduce((width, item) => width + item.offsetWidth, 0);
  function initNavigation(nav, rightside) {
    const menus = document.getElementById("menus");
    const bodyWrap = document.getElementById("body-wrap");
    const fixedHeader = document.querySelector("#page-header.fixed");
    const headerWidth = contentWidth(document.querySelector("#blog-info > a")) + contentWidth(menus);
    const adjustMenu = () => {
      const dockTools = fixedHeader && window.innerWidth <= 900 && !bodyWrap.classList.contains("type-404");
      if (dockTools && rightside.parentNode !== nav) {
        nav.insertBefore(rightside, menus);
      } else if (!dockTools && rightside.parentNode === nav) {
        bodyWrap.after(rightside);
        document.getElementById("card-toc")?.classList.remove("open");
      }
      nav.classList.toggle("hide-menu", dockTools || window.innerWidth <= 768 || headerWidth > nav.offsetWidth - 120);
    };
    adjustMenu();
    nav.classList.add("show");
    window.addEventListener("resize", adjustMenu);
    initMobileMenu();
    initSubmenus();
  }
  function initMobileMenu() {
    const trigger = document.getElementById("toggle-menu");
    if (!trigger) return;
    const menu = document.getElementById("sidebar-menus");
    const mask = document.getElementById("menu-mask");
    const closeButton = menu.querySelector("#close-mobile-menu");
    let isOpen = false;
    const onKeydown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else {
        btf.trapFocus(event, menu);
      }
    };
    const open = () => {
      if (isOpen) return;
      isOpen = true;
      btf.overflowPaddingR.add("menu");
      btf.animateIn(mask, "to_show 0.5s");
      menu.inert = false;
      menu.classList.add("open");
      trigger.setAttribute("aria-expanded", "true");
      closeButton.focus({ preventScroll: true });
      document.addEventListener("keydown", onKeydown);
    };
    const close = () => {
      if (!isOpen) return;
      isOpen = false;
      document.removeEventListener("keydown", onKeydown);
      trigger.setAttribute("aria-expanded", "false");
      const focusTarget = btf.isHidden(trigger) ? document.querySelector("#blog-info > a") : trigger;
      focusTarget?.focus({ preventScroll: true });
      menu.inert = true;
      menu.classList.remove("open");
      btf.animateOut(mask, "to_hide 0.5s");
      btf.overflowPaddingR.remove("menu");
    };
    trigger.addEventListener("click", open);
    closeButton.addEventListener("click", close);
    mask.addEventListener("click", close);
    window.addEventListener("resize", () => {
      if (isOpen && btf.isHidden(trigger)) close();
    });
  }
  function initSubmenus() {
    document.querySelectorAll("#sidebar-menus .site-page.group").forEach((button) => {
      button.addEventListener("click", () => {
        const collapsed = button.classList.toggle("hide");
        button.setAttribute("aria-expanded", String(!collapsed));
      });
    });
    document.querySelectorAll("#nav .site-page.group").forEach((button) => {
      const item = button.parentElement;
      const setExpanded = (expanded) => button.setAttribute("aria-expanded", String(expanded));
      let pointerInside = false;
      setExpanded(false);
      item.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "mouse") return;
        pointerInside = true;
        setExpanded(true);
      });
      item.addEventListener("pointerleave", (event) => {
        if (event.pointerType !== "mouse") return;
        pointerInside = false;
        if (!item.contains(document.activeElement)) setExpanded(false);
      });
      button.addEventListener("click", () => setExpanded(button.getAttribute("aria-expanded") !== "true"));
      item.addEventListener("focusout", (event) => {
        if (!item.contains(event.relatedTarget) && !pointerInside) setExpanded(false);
      });
      item.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
          event.preventDefault();
          button.focus();
          setExpanded(false);
        }
      });
    });
  }

  // source/js/_main/rightside.js
  function notifyThemeChange(mode) {
    for (const listener of Object.values(window.globalFn?.themeChange || {})) listener(mode);
  }
  function initRightside(nav, rightside, autoDarkmode) {
    const actions = {
      readmode: () => {
        const $body = document.body;
        const newEle = document.createElement("button");
        const exitReadMode = () => {
          $body.classList.remove("read-mode");
          newEle.remove();
          newEle.removeEventListener("click", exitReadMode);
        };
        $body.classList.add("read-mode");
        newEle.type = "button";
        newEle.className = "exit-readmode";
        newEle.innerHTML = '<i class="fas fa-sign-out-alt"></i>';
        newEle.addEventListener("click", exitReadMode);
        $body.appendChild(newEle);
      },
      darkmode: () => {
        const willChangeMode = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        if (willChangeMode === "dark") {
          btf.activateDarkMode();
        } else {
          btf.activateLightMode();
        }
        btf.saveToLocal.set("theme", willChangeMode, 2);
        notifyThemeChange(willChangeMode);
      },
      "rightside-config": (item) => {
        const hideLayout = item.firstElementChild;
        if (hideLayout.classList.contains("show")) {
          hideLayout.classList.add("status");
          setTimeout(() => {
            hideLayout.classList.remove("status");
          }, 300);
        }
        hideLayout.classList.toggle("show");
      },
      "go-up": () => {
        btf.scrollToDest(0, 500);
      },
      "hide-aside-btn": () => {
        const $htmlDom = document.documentElement.classList;
        const saveStatus = $htmlDom.contains("hide-aside") ? "show" : "hide";
        btf.saveToLocal.set("aside-status", saveStatus, 2);
        $htmlDom.toggle("hide-aside");
      },
      "mobile-toc-button": (p, item) => {
        const tocEle = document.getElementById("card-toc");
        tocEle.style.transition = "transform 0.3s ease-in-out";
        const tocEleHeight = tocEle.clientHeight;
        const btData = item.getBoundingClientRect();
        const tocEleBottom = window.innerHeight - btData.bottom - 30;
        if (rightside.parentNode !== nav && tocEleHeight > tocEleBottom) {
          tocEle.style.transformOrigin = `right ${tocEleHeight - tocEleBottom - btData.height / 2}px`;
        }
        tocEle.classList.toggle("open");
        tocEle.addEventListener("transitionend", () => {
          tocEle.style.cssText = "";
        }, { once: true });
      }
    };
    rightside.addEventListener("click", (e) => {
      const $target = e.target.closest("[id]");
      if ($target && actions[$target.id]) {
        actions[$target.id](e.currentTarget, $target);
      }
    });
    if (autoDarkmode) {
      window.matchMedia?.("(prefers-color-scheme: dark)")?.addEventListener?.("change", (event) => {
        if (btf.saveToLocal.get("theme") === void 0) notifyThemeChange(event.matches ? "dark" : "light");
      });
    }
  }

  // source/js/_main/grid.js
  var loading;
  function loadGrid() {
    if (!loading) {
      loading = btf.getScript(GLOBAL_CONFIG.infinitegrid.js).finally(() => {
        loading = null;
      });
    }
    return loading;
  }
  async function initMasonry() {
    if (!document.querySelector("#recent-posts.masonry")) return;
    if (!window.InfiniteGrid) await loadGrid();
    const masonry = new InfiniteGrid.MasonryInfiniteGrid(".recent-post-items", {
      gap: { horizontal: 10, vertical: 20 },
      useTransform: true,
      useResizeObserver: true
    });
    masonry.renderItems();
  }
  async function initGalleries(root, tabs = false) {
    const elements = root.querySelectorAll(".gallery-container:not(.loaded)");
    if (!elements.length) return;
    if (!window.InfiniteGrid) await loadGrid();
    for (const element of elements) {
      if (!element.isConnected || btf.isHidden(element) || element.classList.contains("loaded")) continue;
      const { button, limit, first, type } = element.dataset;
      const container = element.firstElementChild;
      const content = container.textContent;
      container.textContent = "";
      element.classList.add("loaded");
      try {
        const data = type === "url" ? await fetchUrl(content) : JSON.parse(content);
        if (!element.isConnected) continue;
        runJustifiedGallery(container, data, {
          isButton: button === "true",
          limit: parseInt(limit, 10),
          firstLimit: parseInt(first, 10),
          tabs
        });
      } catch (error) {
        console.error("Gallery data parsing failed:", error);
      }
    }
  }
  var fetchUrl = async (url) => {
    try {
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error("Failed to fetch URL:", error);
      return [];
    }
  };
  var runJustifiedGallery = (container, data, config) => {
    const { isButton, limit, firstLimit, tabs } = config;
    const dataLength = data.length;
    const maxGroupKey = Math.ceil((dataLength - firstLimit) / limit + 1);
    const igConfig = {
      gap: 5,
      isConstantSize: true,
      sizeRange: [150, 600],
      useTransform: true
    };
    const ig = new InfiniteGrid.JustifiedInfiniteGrid(container, igConfig);
    let isLayoutHidden = false;
    const sanitizeString = (str) => str && str.replace(/"/g, "&quot;") || "";
    const createImageItem = (item) => {
      const alt = item.alt ? `alt="${sanitizeString(item.alt)}"` : "";
      const title = item.title ? `title="${sanitizeString(item.title)}"` : "";
      return `<div class="item">
      <img src="${item.url}" data-grid-maintained-target="true" ${alt} ${title} />
    </div>`;
    };
    const getItems = (nextGroupKey, count, isFirst = false) => {
      const startIndex = isFirst ? (nextGroupKey - 1) * count : (nextGroupKey - 2) * count + firstLimit;
      return data.slice(startIndex, startIndex + count).map(createImageItem);
    };
    const addLoadMoreButton = (container2) => {
      const button = document.createElement("button");
      button.innerHTML = `${GLOBAL_CONFIG.infinitegrid.buttonText}<i class="fa-solid fa-arrow-down"></i>`;
      button.addEventListener("click", () => {
        button.remove();
        btf.setLoading.add(container2);
        appendItems(ig.getGroups().length + 1, limit);
      }, { once: true });
      container2.insertAdjacentElement("afterend", button);
    };
    const appendItems = (nextGroupKey, count, isFirst) => {
      ig.append(getItems(nextGroupKey, count, isFirst), nextGroupKey);
    };
    const handleRenderComplete = (e) => {
      if (tabs) {
        const parentNode = container.parentNode;
        if (isLayoutHidden) {
          parentNode.style.visibility = "visible";
        }
        if (container.offsetHeight === 0) {
          parentNode.style.visibility = "hidden";
          isLayoutHidden = true;
        }
      }
      const { updated, isResize, mounted } = e;
      if (!updated.length || !mounted.length || isResize) return;
      btf.loadLightbox(container.querySelectorAll("img:not(.no-lightbox)"));
      if (ig.getGroups().length === maxGroupKey) {
        btf.setLoading.remove(container);
        !tabs && ig.off("renderComplete", handleRenderComplete);
        return;
      }
      if (isButton) {
        btf.setLoading.remove(container);
        addLoadMoreButton(container);
      }
    };
    const handleRequestAppend = btf.debounce((e) => {
      const nextGroupKey = (+e.groupKey || 0) + 1;
      if (nextGroupKey === 1) appendItems(nextGroupKey, firstLimit, true);
      else appendItems(nextGroupKey, limit);
      if (nextGroupKey === maxGroupKey) ig.off("requestAppend", handleRequestAppend);
    }, 300);
    btf.setLoading.add(container);
    ig.on("renderComplete", handleRenderComplete);
    if (isButton) {
      appendItems(1, firstLimit, true);
    } else {
      ig.on("requestAppend", handleRequestAppend);
      ig.renderItems();
    }
  };

  // source/js/_main/page.js
  function initPage(config, pageType) {
    initMasonry();
    if (config.copyright) initCopyright(config.copyright);
    if (pageType === "post") {
      showOutdateNotice();
      if (config.relativeDate.post) displayRelativeDates("#post-meta time");
      return;
    }
    if (config.relativeDate.homepage) displayRelativeDates("#recent-posts time");
    initSidebarCards(config.runtime);
    if (pageType === "home") {
      document.getElementById("scroll-down")?.addEventListener("click", () => {
        btf.scrollToDest(document.getElementById("content-inner").offsetTop, 300);
      });
    }
  }
  function initCopyright({ limitCount, languages }) {
    document.body.addEventListener("copy", (event) => {
      event.preventDefault();
      let text = window.getSelection().toString();
      if (text.length > limitCount) {
        text += `


${languages.author}
${languages.link}${window.location.href}
${languages.source}
${languages.info}`;
      }
      const clipboard = event.clipboardData || window.clipboardData;
      clipboard.setData("text", text);
    });
  }
  function initSidebarCards(runtimeUnit) {
    const runtime = document.getElementById("runtimeshow");
    if (runtime && runtimeUnit) {
      runtime.textContent = `${btf.diffDate(runtime.getAttribute("data-publishDate"))} ${runtimeUnit}`;
    }
    const lastPush = document.getElementById("last-push-date");
    if (lastPush) lastPush.textContent = btf.diffDate(lastPush.getAttribute("data-lastPushDate"), true);
    document.querySelector("#aside-cat-list.expandBtn")?.addEventListener("click", (event) => {
      if (event.target.nodeName === "I") {
        event.preventDefault();
        event.target.parentNode.classList.toggle("expand");
      }
    }, true);
  }
  function showOutdateNotice() {
    const notice = document.getElementById("post-outdate-notice");
    if (!notice) return;
    const { limitDay, messagePrev, messageNext, postUpdate } = JSON.parse(notice.getAttribute("data"));
    const diffDay = btf.diffDate(postUpdate);
    if (diffDay >= limitDay) {
      notice.textContent = `${messagePrev} ${diffDay} ${messageNext}`;
      notice.hidden = false;
    }
  }
  function displayRelativeDates(selector) {
    document.querySelectorAll(selector).forEach((item) => {
      item.textContent = btf.diffDate(item.getAttribute("datetime"), true);
      item.style.display = "inline";
    });
  }

  // source/js/_main/tabs.js
  function initTabs(article, signal) {
    for (const tab of article.querySelectorAll(".tabs")) {
      const nav = tab.firstElementChild;
      nav.addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button || button.classList.contains("active")) return;
        activateTab(nav, [...nav.children].indexOf(button));
      }, { signal });
      tab.lastElementChild.addEventListener("click", (event) => {
        if (event.target.closest("button")) btf.scrollToDest(btf.getEleTop(tab), 300);
      }, { signal });
    }
  }
  function revealTabTarget(target) {
    const panels = [];
    const selector = "#article-container .tabs > .tab-contents > .tab-item-content";
    for (let panel = target.closest(selector); panel; panel = panel.parentElement.closest(selector)) {
      panels.unshift(panel);
    }
    if (!panels.length) return false;
    for (const panel of panels) {
      if (panel.classList.contains("active")) continue;
      const contents = panel.parentElement;
      activateTab(contents.previousElementSibling, [...contents.children].indexOf(panel));
    }
    for (const element of [target.closest("#content-inner"), ...panels]) {
      element?.getAnimations?.().forEach((animation) => {
        if (animation.animationName === "bottom-top" || animation.animationName === "tabshow") animation.finish();
      });
    }
    return true;
  }
  function activateTab(nav, index) {
    const buttons = [...nav.children];
    const panels = [...nav.nextElementSibling.children];
    if (!buttons[index] || !panels[index]) return;
    buttons.forEach((button, i) => button.classList.toggle("active", i === index));
    nav.classList.remove("no-default");
    panels.forEach((panel, i) => panel.classList.toggle("active", i === index));
    initGalleries(panels[index], true);
  }

  // source/js/_main/headings.js
  function getHeadingId(link) {
    const hash = link.hash.slice(1);
    try {
      return decodeURIComponent(hash);
    } catch {
      return hash;
    }
  }
  function revealHashTarget() {
    if (!window.location.hash) return;
    const target = document.getElementById(getHeadingId(window.location));
    if (target && revealTabTarget(target)) target.scrollIntoView();
  }
  function initToc(card, signal) {
    const toc = card.querySelector(".toc-content");
    const links = new Map(Array.from(toc.querySelectorAll(".toc-link"), (link) => [getHeadingId(link), link]));
    const percentage = card.querySelector(".toc-percentage");
    const expanded = toc.classList.contains("is-expand");
    toc.style.display = "block";
    toc.addEventListener("click", (event) => {
      const link = event.target.closest(".toc-link");
      if (!link) return;
      const heading = document.getElementById(getHeadingId(link));
      if (!heading) return;
      event.preventDefault();
      revealTabTarget(heading);
      btf.scrollToDest(btf.getEleTop(heading), 300);
      if (window.innerWidth <= 900) card.classList.remove("open");
    }, { signal });
    function activate(id) {
      toc.querySelectorAll(".active").forEach((item) => item.classList.remove("active"));
      const link = links.get(id);
      if (!link) return;
      link.classList.add("active");
      if (!expanded) {
        for (let parent = link.parentElement; parent && !parent.matches(".toc"); parent = parent.parentElement) {
          if (parent.matches("li")) parent.classList.add("active");
        }
      }
      setTimeout(() => {
        if (!signal.aborted) toc.scrollTop = link.offsetTop - (toc.clientHeight - link.clientHeight) / 2;
      }, 0);
    }
    return { links, percentage, activate };
  }
  function currentHeading(article, top, toc) {
    if (top <= 0) return "";
    let id = "";
    for (const heading of article.querySelectorAll("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]")) {
      if (!heading.getClientRects().length) continue;
      if (heading.getBoundingClientRect().top > 80) break;
      if (!toc || toc.links.has(heading.id)) id = heading.id;
    }
    return id;
  }
  function initHeadings(article, { isToc, isAnchor, showPercent }, signal) {
    revealHashTarget();
    window.addEventListener("hashchange", revealHashTarget, { signal });
    const card = isToc && document.getElementById("card-toc");
    if (!card && !isAnchor) return;
    const toc = card && initToc(card, signal);
    let activeHeading = "";
    const update = btf.throttle(() => {
      if (signal.aborted) return;
      const top = window.scrollY || document.documentElement.scrollTop;
      if (toc && showPercent) toc.percentage.textContent = btf.getScrollPercent(top, article);
      const id = currentHeading(article, top, toc);
      if (activeHeading === id) return;
      activeHeading = id;
      if (isAnchor) btf.updateAnchor(id ? "#" + encodeURIComponent(id) : "");
      if (toc) toc.activate(id);
    }, 100);
    window.addEventListener("scroll", update, { passive: true, signal });
    window.addEventListener("resize", update, { signal });
    if (typeof ResizeObserver === "function") {
      const observer = new ResizeObserver(update);
      observer.observe(article);
      signal.addEventListener("abort", () => observer.disconnect(), { once: true });
    }
    update();
  }

  // source/js/_main/highlight.js
  function showCopyNotice(ele, text) {
    const newEle = document.createElement("div");
    newEle.className = "copy-notice";
    newEle.textContent = text;
    document.body.appendChild(newEle);
    const buttonRect = ele.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
    const halfWidth = newEle.offsetWidth / 2;
    const centerLeft = buttonRect.left + scrollLeft + buttonRect.width / 2;
    const finalLeft = Math.max(halfWidth + 10, Math.min(window.innerWidth - halfWidth - 10, centerLeft));
    const normalTop = buttonRect.top + scrollTop - 40;
    const shouldShowBelow = buttonRect.top < 60 || normalTop < 10;
    const topValue = shouldShowBelow ? buttonRect.top + scrollTop + buttonRect.height + 10 : normalTop;
    newEle.style.cssText = `
    top: ${topValue + 10}px;
    left: ${finalLeft}px;
    transform: translateX(-50%);
    opacity: 0;
    transition: opacity 0.3s ease, top 0.3s ease;
  `;
    requestAnimationFrame(() => {
      newEle.style.opacity = "1";
      newEle.style.top = `${topValue}px`;
    });
    setTimeout(() => {
      newEle.style.opacity = "0";
      newEle.style.top = `${topValue + 10}px`;
      setTimeout(() => newEle.remove(), 300);
    }, 800);
  }
  function getActualHeight(item) {
    if (item.offsetHeight > 0) return item.offsetHeight;
    const hiddenElements = /* @__PURE__ */ new Map();
    const fix = () => {
      let current = item;
      while (current !== document.body && current != null) {
        if (window.getComputedStyle(current).display === "none") {
          hiddenElements.set(current, current.getAttribute("style") || "");
        }
        current = current.parentNode;
      }
      const style = "visibility: hidden !important; display: block !important;";
      hiddenElements.forEach((originalStyle, elem) => {
        elem.setAttribute("style", originalStyle ? originalStyle + ";" + style : style);
      });
    };
    const restore = () => {
      hiddenElements.forEach((originalStyle, elem) => {
        if (originalStyle === "") elem.removeAttribute("style");
        else elem.setAttribute("style", originalStyle);
      });
    };
    fix();
    const height = item.offsetHeight;
    restore();
    return height;
  }
  async function copyCode(button, selector, messages) {
    const figure = button.closest("figure.highlight");
    const code = figure.querySelector(selector);
    if (!code) return;
    figure.classList.add("copy-true");
    const text = code.innerText;
    figure.classList.remove("copy-true");
    try {
      await navigator.clipboard.writeText(text);
      showCopyNotice(button, messages.success);
    } catch (err) {
      console.error("Failed to copy: ", err);
      showCopyNotice(button, messages.noSupport);
    }
  }
  function toggleFullpage(button) {
    const figure = button.closest("figure.highlight");
    const fullpage = figure.classList.toggle("code-fullpage");
    document.body.style.overflow = fullpage ? "hidden" : "";
    button.classList.toggle("fa-down-left-and-up-right-to-center", fullpage);
    button.classList.toggle("fa-up-right-and-down-left-from-center", !fullpage);
  }
  function createToolbar(options, shrink, messages, language) {
    const toolbar = document.createElement("div");
    toolbar.className = "highlight-tools";
    toolbar.classList.toggle("closed", shrink === true);
    toolbar.innerHTML = '<div class="macStyle"><div class="mac-close"></div><div class="mac-minimize"></div><div class="mac-maximize"></div></div>';
    function addIcon(className, onClick) {
      const icon = document.createElement("i");
      icon.className = className;
      icon.addEventListener("click", () => onClick(icon));
      toolbar.appendChild(icon);
    }
    if (shrink !== void 0) addIcon("fas fa-angle-down expand", () => toolbar.classList.toggle("closed"));
    if (options.highlightLang) {
      const label = document.createElement("div");
      label.className = "code-lang";
      label.textContent = language;
      toolbar.appendChild(label);
    }
    if (options.highlightCopy) {
      const selector = options.plugin === "highlight.js" ? "table .code pre" : "pre code";
      addIcon("fas fa-paste copy-button", (button) => copyCode(button, selector, messages));
    }
    if (options.highlightFullpage) addIcon("fa-solid fa-up-right-and-down-left-from-center fullpage-button", toggleFullpage);
    return toolbar;
  }
  var processedBlocks = /* @__PURE__ */ new WeakSet();
  function initCodeBlocks(options, shrink, messages) {
    if (!options) return;
    const { highlightCopy, highlightLang, highlightHeightLimit, highlightFullpage, highlightMacStyle, plugin } = options;
    const showTools = highlightCopy || highlightLang || shrink !== void 0 || highlightFullpage || highlightMacStyle;
    if (!showTools && !highlightHeightLimit) return;
    const isHighlightJs = plugin === "highlight.js";
    const blocks = isHighlightJs ? document.querySelectorAll("figure.highlight") : Array.from(document.querySelectorAll('code[class*="language-"]'), (code) => code.parentElement);
    for (const block of blocks) {
      if (processedBlocks.has(block)) continue;
      processedBlocks.add(block);
      if (!isHighlightJs) btf.wrap(block, "figure", { class: "highlight default" });
      const fragment = document.createDocumentFragment();
      if (showTools) {
        const language = isHighlightJs ? block.classList[1] === "plain" ? "Code" : block.classList[1] || "Code" : block.querySelector("code").className.replace("language-", "");
        fragment.appendChild(createToolbar(options, shrink, messages, language));
      }
      if (highlightHeightLimit && getActualHeight(block) > highlightHeightLimit + 30) {
        const expand = document.createElement("div");
        expand.className = "code-expand-btn";
        expand.innerHTML = '<i class="fas fa-angle-double-down"></i>';
        expand.addEventListener("click", () => expand.classList.toggle("expand-done"));
        fragment.appendChild(expand);
      }
      if (isHighlightJs) block.prepend(fragment);
      else block.before(fragment);
    }
  }

  // source/js/_main/article.js
  var captionedImages = /* @__PURE__ */ new WeakSet();
  function addCaptions(article) {
    for (const image of article.querySelectorAll("img")) {
      const text = image.title || image.alt;
      if (!text || captionedImages.has(image)) continue;
      const caption = document.createElement("div");
      caption.className = "img-alt text-center";
      caption.textContent = text;
      image.after(caption);
      captionedImages.add(image);
    }
  }
  function initHiddenContent(article, signal) {
    for (const button of article.querySelectorAll(".hide-button:not(.open)")) {
      button.addEventListener("click", () => {
        button.classList.add("open");
        initGalleries(button.nextElementSibling);
      }, { once: true, signal });
    }
  }
  function initArticle(config, page) {
    let bindings;
    function refresh() {
      bindings?.abort();
      initCodeBlocks(config.highlight, page.isHighlightShrink, config.copy);
      const article = document.getElementById("article-container");
      if (!article) return btf.loadLightbox([]);
      bindings = new AbortController();
      const { signal } = bindings;
      if (config.isPhotoFigcaption) addCaptions(article);
      initGalleries(article);
      btf.loadLightbox(article.querySelectorAll("img:not(.no-lightbox)"));
      for (const table of article.querySelectorAll("table")) {
        if (!table.closest(".highlight, .table-wrap")) btf.wrap(table, "div", { class: "table-wrap" });
      }
      initHiddenContent(article, signal);
      initTabs(article, signal);
      initHeadings(article, {
        isToc: page.isToc,
        isAnchor: config.isAnchor,
        showPercent: config.percent.toc
      }, signal);
    }
    refresh();
    window.addEventListener("hexo-blog-decrypt", () => {
      refresh();
      for (const listener of Object.values(window.globalFn?.encrypt || {})) listener();
    });
  }

  // source/js/_main/index.js
  document.addEventListener("DOMContentLoaded", () => {
    const nav = document.getElementById("nav");
    const rightside = document.getElementById("rightside");
    initNavigation(nav, rightside);
    initRightside(nav, rightside, GLOBAL_CONFIG.autoDarkmode);
    initPage(GLOBAL_CONFIG, GLOBAL_CONFIG_SITE.pageType);
    initScroll(nav, rightside, GLOBAL_CONFIG.percent.rightside);
    initArticle(GLOBAL_CONFIG, GLOBAL_CONFIG_SITE);
  });
})();
