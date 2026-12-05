
/* Real Friend Finder - Visual Tutorial */
(() => {
  "use strict";

  const NEW_USER_KEY = "rff_tutorial_new_user_v2";

  const START_DELAY = 3000;
  const STEP_DELAY = 3000;
  const CYCLE_DELAY = 2000;
  const NAME_DELAY = 2500;
  const IDLE_DELAY = 15000;

  let isNewUser = localStorage.getItem(NEW_USER_KEY) !== "done";

  let flow = "";
  let step = "";
  let currentPage = "";
  let currentTarget = null;
  let active = false;

  let idleTimer = null;
  let startTimer = null;
  let cycleTimer = null;
  let stepTimer = null;
  let nameTimer = null;
  let scoreTimer = null;
  let observerTimer = null;

  let activeStepKey = "";
  let dismissedSteps = new Set();

  let questionSeen = new Set();
  let answerSeen = new Set();

  let creatorAnswerIndex = 0;
  let friendAnswerIndex = 0;
  let genderIndex = 0;
  let countIndex = 0;

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  function visible(el) {
    if (!el || !el.isConnected || el.disabled) return false;
    if (el.closest(".hidden,[hidden]")) return false;

    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);

    return (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity) !== 0
    );
  }

  function getPage() {
    return $(".view:not(.hidden)")?.id || "";
  }

  function createUI() {
    if ($("#rffTutorialLayer")) return;

    const layer = document.createElement("div");
    layer.id = "rffTutorialLayer";

    layer.innerHTML = `
      <div class="rff-tutorial-hand" aria-hidden="true">👆</div>
    `;

    document.body.appendChild(layer);
  }

  function handPosition(target) {
    const rect = target.getBoundingClientRect();
    const hand = $(".rff-tutorial-hand", $("#rffTutorialLayer"));

    if (!hand) return;

    const width = 44;
    const height = 52;

    const left = rect.left + rect.width / 2 - width / 2;
    const top = rect.bottom - 30;

    hand.style.left =
      Math.max(2, Math.min(innerWidth - width - 2, left)) + "px";

    hand.style.top =
      Math.max(2, Math.min(innerHeight - height - 2, top)) + "px";
  }

  function placeHand(target) {
    if (!visible(target)) {
      hideGuide();
      return;
    }

    createUI();
    currentTarget = target;

    handPosition(target);
    $("#rffTutorialLayer").classList.add("is-active");
  }

  function hideGuide() {
    const layer = $("#rffTutorialLayer");

    if (layer) {
      layer.classList.remove("is-active");
    }

    currentTarget = null;
    active = false;
  }

  function showTarget(target) {
    if (!visible(target)) return false;

    active = true;
    currentTarget = target;

    requestAnimationFrame(() => {
      if (visible(target) && currentTarget === target) {
        placeHand(target);
      }
    });

    return true;
  }

  function stopStepTimers() {
    clearTimeout(stepTimer);
    clearInterval(cycleTimer);

    stepTimer = null;
    cycleTimer = null;
  }

  function dismissStep() {
    if (activeStepKey) {
      dismissedSteps.add(activeStepKey);
    }

    stopStepTimers();
    hideGuide();
  }

  function beginStep(key, getTargets, initialIndex = 0) {
  if (!isNewUser || !key) return;

  if (dismissedSteps.has(key)) return;
  if (activeStepKey === key) return;

  stopStepTimers();
  hideGuide();

  activeStepKey = key;

    let index = initialIndex;

    function pointNext() {
      if (
        !isNewUser ||
        activeStepKey !== key ||
        dismissedSteps.has(key)
      ) {
        stopStepTimers();
        return;
      }

      const targets = getTargets().filter(visible);

      if (!targets.length) {
        hideGuide();
        return;
      }

      if (index >= targets.length) {
        index = 0;
      }

      showTarget(targets[index]);
      index = (index + 1) % targets.length;
    }

    stepTimer = setTimeout(() => {
      if (
        !isNewUser ||
        activeStepKey !== key ||
        dismissedSteps.has(key)
      ) return;

      pointNext();

      cycleTimer = setInterval(pointNext, CYCLE_DELAY);
    }, STEP_DELAY);
  }

  function beginSingleStep(key, selector) {
    beginStep(key, () => [$(selector)]);
  }

  function finishNewUserTutorial() {
    isNewUser = false;
    localStorage.setItem(NEW_USER_KEY, "done");

    flow = "";
    step = "";
    activeStepKey = "";

    stopStepTimers();

    clearTimeout(nameTimer);
    clearTimeout(scoreTimer);

    hideGuide();
    resetIdle();
  }

  function resetIdle() {
    clearTimeout(idleTimer);

    if (isNewUser) return;
    if (getPage() === "admin") return;

    idleTimer = setTimeout(() => {
      const page = getPage();

      if (["home", "websiteMode", "friendPlayView"].includes(page)) {
        const target =
          currentTarget && visible(currentTarget)
            ? currentTarget
            : importantButton();

        if (target) showTarget(target);
      }
    }, IDLE_DELAY);
  }

  function importantButton() {
    const page = getPage();

    if (page === "home") {
      return $("#websiteModeBtn");
    }

    if (page === "websiteMode") {
      return (
        $("#ffStart") ||
        $("#ffShare") ||
        $("#ffQuestionArea [data-ff-answer]")
      );
    }

    if (page === "friendPlayView") {
      return (
        $("#friendStartButton") ||
        $("#friendResultHome") ||
        $("#friendPlayContent [data-answer-index]")
      );
    }

    return null;
  }

  function waitFor(selector, callback, timeout = 30000) {
    const started = Date.now();

    function check() {
      const target = $(selector);

      if (visible(target)) {
        callback(target);
      } else if (Date.now() - started < timeout) {
        setTimeout(check, 300);
      }
    }

    check();
  }

  function startHomeGuide() {
    flow = "home";
    step = "home";

    beginSingleStep("home-mode", "#websiteModeBtn");
  }

  function startCreatorGuide() {
    flow = "creator";
    step = "creator-name";

    questionSeen.clear();
    creatorAnswerIndex = 0;
    genderIndex = 0;
    countIndex = 0;

    waitFor("#friendCreatorName", () => {
      beginSingleStep("creator-name", "#friendCreatorName");
    });
  }

  function startFriendGuide() {
    flow = "friend";
    step = "friend-name";

    answerSeen.clear();
    friendAnswerIndex = 0;

    waitFor("#friendPlayerName", () => {
      beginSingleStep("friend-name", "#friendPlayerName");
    });
  }

  function showCreatorNext() {
    step = "creator-next-name";
    beginSingleStep("creator-next-name", "#ffStart");
  }

  function showFriendNext() {
    step = "friend-next-name";
    beginSingleStep("friend-next-name", "#friendStartButton");
  }

  function onCreatorSetupChange() {
    if (flow !== "creator" || !isNewUser) return;

    if (step === "creator-gender") {
      const choices = $$("#ffSetupStep [data-gender]")
        .filter(visible);

      const selected = choices.find(el =>
        el.classList.contains("selected")
      );

      if (selected) {
        step = "creator-next-gender";
        beginSingleStep("creator-next-gender", "#ffStart");
      } else {
        beginStep(
          "creator-gender",
          () => $$("#ffSetupStep [data-gender]"),
          genderIndex
        );
      }

      return;
    }

    if (step === "creator-count") {
      const choices = $$("#ffSetupStep [data-count]")
        .filter(visible);

      const selected = choices.find(el =>
        el.classList.contains("selected")
      );

      if (selected) {
        step = "creator-next-count";
        beginSingleStep("creator-next-count", "#ffStart");
      } else {
        beginStep(
          "creator-count",
          () => $$("#ffSetupStep [data-count]"),
          countIndex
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

    const ignore = $("#ffIgnore", question);

    const targets = [
      ...options,
      ...(visible(ignore) ? [ignore] : [])
    ];

    if (!targets.length) return;

    const key = "creator-question-" + number;

    if (!questionSeen.has(key)) {
      questionSeen.add(key);
      creatorAnswerIndex = 0;
    }

    beginStep(
      key,
      () => [
        ...$$("#ffQuestionArea [data-ff-answer]"),
        $("#ffIgnore", $(".ff-question-board-card"))
      ],
      creatorAnswerIndex
    );
  }

  function onShareScreen() {
    if (flow !== "creator" || !isNewUser) return;

    const share = $("#ffShare");

    if (visible(share)) {
      step = "share";

      beginStep("creator-share", () => {
        const selectors = [
          "#ffShare",
          "#ffCopyLink",
          "#ffWhatsApp",
          "#ffFacebook",
          "#ffMessenger",
          "#ffTelegram",
          "#ffInstagram"
        ];

        return selectors.map(selector => $(selector));
      });
    }
  }

  function onFriendQuestion() {
    if (flow !== "friend" || !isNewUser) return;

    const buttons = $$("#friendPlayContent [data-answer-index]")
      .filter(visible);

    if (!buttons.length) return;

    const question =
      $(".ff-board-question", $("#friendPlayContent"))
        ?.textContent?.trim() || String(answerSeen.size);

    const key = "friend-question-" + question;

    if (!answerSeen.has(key)) {
      answerSeen.add(key);
      friendAnswerIndex = 0;
    }

    beginStep(
      key,
      () => $$("#friendPlayContent [data-answer-index]"),
      friendAnswerIndex
    );
  }

  function onFriendScore() {
    if (flow !== "friend" || !isNewUser) return;

    const target = $("#friendResultHome");
    if (!visible(target)) return;

    clearTimeout(scoreTimer);

    step = "friend-result";

    beginSingleStep("friend-result-home", "#friendResultHome");
  }

  function onPageChange() {
    const page = getPage();

    if (!page || page === currentPage) return;

    currentPage = page;

    clearTimeout(startTimer);

    if (isNewUser && page === "home") {
      flow = "home";

      startTimer = setTimeout(() => {
        startHomeGuide();
      }, START_DELAY);
    } else if (!isNewUser) {
      resetIdle();
    }
  }

  function handleNewUserClick(event) {
    if (!isNewUser) return;

    const target = event.target instanceof Element
      ? event.target
      : event.target?.parentElement;

    if (!target) return;

    const clicked = target.closest(
  "button,input,[role='button'],[data-gender],[data-count]," +
  "[data-ff-answer],[data-answer-index],#ffIgnore"
);

if (!clicked) return;
    const clickedId = clicked.id;

    if (flow === "home" && clickedId === "websiteModeBtn") {
      dismissStep();

      flow = "creator";
      step = "creator-name";

      setTimeout(startCreatorGuide, 350);
      return;
    }

    if (flow === "creator") {
      if (step === "creator-name") {
        if (clickedId === "friendCreatorName") {
          dismissStep();
          return;
        }

        if (clickedId === "ffStart") {
          dismissStep();

          step = "creator-gender";
          genderIndex = 0;

          setTimeout(onCreatorSetupChange, 250);
        } else {
          dismissStep();
          showCreatorNext();
        }

        return;
      }

      if (clickedId === "ffStart") {
        dismissStep();

        if (step === "creator-next-name") {
          step = "creator-gender";
          genderIndex = 0;

          setTimeout(onCreatorSetupChange, 250);
        } else if (step === "creator-next-gender") {
          step = "creator-count";
          countIndex = 0;

          setTimeout(onCreatorSetupChange, 250);
        } else if (step === "creator-next-count") {
          step = "creator-questions";

          setTimeout(onCreatorQuestion, 500);
        }

        return;
      }

      if (clicked.matches("[data-gender]")) {
        dismissStep();

        step = "creator-next-gender";

        setTimeout(() => {
          beginSingleStep("creator-next-gender", "#ffStart");
        }, 250);

        return;
      }

      if (clicked.matches("[data-count]")) {
        dismissStep();

        step = "creator-next-count";

        setTimeout(() => {
          beginSingleStep("creator-next-count", "#ffStart");
        }, 250);

        return;
      }

      if (clicked.matches("[data-ff-answer],#ffIgnore")) {
        dismissStep();

        setTimeout(onCreatorQuestion, 650);
        setTimeout(onShareScreen, 900);

        return;
      }

      if (
        clickedId === "ffShare" ||
        clickedId === "ffCopyLink" ||
        clickedId === "ffWhatsApp" ||
        clickedId === "ffInstagram" ||
        clickedId === "ffFacebook" ||
        clickedId === "ffMessenger" ||
        clickedId === "ffTelegram"
      ) {
        dismissStep();
        finishNewUserTutorial();
        return;
      }

      return;
    }

    if (flow === "friend") {
      if (step === "friend-name") {
        if (clickedId === "friendPlayerName") {
          dismissStep();
          return;
        }

        if (clickedId === "friendStartButton") {
          dismissStep();

          step = "friend-questions";
          setTimeout(onFriendQuestion, 550);
        } else {
          dismissStep();
          showFriendNext();
        }

        return;
      }

      if (clickedId === "friendStartButton") {
        dismissStep();

        step = "friend-questions";
        setTimeout(onFriendQuestion, 550);

        return;
      }

      if (clicked.matches("[data-answer-index]")) {
        dismissStep();

        setTimeout(onFriendQuestion, 650);
        setTimeout(onFriendScore, 900);

        return;
      }

      if (clickedId === "friendResultHome") {
        dismissStep();
        finishNewUserTutorial();
      }
    }
  }

  document.addEventListener("click", event => {
    resetIdle();
    handleNewUserClick(event);
  }, true);

  document.addEventListener("input", event => {
    const target = event.target;

    if (
      target?.id === "friendCreatorName" &&
      flow === "creator" &&
      step === "creator-name"
    ) {
      clearTimeout(nameTimer);

      if (target.value.trim()) {
        nameTimer = setTimeout(() => {
          if (
            isNewUser &&
            flow === "creator" &&
            step === "creator-name" &&
            target.value.trim()
          ) {
            showCreatorNext();
          }
        }, NAME_DELAY);
      }

      return;
    }

    if (
      target?.id === "friendPlayerName" &&
      flow === "friend" &&
      step === "friend-name"
    ) {
      clearTimeout(nameTimer);

      if (target.value.trim()) {
        nameTimer = setTimeout(() => {
          if (
            isNewUser &&
            flow === "friend" &&
            step === "friend-name" &&
            target.value.trim()
          ) {
            showFriendNext();
          }
        }, NAME_DELAY);
      }
    }
  }, true);

  window.addEventListener("scroll", () => {
  const target = currentTarget;

  if (!active || !target || !visible(target)) return;

  requestAnimationFrame(() => {
    if (
      active &&
      currentTarget === target &&
      visible(target)
    ) {
      placeHand(target);
    }
  });
}, { passive: true });

window.addEventListener("resize", () => {
  const target = currentTarget;

  if (
    active &&
    target &&
    currentTarget === target &&
    visible(target)
  ) {
    placeHand(target);
  }
});

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideGuide();
  });

  function scheduleObserver() {
    clearTimeout(observerTimer);

    observerTimer = setTimeout(() => {
      onPageChange();

      if (!isNewUser) return;

      const page = getPage();

      if (page === "websiteMode") {
        if (
          flow === "creator" &&
          step === "creator-questions" &&
          $(".ff-question-board-card")
        ) {
          onCreatorQuestion();
        } else if (
          flow === "creator" &&
          (
            $("#ffSetupStep [data-gender]") ||
            $("#ffSetupStep [data-count]")
          )
        ) {
          onCreatorSetupChange();
        } else if (
          flow === "creator" &&
          visible($("#ffShare"))
        ) {
          onShareScreen();
        }
      }

      if (page === "friendPlayView") {
        if (
          flow === "friend" &&
          visible($("#friendResultHome"))
        ) {
          onFriendScore();
        } else if (
          flow === "friend" &&
          step === "friend-questions" &&
          $("#friendPlayContent [data-answer-index]")
        ) {
          onFriendQuestion();
        }
      }
    }, 250);
  }

  function init() {
    createUI();

    const observer = new MutationObserver(mutations => {
      const relevant = mutations.some(mutation => {
        const node = mutation.target instanceof Element
          ? mutation.target
          : mutation.target?.parentElement;

        return !node?.closest("#rffTutorialLayer");
      });

      if (relevant) scheduleObserver();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden"]
    });

    onPageChange();
    resetIdle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
