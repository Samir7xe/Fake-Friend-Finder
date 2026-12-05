/* Real Friend Finder - Visual Tutorial */
(() => {
  "use strict";

  const NEW_USER_KEY = "rff_tutorial_new_user_v2";
  const START_DELAY = 2800;
  const CYCLE_DELAY = 6000;
  const NAME_DELAY = 2200;

  let isNewUser = localStorage.getItem(NEW_USER_KEY) !== "done";
  let flow = "";
  let step = "";
  let currentTarget = null;
  let active = false;
  let dismissed = false;
  let currentPage = "";

  let startTimer = null;
  let cycleTimer = null;
  let nameTimer = null;
  let scoreTimer = null;
  let observerTimer = null;
  let shareTimer = null;

  let creatorAnswerIndex = 0;
  let friendAnswerIndex = 0;
  let genderIndex = 0;
  let countIndex = 0;
  let friendAnswerCycles = 0;
  let ignoreQuestion = null;
  let ignoreShown = false;
  let creatorFirstQuestionDone = false;
  let friendFirstQuestionDone = false;
  let shareShown = false;

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

  function getPage() {
    return $(".view:not(.hidden)")?.id || "";
  }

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

  function createUI() {
    if ($("#rffTutorialLayer")) return;

    const layer = document.createElement("div");
    layer.id = "rffTutorialLayer";
    layer.innerHTML = `
      <div class="rff-tutorial-hand" aria-hidden="true">👆</div>
    `;
    document.body.appendChild(layer);
  }

  function stopTimers() {
    clearInterval(cycleTimer);
    clearTimeout(nameTimer);
    clearTimeout(scoreTimer);
    clearTimeout(shareTimer);
    cycleTimer = null;
    nameTimer = null;
    scoreTimer = null;
    shareTimer = null;
  }

  function hideGuide() {
    const layer = $("#rffTutorialLayer");
    if (layer) layer.classList.remove("is-active");

    currentTarget = null;
    active = false;
  }

  function positionHand(target) {
    const layer = $("#rffTutorialLayer");
    const hand = $(".rff-tutorial-hand", layer);
    if (!hand || !visible(target)) {
      hideGuide();
      return;
    }

    const rect = target.getBoundingClientRect();
    const width = 44;
    const height = 52;

    let left = rect.left + rect.width / 2 - width / 2;
    let top = rect.bottom - 25;

    if (top + height > innerHeight - 4) {
      top = rect.top - height - 8;
    }

    left = Math.max(2, Math.min(innerWidth - width - 2, left));
    top = Math.max(2, Math.min(innerHeight - height - 2, top));

    hand.style.left = left + "px";
    hand.style.top = top + "px";
    layer.classList.add("is-active");
  }

  function showTarget(target) {
    if (!isNewUser || dismissed || !visible(target)) return false;

    createUI();
    currentTarget = target;
    active = true;

    requestAnimationFrame(() => {
      if (
        isNewUser &&
        !dismissed &&
        active &&
        currentTarget === target &&
        visible(target)
      ) {
        positionHand(target);
      }
    });

    return true;
  }

  function showSelector(selector) {
    return showTarget($(selector));
  }

  function cycleTargets(getTargets, getIndex, setIndex) {
    clearInterval(cycleTimer);

    function point() {
      if (!isNewUser || dismissed) {
        clearInterval(cycleTimer);
        cycleTimer = null;
        return;
      }

      const targets = getTargets().filter(visible);
      if (!targets.length) {
        clearInterval(cycleTimer);
        cycleTimer = null;
        hideGuide();
        return;
      }

      const index = getIndex() % targets.length;
      showTarget(targets[index]);
      setIndex((index + 1) % targets.length);
    }

    point();
    cycleTimer = setInterval(point, CYCLE_DELAY);
  }

  function finishTutorial() {
    isNewUser = false;
    dismissed = true;
    localStorage.setItem(NEW_USER_KEY, "done");
    stopTimers();
    hideGuide();
    flow = "";
    step = "";
  }

  function startHomeGuide() {
    if (!isNewUser || dismissed) return;

    flow = "home";
    step = "home";
    dismissed = false;

    const target = $("#websiteModeBtn");
    if (visible(target)) showTarget(target);
  }

  function startCreatorGuide() {
    if (!isNewUser) return;

    stopTimers();
    hideGuide();

    flow = "creator";
    step = "creator-name";
    dismissed = false;

    creatorAnswerIndex = 0;
    genderIndex = 0;
    countIndex = 0;
    ignoreShown = false;
    creatorFirstQuestionDone = false;
    shareShown = false;

    const target = $("#friendCreatorName");
    if (visible(target)) showTarget(target);
  }

  function startFriendGuide() {
    if (!isNewUser) return;

    stopTimers();
    hideGuide();

    flow = "friend";
    step = "friend-name";
    dismissed = false;

    friendAnswerIndex = 0;
    friendAnswerCycles = 0;
    friendFirstQuestionDone = false;

    const target = $("#friendPlayerName");
    if (visible(target)) showTarget(target);
  }

  function showCreatorNext() {
    if (flow !== "creator" || dismissed) return;
    step = "creator-next-name";
    showSelector("#ffStart");
  }

  function showFriendNext() {
    if (flow !== "friend" || dismissed) return;
    step = "friend-next-name";
    showSelector("#friendStartButton");
  }

  function creatorSetupGuide() {
    if (flow !== "creator" || dismissed) return;

    if (step === "creator-gender") {
      cycleTargets(
        () => $$("#ffSetupStep [data-gender]"),
        () => genderIndex,
        value => { genderIndex = value; }
      );
    } else if (step === "creator-count") {
      cycleTargets(
        () => $$("#ffSetupStep [data-count]"),
        () => countIndex,
        value => { countIndex = value; }
      );
    }
  }

  function creatorQuestionGuide() {
    if (
      flow !== "creator" ||
      dismissed ||
      step !== "creator-questions" ||
      creatorFirstQuestionDone
    ) return;

    const question = $(".ff-question-board-card");
    if (!visible(question)) return;

    const number = Number(
      $(".ff-question-leaf", question)?.textContent?.trim() || "1"
    );

    if (number === 1) {
      const options = $$("#ffQuestionArea [data-ff-answer]")
        .filter(visible);

      if (!options.length) return;

      cycleTargets(
        () => $$("#ffQuestionArea [data-ff-answer]"),
        () => creatorAnswerIndex,
        value => { creatorAnswerIndex = value; }
      );
      return;
    }

    if (!ignoreShown) {
      const ignore = $("#ffIgnore", question);

      if (visible(ignore)) {
        if (ignoreQuestion === null) {
          const questionNumbers = $$(".ff-question-board-card")
            .map(card => Number(
              $(".ff-question-leaf", card)?.textContent?.trim() || "0"
            ))
            .filter(n => n > 1);

          ignoreQuestion = questionNumbers.length
            ? questionNumbers[Math.floor(Math.random() * questionNumbers.length)]
            : number;
        }

        if (number === ignoreQuestion) {
          ignoreShown = true;
          stopTimers();
          showTarget(ignore);
        }
      }
    }
  }

  function showShareGuide() {
    if (
      flow !== "creator" ||
      dismissed ||
      shareShown ||
      !visible($("#ffWhatsApp"))
    ) return;

    shareShown = true;
    stopTimers();
    step = "share";
    showSelector("#ffWhatsApp");

    shareTimer = setTimeout(() => {
      hideGuide();
    }, 2000);
  }

  function friendQuestionGuide() {
    if (
      flow !== "friend" ||
      dismissed ||
      step !== "friend-questions" ||
      friendFirstQuestionDone
    ) return;

    const question = $(".ff-question-board-card", $("#friendPlayContent"));
    if (!visible(question)) return;

    const buttons = $$("#friendPlayContent [data-answer-index]")
      .filter(visible);

    if (!buttons.length) return;

    cycleTargets(
      () => $$("#friendPlayContent [data-answer-index]"),
      () => friendAnswerIndex,
      value => {
        friendAnswerIndex = value;
        if (value === 0) friendAnswerCycles++;
      }
    );
  }

  function showFriendScoreGuide() {
    if (flow !== "friend" || dismissed) return;

    const target = $("#friendResultHome");
    if (!visible(target)) return;

    stopTimers();
    step = "friend-score";

    scoreTimer = setTimeout(() => {
      if (
        isNewUser &&
        !dismissed &&
        flow === "friend" &&
        visible(target)
      ) {
        showTarget(target);
      }
    }, 3000);
  }

  function onAnyClick(event) {
    if (!isNewUser || !flow) return;

    const target = event.target instanceof Element
      ? event.target
      : event.target?.parentElement;

    if (!target) return;

    const clicked = target.closest(
      "button,input,select,textarea,a,[role='button'],[data-gender],[data-count]"
    );

    if (!clicked) return;

    const previousStep = step;
    const previousFlow = flow;

    stopTimers();
    hideGuide();

    // Home → Creator setup
    if (previousFlow === "home" && clicked.id === "websiteModeBtn") {
      flow = "creator";
      step = "creator-name";
      setTimeout(startCreatorGuide, 1500);
      return;
    }

    if (previousFlow === "creator") {
      if (
        previousStep === "creator-name" &&
        clicked.id === "friendCreatorName"
      ) return;

      if (
        previousStep === "creator-name" &&
        clicked.id === "ffStart"
      ) {
        step = "creator-gender";
        setTimeout(creatorSetupGuide, 400);
        return;
      }

      if (
        previousStep === "creator-next-name" &&
        clicked.id === "ffStart"
      ) {
        step = "creator-gender";
        setTimeout(creatorSetupGuide, 400);
        return;
      }

      if (
        previousStep === "creator-gender" &&
        clicked.matches("[data-gender]")
      ) {
        step = "creator-next-gender";
        setTimeout(() => showSelector("#ffStart"), 350);
        return;
      }

      if (
        previousStep === "creator-next-gender" &&
        clicked.id === "ffStart"
      ) {
        step = "creator-count";
        setTimeout(creatorSetupGuide, 400);
        return;
      }

      if (
        previousStep === "creator-count" &&
        clicked.matches("[data-count]")
      ) {
        step = "creator-next-count";
        setTimeout(() => showSelector("#ffStart"), 350);
        return;
      }

      if (
        previousStep === "creator-next-count" &&
        clicked.id === "ffStart"
      ) {
        step = "creator-questions";
        setTimeout(creatorQuestionGuide, 700);
        return;
      }

      if (
        previousStep === "creator-questions" &&
        clicked.matches("[data-ff-answer],#ffIgnore,#ffBack")
      ) {
        creatorFirstQuestionDone = true;
        stopTimers();
        return;
      }

      if (
        previousStep === "share" &&
        clicked.id === "ffWhatsApp"
      ) {
        hideGuide();
        return;
      }

      // অন্য যেকোনো ক্লিকে হাত লুকানো থাকবে।
      return;
    }

    if (previousFlow === "friend") {
      if (
        previousStep === "friend-name" &&
        clicked.id === "friendPlayerName"
      ) return;

      if (
        previousStep === "friend-name" &&
        clicked.id === "friendStartButton"
      ) {
        step = "friend-questions";
        setTimeout(friendQuestionGuide, 700);
        return;
      }

      if (
        previousStep === "friend-next-name" &&
        clicked.id === "friendStartButton"
      ) {
        step = "friend-questions";
        setTimeout(friendQuestionGuide, 700);
        return;
      }

      if (
        previousStep === "friend-questions" &&
        clicked.matches("[data-answer-index]")
      ) {
        friendFirstQuestionDone = true;
        stopTimers();
        return;
      }

      if (clicked.id === "friendResultHome") {
        stopTimers();
        hideGuide();
        setTimeout(startCreatorGuide, 800);
        return;
      }

      return;
    }
  }

  function onInput(event) {
    if (!isNewUser || dismissed) return;

    const target = event.target;

    if (
      flow === "creator" &&
      step === "creator-name" &&
      target?.id === "friendCreatorName"
    ) {
      stopTimers();
      hideGuide();

      if (target.value.trim()) {
        nameTimer = setTimeout(() => {
          if (
            isNewUser &&
            !dismissed &&
            flow === "creator" &&
            step === "creator-name" &&
            target.value.trim()
          ) showCreatorNext();
        }, NAME_DELAY);
      }
      return;
    }

    if (
      flow === "friend" &&
      step === "friend-name" &&
      target?.id === "friendPlayerName"
    ) {
      stopTimers();
      hideGuide();

      if (target.value.trim()) {
        nameTimer = setTimeout(() => {
          if (
            isNewUser &&
            !dismissed &&
            flow === "friend" &&
            step === "friend-name" &&
            target.value.trim()
          ) showFriendNext();
        }, NAME_DELAY);
      }
    }
  }

  function observeApp() {
    clearTimeout(observerTimer);

    observerTimer = setTimeout(() => {
      if (!isNewUser || dismissed) return;

      const page = getPage();

      if (page !== currentPage) {
        currentPage = page;

        if (page === "home" && !flow) {
          clearTimeout(startTimer);
          startTimer = setTimeout(startHomeGuide, START_DELAY);
        }

        if (
          page === "friendPlayView" &&
          visible($("#friendPlayerName")) &&
          flow !== "friend"
        ) {
          startFriendGuide();
        }
      }

      if (page === "websiteMode" && flow === "creator") {
        if (
          step === "creator-gender" ||
          step === "creator-count"
        ) {
          creatorSetupGuide();
        }

        if (step === "creator-questions") {
          const question = $(".ff-question-board-card");
          if (visible(question)) creatorQuestionGuide();

          const share = $("#ffWhatsApp");
          if (visible(share)) showShareGuide();
        }
      }

      if (page === "friendPlayView" && flow === "friend") {
        if (
          step === "friend-questions" &&
          visible($("#friendPlayContent [data-answer-index]"))
        ) {
          friendQuestionGuide();
        }

        if (visible($("#friendResultHome"))) {
          showFriendScoreGuide();
        }
      }
    }, 250);
  }

  function init() {
    createUI();

    document.addEventListener("click", onAnyClick, true);
    document.addEventListener("input", onInput, true);

    window.addEventListener("scroll", () => {
      if (active && currentTarget && visible(currentTarget)) {
        requestAnimationFrame(() => {
          if (active && currentTarget) {
            positionHand(currentTarget);
          }
        });
      }
    }, { passive: true });

    window.addEventListener("resize", () => {
      if (active && currentTarget) {
        positionHand(currentTarget);
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) hideGuide();
    });

    const observer = new MutationObserver(() => {
      observeApp();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden"]
    });

    currentPage = getPage();

    if (isNewUser && currentPage === "home") {
      startTimer = setTimeout(startHomeGuide, START_DELAY);
    }

    if (
      isNewUser &&
      currentPage === "friendPlayView" &&
      visible($("#friendPlayerName"))
    ) {
      startFriendGuide();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
