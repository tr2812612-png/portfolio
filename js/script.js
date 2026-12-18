// ===== 1. メニュー開閉処理 =====
(() => {
    const menu = document.querySelector("#site-menu");
    const openButton = document.querySelector(".menu-button");
    const closeButton = document.querySelector(".menu-close");
    const menuLinks = menu ? menu.querySelectorAll(".menu-link") : [];

    if (!menu || !openButton) return;

    function openMenu() {
        menu.classList.add("is-open");
        menu.setAttribute("aria-hidden", "false");
        menu.removeAttribute("inert");
        openButton.setAttribute("aria-expanded", "true");
        if (closeButton) closeButton.focus();
    }

    function closeMenu({ returnFocus = true } = {}) {
        menu.classList.remove("is-open");
        menu.setAttribute("aria-hidden", "true");
        menu.setAttribute("inert", "");
        openButton.setAttribute("aria-expanded", "false");

        if (returnFocus) {
            openButton.focus();
        }
    }

    openButton.addEventListener("click", openMenu);
    if (closeButton) closeButton.addEventListener("click", () => closeMenu());

    menuLinks.forEach((link) => {
        link.addEventListener("click", () => closeMenu({ returnFocus: false }));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menu.classList.contains("is-open")) {
            closeMenu();
        }
    });
})();

// ===== 2. CSS 3D回転の絵本めくり処理 =====
(() => {
    const book = document.getElementById("storybook");
    if (!book) return;

    const sheets = Array.from(book.querySelectorAll(".sheet"));
    const prevBtn = document.getElementById("prevPage");
    const nextBtn = document.getElementById("nextPage");
    const statusEl = document.getElementById("pageStatus");

    const totalSheets = sheets.length;
    let currentIndex = 0; // 0 〜 totalSheets（めくった枚数）

    function updateBook() {
        sheets.forEach((sheet, index) => {
            const isFlipped = index < currentIndex;
            sheet.classList.toggle("is-flipped", isFlipped);

            if (isFlipped) {
                sheet.style.zIndex = index + 1;
            } else {
                sheet.style.zIndex = totalSheets - index;
            }
        });

        if (prevBtn) prevBtn.disabled = currentIndex === 0;
        if (nextBtn) nextBtn.disabled = currentIndex === totalSheets;
        if (statusEl) {
            statusEl.textContent = `${Math.min(currentIndex + 1, totalSheets)} / ${totalSheets}`;
        }
    }

    function goNext() {
        if (currentIndex < totalSheets) {
            currentIndex += 1;
            updateBook();
        }
    }

    function goPrev() {
        if (currentIndex > 0) {
            currentIndex -= 1;
            updateBook();
        }
    }

    sheets.forEach((sheet, index) => {
        sheet.addEventListener("click", () => {
            if (index >= currentIndex) {
                goNext();
            } else {
                goPrev();
            }
        });
    });

    if (nextBtn) nextBtn.addEventListener("click", goNext);
    if (prevBtn) prevBtn.addEventListener("click", goPrev);

    updateBook();
})();
(() => {
    const loadingScreen = document.getElementById("loading-screen");
    const transitionEl = document.getElementById("page-transition");

    const TRANSITION_FLAG_KEY = "rumi_portfolio_from_transition";
    const LEAVE_DELAY = 1800; // 出発時にナマズちゃんを見せる時間（1.8秒）
    const ENTER_HOLD = 450; // 到着後に余韻を持たせてから消す時間

    const MIN_DISPLAY_TIME = 1300; // 初回ローディングの最低表示時間
    const MAX_WAIT_TIME = 3000; // 初回ローディングの最大待ち時間

    let hideTransitionTimer = null;
    let isNavigating = false;

    const hideTransition = () => {
        if (!transitionEl) return;
        clearTimeout(hideTransitionTimer);
        transitionEl.classList.remove("is-active");
        transitionEl.setAttribute("aria-hidden", "true");
    };

    const showTransition = () => {
        if (!transitionEl) return;
        clearTimeout(hideTransitionTimer);
        transitionEl.classList.add("is-active");
        transitionEl.setAttribute("aria-hidden", "false");
    };

    const hideLoadingImmediately = () => {
        if (!loadingScreen) return;
        loadingScreen.style.transition = "none";
        loadingScreen.classList.add("is-hidden");
        loadingScreen.style.pointerEvents = "none";
        // 次フレームで transition 設定を元に戻す
        requestAnimationFrame(() => {
            loadingScreen.style.transition = "";
        });
    };

    // 別ページ遷移からこのページに着いたかどうかを確認
    const cameFromPageTransition =
        sessionStorage.getItem(TRANSITION_FLAG_KEY) === "1";
    if (cameFromPageTransition) {
        sessionStorage.removeItem(TRANSITION_FLAG_KEY);
    }

    // 1. 初回ローディング（#loading-screen）の制御
    if (loadingScreen) {
        if (cameFromPageTransition) {
            // ページ遷移で戻ってきたときは初回ローディングを出さない（ナマズちゃん遷移に任せる）
            hideLoadingImmediately();
        } else {
            const startTime = Date.now();
            let isClosed = false;
            let loadingTimerId = null;

            const closeLoading = () => {
                if (isClosed) return;
                isClosed = true;
                clearTimeout(loadingTimerId);
                loadingScreen.classList.add("is-hidden");
            };

            const scheduleCloseLoading = () => {
                if (isClosed) return;
                const elapsed = Date.now() - startTime;
                const remaining = Math.max(0, MIN_DISPLAY_TIME - elapsed);
                clearTimeout(loadingTimerId);
                loadingTimerId = setTimeout(closeLoading, remaining);
            };

            if (document.readyState === "complete") {
                scheduleCloseLoading();
            } else {
                window.addEventListener("load", scheduleCloseLoading, {
                    once: true,
                });
                setTimeout(closeLoading, MAX_WAIT_TIME);
            }
        }
    }

    // 2. ページ遷移（#page-transition）の到着時演出
    if (transitionEl) {
        hideTransition();

        if (cameFromPageTransition) {
            showTransition();

            const startFadeOut = () => {
                clearTimeout(hideTransitionTimer);
                hideTransitionTimer = setTimeout(hideTransition, ENTER_HOLD);
            };

            if (document.readyState === "complete") {
                startFadeOut();
            } else {
                window.addEventListener("load", startFadeOut, { once: true });
                hideTransitionTimer = setTimeout(hideTransition, 2200);
            }
        }
    }

    // 3. 同一サイト内の別ページリンクをクリックしたときの出発時演出
    document.addEventListener("click", (e) => {
        if (!transitionEl || isNavigating) return;

        const link = e.target.closest("a");
        if (!link) return;

        if (
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey ||
            link.target === "_blank" ||
            link.hasAttribute("download")
        ) {
            return;
        }

        const rawHref = link.getAttribute("href");
        if (
            !rawHref ||
            rawHref.startsWith("#") ||
            rawHref.startsWith("mailto:") ||
            rawHref.startsWith("tel:")
        ) {
            return;
        }

        let targetUrl;
        try {
            targetUrl = new URL(link.href, window.location.href);
        } catch {
            return;
        }

        if (targetUrl.origin !== window.location.origin) return;

        const isSamePageHashOnly =
            targetUrl.pathname === window.location.pathname &&
            targetUrl.search === window.location.search &&
            targetUrl.hash !== "";
        if (isSamePageHashOnly) return;

        e.preventDefault();
        isNavigating = true;
        sessionStorage.setItem(TRANSITION_FLAG_KEY, "1");
        showTransition();

        setTimeout(() => {
            window.location.href = targetUrl.href;
        }, LEAVE_DELAY);
    });

    window.addEventListener("pageshow", () => {
        isNavigating = false;
        hideTransition();
    });
})();
// js/script.js に追記
(() => {
    const floatingAbout = document.querySelector(".floating-about");
    const footer = document.querySelector("footer.footer");
    if (!floatingAbout || !footer) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                floatingAbout.classList.toggle(
                    "is-hidden",
                    entry.isIntersecting,
                );
            });
        },
        { rootMargin: "0px 0px 40px 0px", threshold: 0 },
    );

    observer.observe(footer);
})();
