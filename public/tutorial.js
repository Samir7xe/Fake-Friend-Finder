/* Real Friend Finder - Visual Tutorial */
(() => {
  "use strict";

  const NEW_USER_KEY = "rff_tutorial_new_user_v2";
  const START_DELAY = 2500;
  const POINTER_IDLE = 10000;
  const WAVE_IDLE = 15000;
  const CYCLE_DELAY = 1700;

  let isNewUser = localStorage.getItem(NEW_USER_KEY) !== "done";
  let flow = "";
  let step = "";
  let currentPage = "";
  let currentTarget = null;
  let active = false;
  let waveMode = false;
  let pointerMode = true;
  let pointerTimer = null;
  let waveTimer = null;
  let startTimer = null;
  let cycleTimer = null;
  let scoreTimer = null;
  let questionSeen = new Set();
  let answerSeen = new Set();
  let ignoreShown = 0;
  let creatorAnswerIndex = 0;
  let friendAnswerIndex = 0;
  let genderIndex = 0;
  let countIndex = 0;
  let lastScrollY = window.scrollY;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function visible(el) {
    if (!el || !el.isConnected || el.disabled) return false;
    if (el.closest(".hidden,[hidden]")) return false;

    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);

    return rect.width > 0 &&
      rect.height > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity) !== 0;
  }

  function getPage() {
    return $(".view:not(.hidden)")?.id || "";
  }

  function createUI() {
    if ($("#rffTutorialLayer")) return;

    const layer = document.createElement("div");
    layer.id = "rffTutorialLayer";

    layer.innerHTML = `
      <div class="rff-tutorial-wave" aria-hidden="true"></div>
      <div class="rff-tutorial-hand" aria-hidden="true">👆</div>
    `;

    document.body.appendChild(layer);
  }

  function handPosition(target) {
    const rect = target.getBoundingClientRect();
    const hand = $(".rff-tutorial-hand", $("#rffTutorialLayer"));

    if (!hand) return;

    const handWidth = 44;
    const handHeight = 52;

    const left = rect.left + rect.width / 2 - handWidth / 2;
    const top = rect.top - handHeight + 9;

    hand.style.left =
      Math.max(2, Math.min(innerWidth - handWidth - 2, left)) + "px";

    hand.style.top =
      Math.max(2, Math.min(innerHeight - handHeight - 2, top)) + "px";
  }

  function placeHand(target) {
    if (!visible(target)) {
      hideGuide();
      return;
    }

    createUI();
    currentTarget = target;

    const layer = $("#rffTutorialLayer");
    const rect = target.getBoundingClientRect();

    layer.style.setProperty(
      "--rff-target-x",
      (rect.left + rect.width / 2) + "px"
    );

    layer.style.setProperty(
      "--rff-target-y",
      (rect.top + rect.height / 2) + "px"
    );

    handPosition(target);

    layer.classList.add("is-active");
    layer.classList.toggle("pointer-only", pointerMode);
    layer.classList.toggle("wave-active", waveMode);
  }

  function hideGuide() {
    const layer = $("#rffTutorialLayer");

    if (layer) {
      layer.classList.remove(
        "is-active",
        "wave-active",
        "pointer-only"
      );
    }

    currentTarget = null;
    active = false;
    waveMode = false;
    pointerMode = true;
  }

  function showTarget(target, options = {}) {
    if (!visible(target)) return false;

    active = true;
    pointerMode = options.pointerOnly !== false;
    waveMode = options.wave === true;

    currentTarget = target;

    requestAnimationFrame(() => {
      if (visible(target) && currentTarget === target) {
        placeHand(target);
      }
    });

    return true;
  }

  function showSelector(selector, options = {}) {
    return showTarget($(selector), options);
  }

  function stopCycle() {
    clearInterval(cycleTimer);
    cycleTimer = null;
  }

  function cycleTargets(getTargets, getIndex, setIndex) {
    stopCycle();

    const point = () => {
      const targets = getTargets().filter(visible);

      if (!targets.length) {
        hideGuide();
        return;
      }

      const index = getIndex() % targets.length;

      showTarget(targets[index], {
        pointerOnly: true
      });

      setIndex((index + 1) % targets.length);
    };

    point();

    cycleTimer = setInterval(() => {
      if (!isNewUser || !flow) {
        stopCycle();
        return;
      }

      point();
    }, CYCLE_DELAY);
  }

  function importantButton() {
    const page = getPage();

    if (page === "home") {
      return $("#websiteModeBtn");
    }

    if (page === "websiteMode") {
      return $("#ffStart") ||
        $("#ffShare") ||
        $("#ffIgnore") ||
        $("#ffQuestionArea [data-ff-answer]");
    }

    if (page === "friendPlayView") {
      return $("#friendStartButton") ||
        $("#friendResultHome") ||
        $("#friendPlayContent [data-answer-index]");
    }

    return null;
  }

  function resetIdle() {
    clearTimeout(pointerTimer);
    clearTimeout(waveTimer);

    if (getPage() === "admin") return;

    if (!isNewUser) {
      hideGuide();

      pointerTimer = setTimeout(() => {
        if (
          ["home", "websiteMode", "friendPlayView"].includes(getPage())
        ) {
          showTarget(importantButton(), {
            pointerOnly: true
          });
        }
      }, POINTER_IDLE);
    }

    waveTimer = setTimeout(() => {
      if (
        !["home", "websiteMode", "friendPlayView"].includes(getPage())
      ) {
        return;
      }

      const target =
        currentTarget && visible(currentTarget)
          ? currentTarget
          : importantButton();

      if (target) {
        showTarget(target, {
          pointerOnly: false,
          wave: true
        });
      }
    }, WAVE_IDLE);
  }

  function finishNewUserTutorial() {
    isNewUser = false;

    localStorage.setItem(NEW_USER_KEY, "done");

    flow = "";
    step = "";

    stopCycle();
    hideGuide();
    resetIdle();
  }

  function waitFor(selector, callback, timeout = 30000) {
    const started = Date.now();

    const check = () => {
      const target = $(selector);

      if (visible(target)) {
        callback(target);
      } else if (Date.now() - started < timeout) {
        setTimeout(check, 300);
      }
    };

    check();
  }

  function startHomeGuide() {
    flow = "home";
    step = "home";

    waitFor("#websiteModeBtn", target => {
      showTarget(target, {
        pointerOnly: true
      });
    });
  }

  function startCreatorGuide() {
    flow = "creator";
    step = "creator-name";

    questionSeen.clear();
    ignoreShown = 0;
    creatorAnswerIndex = 0;

    waitFor("#friendCreatorName", target => {
      showTarget(target, {
        pointerOnly: true
      });
    });
  }

  function startFriendGuide() {
    flow = "friend";
    step = "friend-name";

    answerSeen.clear();
    friendAnswerIndex = 0;

    waitFor("#friendPlayerName", target => {
      showTarget(target, {
        pointerOnly: true
      });
    });
  }

  function showCreatorNext() {
    step = "creator-next-name";

    if (!showSelector("#ffStart", {
      pointerOnly: true
    })) {
      hideGuide();
    }
  }

  function onCreatorSetupChange() {
    if (flow !== "creator" || !isNewUser) return;

    if (step === "creator-gender") {
      const choices = $$("#ffSetupStep [data-gender]").filter(visible);

      const selected = choices.find(el =>
        el.classList.contains("selected")
      );

      if (selected) {
        stopCycle();
        step = "creator-next-gender";

        showSelector("#ffStart", {
          pointerOnly: true
        });
      } else {
        cycleTargets(
          () => $$("#ffSetupStep [data-gender]"),
          () => genderIndex,
          value => {
            genderIndex = value;
          }
        );
      }

      return;
    }

    if (step === "creator-count") {
      const choices = $$("#ffSetupStep [data-count]").filter(visible);

      const selected = choices.find(el =>
        el.classList.contains("selected")
      );

      if (selected) {
        stopCycle();
        step = "creator-next-count";

        showSelector("#ffStart", {
          pointerOnly: true
        });
      } else {
        cycleTargets(
          () => $$("#ffSetupStep [data-count]"),
          () => countIndex,
          value => {
            countIndex = value;
          }
        );
      }
    }
  }

  function onCreatorQuestion() {
    if (flow !== "creator" || !isNewUser) return;

    const question = $(".ff-question-board-card");

    if (!visible(question)) return;

    const number = Number(
      $(".ff-question-leaf", question)?.textContent?.trim() || "1"
    );

    const options = $$("#ffQuestionArea [data-ff-answer]")
      .filter(visible);

    if (!options.length) {
      hideGuide();
      return;
    }

    const key = String(number);

    if (!questionSeen.has(key)) {
      questionSeen.add(key);
      creatorAnswerIndex = 0;
    }

    cycleTargets(
      () => $$("#ffQuestionArea [data-ff-answer]"),
      () => creatorAnswerIndex,
      value => {
        creatorAnswerIndex = value;
      }
    );

    const ignore = $("#ffIgnore", question);

    if (
      number > 1 &&
      visible(ignore) &&
      ignoreShown < 2 &&
      !question.dataset.rffIgnoreConsidered
    ) {
      question.dataset.rffIgnoreConsidered = "1";

      if (Math.random() < 0.45) {
        ignoreShown++;

        setTimeout(() => {
          if (
            flow === "creator" &&
            isNewUser &&
            visible(ignore)
          ) {
            showTarget(ignore, {
              pointerOnly: true
            });
          }
        }, 1300);
      }
    }
  }

  function onShareScreen() {
    if (flow !== "creator" || !isNewUser) return;

    const share = $("#ffShare");

    if (visible(share)) {
      step = "share";

      showTarget(share, {
        pointerOnly: true
      });
    }
  }

  function onFriendQuestion() {
    if (flow !== "friend" || !isNewUser) return;

    const buttons = $$("#friendPlayContent [data-answer-index]")
      .filter(visible);

    if (!buttons.length) {
      hideGuide();
      return;
    }

    const key =
      $(".ff-board-question", $("#friendPlayContent"))?.textContent?.trim()
      || String(answerSeen.size);

    if (!answerSeen.has(key)) {
      answerSeen.add(key);
      friendAnswerIndex = 0;
    }

    cycleTargets(
      () => $$("#friendPlayContent [data-answer-index]"),
      () => friendAnswerIndex,
      value => {
        friendAnswerIndex = value;
      }
    );
  }

  function onFriendScore() {
    if (flow !== "friend" || !isNewUser) return;

    const target = $("#friendResultHome");

    if (!visible(target)) return;

    clearTimeout(scoreTimer);

    scoreTimer = setTimeout(() => {
      if (visible(target)) {
        showTarget(target, {
          pointerOnly: true
        });
      }
    }, 1200);
  }

  function onPageChange() {
    const page = getPage();

    if (!page || page === currentPage) return;

    currentPage = page;

    clearTimeout(startTimer);
    stopCycle();

    if (isNewUser && page === "home") {
      flow = "home";

      startTimer = setTimeout(
        startHomeGuide,
        START_DELAY
      );
    } else if (!isNewUser) {
      resetIdle();
    }
  }

  function handleNewUserClick(event) {
    if (!isNewUser) return;

    const clicked = event.target.closest("button,input");
    const anyClick = event.target;

    if (flow === "creator" && step === "creator-name") {
      if (anyClick) {
        stopCycle();

        if (clicked && clicked.id === "ffStart") {
          step = "creator-gender";
          genderIndex = 0;

          setTimeout(onCreatorSetupChange, 220);
        } else {
          showCreatorNext();
        }
      }

      return;
    }

    if (!clicked) return;

    if (
      flow === "home" &&
      clicked.id === "websiteModeBtn"
    ) {
      flow = "creator";
      step = "creator-name";

      setTimeout(startCreatorGuide, 350);
      return;
    }

    if (flow === "creator") {
      if (clicked.id === "ffStart") {
        stopCycle();

        if (step === "creator-next-name") {
          step = "creator-gender";
          genderIndex = 0;

          setTimeout(onCreatorSetupChange, 180);
        } else if (step === "creator-next-gender") {
          step = "creator-count";
          countIndex = 0;

          setTimeout(onCreatorSetupChange, 180);
        } else if (step === "creator-next-count") {
          step = "creator-questions";

          setTimeout(onCreatorQuestion, 350);
        }

        return;
      }

      if (clicked.matches("[data-gender]")) {
        stopCycle();

        setTimeout(onCreatorSetupChange, 100);
        return;
      }

      if (clicked.matches("[data-count]")) {
        stopCycle();

        setTimeout(onCreatorSetupChange, 100);
        return;
      }

      if (clicked.matches("[data-ff-answer],#ffIgnore")) {
        stopCycle();

        setTimeout(onCreatorQuestion, 400);
        setTimeout(onShareScreen, 600);
        return;
      }

      if (
        clicked.id === "ffShare" ||
        clicked.id === "ffCopyLink" ||
        clicked.id === "ffWhatsApp" ||
        clicked.id === "ffInstagram" ||
        clicked.id === "ffFacebook" ||
        clicked.id === "ffMessenger" ||
        clicked.id === "ffTelegram"
      ) {
        finishNewUserTutorial();
        return;
      }
    }

    if (flow === "friend") {
      if (clicked.id === "friendStartButton") {
        stopCycle();

        setTimeout(onFriendQuestion, 550);
        return;
      }

      if (clicked.matches("[data-answer-index]")) {
        stopCycle();

        setTimeout(onFriendQuestion, 400);
        setTimeout(onFriendScore, 650);
        return;
      }

      if (clicked.id === "friendResultHome") {
        finishNewUserTutorial();
      }
    }
  }

  document.addEventListener("click", event => {
    resetIdle();
    handleNewUserClick(event);
  }, true);

  document.addEventListener("input", event => {
    if (
      event.target.id === "friendCreatorName" &&
      flow === "creator" &&
      step === "creator-name"
    ) {
      return;
    }

    if (
      event.target.id === "friendPlayerName" &&
      flow === "friend" &&
      event.target.value.trim()
    ) {
      showSelector("#friendStartButton", {
        pointerOnly: true
      });
    }
  }, true);

  window.addEventListener("scroll", () => {
    const direction =
      window.scrollY >= lastScrollY ? "down" : "up";

    lastScrollY = window.scrollY;

    if (currentTarget && active && visible(currentTarget)) {
      requestAnimationFrame(() => {
        if (currentTarget && visible(currentTarget)) {
          placeHand(currentTarget);
        }
      });
    }

    if (
      isNewUser &&
      flow === "creator" &&
      step === "creator-name"
    ) {
      const candidates = $$("#websiteMode button, #websiteMode input")
        .filter(el =>
          visible(el) &&
          el.id !== "friendCreatorName"
        );

      const directional = candidates.filter(el => {
        const rect = el.getBoundingClientRect();

        return direction === "down"
          ? rect.top >= 0
          : rect.bottom <= innerHeight;
      });

      const next =
        directional[0] ||
        candidates.find(visible);

      if (next) {
        showTarget(next, {
          pointerOnly: true
        });
      }
    }
  }, {
    passive: true
  });

  window.addEventListener("resize", () => {
    if (currentTarget && active && visible(currentTarget)) {
      placeHand(currentTarget);
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hideGuide();
    }
  });

  function init() {
    createUI();

    const observer = new MutationObserver(() => {
      onPageChange();

      if (!isNewUser) return;

      if (getPage() === "websiteMode") {
        if ($("#ffShare") && visible($("#ffShare"))) {
          onShareScreen();
        } else if ($(".ff-question-board-card")) {
          onCreatorQuestion();
        } else if ($("#friendCreatorName")) {
          if (flow !== "creator") {
            startCreatorGuide();
          }

          onCreatorSetupChange();
        }
      }

      if (getPage() === "friendPlayView") {
        if ($("#friendResultHome")) {
          onFriendScore();
        } else if ($("#friendPlayerName")) {
          if (flow !== "friend") {
            startFriendGuide();
          }
        } else if (
          $("#friendPlayContent .ff-question-board-card")
        ) {
          onFriendQuestion();
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class",
        "style",
        "hidden"
      ]
    });

    onPageChange();
    resetIdle();
  }

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      init,
      { once: true }
    );
  } else {
    init();
  }
})();
