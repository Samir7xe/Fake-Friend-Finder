
/* Real Friend Finder - Visual Tutorial */
(() => {
  "use strict";

  const NEW_USER_KEY = "rff_tutorial_new_user_v2";
  const START_DELAY = 2500;
  const IDLE_DELAY = 15000;
  const CYCLE_DELAY = 1000;
  const NAME_DELAY = 2500;
  const ANSWER_HELP_WAIT = 4000;

  let isNewUser = localStorage.getItem(NEW_USER_KEY) !== "done";
  let flow = "";
  let step = "";
  let currentPage = "";
  let currentTarget = null;
  let active = false;

  let idleTimer = null;
  let startTimer = null;
  let cycleTimer = null;
  let nameTimer = null;
  let scoreTimer = null;
  let observerTimer = null;
  let answerHelpTimer = null;

  let activeAnswerHelpKey = "";

  let questionSeen = new Set();
  let answerSeen = new Set();
  let creatorAnswerIndex = 0;
  let friendAnswerIndex = 0;
  let genderIndex = 0;
  let countIndex = 0;
  let ignoreShown = 0;

  let userHasClicked = false;

  const $ = (selector, root = document) =>
    root.querySelector(selector);

  const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];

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
    const top = rect.bottom + 8;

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

  function showSelector(selector) {
    return showTarget($(selector));
  }

  function stopCycle() {
    clearInterval(cycleTimer);
    cycleTimer = null;
  }

  function stopAnswerHelp() {
    clearTimeout(answerHelpTimer);
    answerHelpTimer = null;
    activeAnswerHelpKey = "";
    stopCycle();
  }

  function cycleTargets(getTargets, getIndex, setIndex, delay = CYCLE_DELAY) {
    if (cycleTimer) return;

    function point() {
      if (!isNewUser || (userHasClicked && step === "creator-name")) {
        stopCycle();
        return;
      }

      const targets = getTargets().filter(visible);

      if (!targets.length) {
        stopCycle();
        hideGuide();
        return;
      }

      const index = getIndex() % targets.length;

      showTarget(targets[index]);
      setIndex((index + 1) % targets.length);
    }

    point();
    cycleTimer = setInterval(point, delay);
  }

  function importantButton() {
    const page = getPage();

    if (page === "home") {
      return $("#websiteModeBtn");
    }

    if (page === "websiteMode") {
      return $("#ffStart") ||
        $("#ffShare") ||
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

  function finishNewUserTutorial() {
    isNewUser = false;
    localStorage.setItem(NEW_USER_KEY, "done");

    flow = "";
    step = "";
    userHasClicked = true;

    stopAnswerHelp();
    clearTimeout(nameTimer);
    hideGuide();
    resetIdle();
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
    userHasClicked = false;

    waitFor("#websiteModeBtn", showTarget);
  }

  function startCreatorGuide() {
    flow = "creator";
    step = "creator-name";
    userHasClicked = false;

    questionSeen.clear();
    ignoreShown = 0;
    creatorAnswerIndex = 0;

    waitFor("#friendCreatorName", showTarget);
  }

  function startFriendGuide() {
    flow = "friend";
    step = "friend-name";
    userHasClicked = false;

    answerSeen.clear();
    friendAnswerIndex = 0;

    waitFor("#friendPlayerName", showTarget);
  }

  function showCreatorNext() {
    step = "creator-next-name";
    showSelector("#ffStart");
  }

  function showFriendNext() {
    step = "friend-next-name";
    showSelector("#friendStartButton");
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
        showSelector("#ffStart");
      } else {
        cycleTargets(
          () => $$("#ffSetupStep [data-gender]"),
          () => genderIndex,
          value => { genderIndex = value; }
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
        showSelector("#ffStart");
      } else {
        cycleTargets(
          () => $$("#ffSetupStep [data-count]"),
          () => countIndex,
          value => { countIndex = value; }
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
      stopAnswerHelp();
      hideGuide();
      return;
    }

    const key = String(number);

    if (!questionSeen.has(key)) {
      questionSeen.add(key);
      creatorAnswerIndex = 0;
      stopAnswerHelp();
    }

    if (activeAnswerHelpKey !== "creator:" + key) {
      stopAnswerHelp();

      activeAnswerHelpKey = "creator:" + key;
      const thisKey = activeAnswerHelpKey;

      answerHelpTimer = setTimeout(() => {
        answerHelpTimer = null;

        if (
          isNewUser &&
          flow === "creator" &&
          step === "creator-questions" &&
          activeAnswerHelpKey === thisKey
        ) {
          cycleTargets(
            () => $$("#ffQuestionArea [data-ff-answer]"),
            () => creatorAnswerIndex,
            value => { creatorAnswerIndex = value; },
            CYCLE_DELAY
          );
        }
      }, ANSWER_HELP_WAIT);
    }

    const ignore = $("#ffIgnore", question);

    if (
      number > 1 &&
      visible(ignore) &&
      ignoreShown < 2 &&
      !question.dataset.rffIgnoreConsidered
    ) {
      question.dataset.rffIgnoreConsidered = "1";

      if (Math.random() < 0.35) {
        ignoreShown++;

        setTimeout(() => {
          if (
            flow === "creator" &&
            isNewUser &&
            visible(ignore)
          ) {
            showTarget(ignore);
          }
        }, 2200);
      }
    }
  }

  function onShareScreen() {
    if (flow !== "creator" || !isNewUser) return;

    const share = $("#ffShare");

    if (visible(share)) {
      stopAnswerHelp();
      step = "share";
      showTarget(share);
    }
  }

  function onFriendQuestion() {
    if (flow !== "friend" || !isNewUser) return;

    const buttons = $$("#friendPlayContent [data-answer-index]")
      .filter(visible);

    if (!buttons.length) {
      stopAnswerHelp();
      hideGuide();
      return;
    }

    const key =
      $(".ff-board-question", $("#friendPlayContent"))?.textContent?.trim()
      || String(answerSeen.size);

    if (!answerSeen.has(key)) {
      answerSeen.add(key);
      friendAnswerIndex = 0;
      stopAnswerHelp();
    }

    if (activeAnswerHelpKey !== "friend:" + key) {
      stopAnswerHelp();

      activeAnswerHelpKey = "friend:" + key;
      const thisKey = activeAnswerHelpKey;

      answerHelpTimer = setTimeout(() => {
        answerHelpTimer = null;

        if (
          isNewUser &&
          flow === "friend" &&
          step === "friend-questions" &&
          activeAnswerHelpKey === thisKey
        ) {
          cycleTargets(
            () => $$("#friendPlayContent [data-answer-index]"),
            () => friendAnswerIndex,
            value => { friendAnswerIndex = value; },
            CYCLE_DELAY
          );
        }
      }, ANSWER_HELP_WAIT);
    }
  }

  function onFriendScore() {
    if (flow !== "friend" || !isNewUser) return;

    const target = $("#friendResultHome");
    if (!visible(target)) return;

    stopAnswerHelp();
    clearTimeout(scoreTimer);

    scoreTimer = setTimeout(() => {
      if (visible(target)) showTarget(target);
    }, 1200);
  }

  function onPageChange() {
    const page = getPage();

    if (!page || page === currentPage) return;

    currentPage = page;

    clearTimeout(startTimer);
    stopAnswerHelp();

    if (isNewUser && page === "home") {
      flow = "home";
      startTimer = setTimeout(startHomeGuide, START_DELAY);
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

    const clicked = target.closest("button,input,[data-gender],[data-count]");

    userHasClicked = true;
    stopAnswerHelp();
    clearTimeout(nameTimer);
    hideGuide();

    if (flow === "home" && clicked?.id === "websiteModeBtn") {
      flow = "creator";
      step = "creator-name";

      setTimeout(startCreatorGuide, 350);
      return;
    }

    if (flow === "creator") {
      if (step === "creator-name") {
        if (target.closest("#friendCreatorName")) return;

        if (clicked?.id === "ffStart") {
          step = "creator-gender";
          genderIndex = 0;
          setTimeout(onCreatorSetupChange, 250);
        } else {
          showCreatorNext();
        }
        return;
      }

      if (clicked?.id === "ffStart") {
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

      if (clicked?.matches("[data-gender]")) {
        step = "creator-next-gender";
        setTimeout(() => showSelector("#ffStart"), 250);
        return;
      }

      if (clicked?.matches("[data-count]")) {
        step = "creator-next-count";
        setTimeout(() => showSelector("#ffStart"), 250);
        return;
      }

      if (clicked?.matches("[data-ff-answer],#ffIgnore")) {
        stopAnswerHelp();
        setTimeout(onCreatorQuestion, 650);
        setTimeout(onShareScreen, 900);
        return;
      }

      if (
        clicked?.id === "ffShare" ||
        clicked?.id === "ffCopyLink" ||
        clicked?.id === "ffWhatsApp" ||
        clicked?.id === "ffInstagram" ||
        clicked?.id === "ffFacebook" ||
        clicked?.id === "ffMessenger" ||
        clicked?.id === "ffTelegram"
      ) {
        finishNewUserTutorial();
        return;
      }

      return;
    }

    if (flow === "friend") {
      if (step === "friend-name") {
        if (target.closest("#friendPlayerName")) return;

        if (clicked?.id === "friendStartButton") {
          step = "friend-questions";
          setTimeout(onFriendQuestion, 550);
        } else {
          showFriendNext();
        }
        return;
      }

      if (clicked?.id === "friendStartButton") {
        step = "friend-questions";
        setTimeout(onFriendQuestion, 550);
        return;
      }

      if (clicked?.matches("[data-answer-index]")) {
        stopAnswerHelp();
        setTimeout(onFriendQuestion, 650);
        setTimeout(onFriendScore, 900);
        return;
      }

      if (clicked?.id === "friendResultHome") {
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
      hideGuide();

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
      hideGuide();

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
    if (currentTarget && active && visible(currentTarget)) {
      requestAnimationFrame(() => {
        if (currentTarget && visible(currentTarget)) {
          placeHand(currentTarget);
        }
      });
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (currentTarget && active && visible(currentTarget)) {
      placeHand(currentTarget);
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
          $("#ffSetupStep [data-gender], #ffSetupStep [data-count]")
        ) {
          onCreatorSetupChange();
        } else if (
          flow === "creator" &&
          $("#ffShare") &&
          visible($("#ffShare"))
        ) {
          onShareScreen();
        }
      }

      if (page === "friendPlayView") {
        if (
          flow === "friend" &&
          $("#friendResultHome") &&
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
