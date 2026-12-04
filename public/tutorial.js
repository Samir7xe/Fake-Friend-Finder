(() => {
  "use strict";

  const NEW_USER_KEY = "rff_tutorial_new_user_v2";
  const DELAY = 2500;
  const POINTER_IDLE = 10000;
  const WAVE_IDLE = 15000;

  let isNewUser = localStorage.getItem(NEW_USER_KEY) !== "done";
  let currentTarget = null;
  let pointerTimer = null;
  let waveTimer = null;
  let startTimer = null;
  let observer = null;
  let currentPage = "";
  let flow = "";
  let step = "";
  let questionSeen = new Set();
  let ignoreShown = 0;
  let answerSeen = new Set();
  let lastActivity = Date.now();
  let active = false;
  let waveMode = false;
  let pointerMode = false;
  let scoreTimer = null;

  const $ = (selector, root = document) => root.querySelector(selector);

  function visible(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled) return false;
    if (el.closest(".hidden,[hidden]")) return false;
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return rect.width > 0 && rect.height > 0 &&
      style.display !== "none" && style.visibility !== "hidden";
  }

  function getPage() {
    return $(".view:not(.hidden)")?.id || "";
  }

  function createUI() {
    if ($("#rffTutorialLayer")) return;

    const layer = document.createElement("div");
    layer.id = "rffTutorialLayer";
    layer.innerHTML = `
      <div class="rff-tutorial-wave"></div>
      <div class="rff-tutorial-highlight"></div>
      <div class="rff-tutorial-hand">👆</div>
    `;
    document.body.appendChild(layer);
  }

  function placeHand(target) {
    if (!visible(target)) {
      hideGuide();
      return;
    }

    createUI();

    const layer = $("#rffTutorialLayer");
    const hand = $(".rff-tutorial-hand", layer);
    const highlight = $(".rff-tutorial-highlight", layer);

    const rect = target.getBoundingClientRect();
    layer.style.setProperty("--rff-target-x", (rect.left + rect.width / 2) + "px");
layer.style.setProperty("--rff-target-y", (rect.top + rect.height / 2) + "px");
    currentTarget = target;

    hand.style.left = Math.max(
      6,
      Math.min(innerWidth - 48, rect.left + rect.width / 2 - 18)
    ) + "px";

    hand.style.top = Math.max(6, rect.top - 45) + "px";

    highlight.style.left = Math.max(4, rect.left - 8) + "px";
    highlight.style.top = Math.max(4, rect.top - 8) + "px";
    highlight.style.width = Math.min(innerWidth - 8, rect.width + 16) + "px";
    highlight.style.height = Math.min(innerHeight - 8, rect.height + 16) + "px";

    layer.classList.add("is-active");
    layer.classList.toggle("pointer-only", pointerMode);
    layer.classList.toggle("wave-active", waveMode);
  }

  function hideGuide() {
    const layer = $("#rffTutorialLayer");
    if (layer) {
      layer.classList.remove("is-active", "wave-active", "pointer-only");
    }
    currentTarget = null;
    active = false;
    waveMode = false;
    pointerMode = false;
  }

  function showTarget(target, options = {}) {
    if (!visible(target)) return false;

    active = true;
    pointerMode = options.pointerOnly === true;
    waveMode = options.wave === true;

    target.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "nearest"
    });

    requestAnimationFrame(() => placeHand(target));
    return true;
  }

  function showSelector(selector, options = {}) {
    const target = $(selector);
    if (!visible(target)) return false;
    return showTarget(target, options);
  }

  function resetIdle() {
  lastActivity = Date.now();
  clearTimeout(pointerTimer);
  clearTimeout(waveTimer);

  if (isNewUser || getPage() === "admin") return;

  hideGuide();

  pointerTimer = setTimeout(() => {
    if (["home", "websiteMode", "friendPlayView"].includes(getPage())) {
      showIdlePointer();
    }
  }, POINTER_IDLE);

  waveTimer = setTimeout(() => {
    if (["home", "websiteMode", "friendPlayView"].includes(getPage())) {
      showIdleWave();
    }
  }, WAVE_IDLE);
}

  function importantButton() {
    const page = getPage();

    if (page === "home") return $("#websiteModeBtn");
    if (page === "websiteMode") {
      return $("#ffStart") || $("#ffShare") ||
        $("#ffIgnore") || $("[data-ff-answer]");
    }
    if (page === "friendPlayView") {
      return $("#friendStartButton") ||
        $("#friendResultHome") ||
        $("[data-answer-index]");
    }
    return null;
  }

  function showIdlePointer() {
    const target = importantButton();
    if (target) showTarget(target, { pointerOnly: true });
  }

  function showIdleWave() {
    const target = importantButton();
    if (target) showTarget(target, { wave: true });
  }

  function finishNewUserTutorial() {
    isNewUser = false;
    localStorage.setItem(NEW_USER_KEY, "done");
    flow = "";
    step = "";
    hideGuide();
    resetIdle();
  }

  function waitFor(selector, callback, timeout = 30000) {
    const started = Date.now();

    const check = () => {
      const target = $(selector);
      if (visible(target)) {
        callback(target);
        return;
      }
      if (Date.now() - started < timeout) {
        setTimeout(check, 350);
      }
    };
    check();
  }

  function startHomeGuide() {
    flow = "home";
    step = "home";
    waitFor("#websiteModeBtn", target => {
      showTarget(target);
    });
  }

  function startCreatorGuide() {
    flow = "creator";
    step = "creator-name";
    questionSeen.clear();
    ignoreShown = 0;

    waitFor("#friendCreatorName", target => {
      showTarget(target);
    });
  }

  function startFriendGuide() {
    flow = "friend";
    step = "friend-name";
    answerSeen.clear();

    waitFor("#friendPlayerName", target => {
      showTarget(target);
    });
  }

  function onCreatorSetupChange() {
    if (flow !== "creator" || !isNewUser) return;

    if (step === "creator-name") {
      const name = $("#friendCreatorName");
      if (name?.value.trim()) {
        step = "creator-next-name";
        showSelector("#ffStart");
      }
      return;
    }

    if (step === "creator-gender") {
      const choices = [...document.querySelectorAll("#ffSetupStep [data-gender]")];
      const selected = choices.find(button =>
        button.classList.contains("selected")
      );

      if (selected) {
        step = "creator-next-gender";
        showSelector("#ffStart");
      } else {
        const male = choices.find(b => b.dataset.gender === "Male");
        const female = choices.find(b => b.dataset.gender === "Female");
        if (male && female) {
          showTarget(male, { pointerOnly: true });
          setTimeout(() => {
            if (step === "creator-gender") {
              showTarget(female, { pointerOnly: true });
            }
          }, 1800);
        }
      }
      return;
    }

    if (step === "creator-count") {
      const choices = [...document.querySelectorAll("#ffSetupStep [data-count]")];
      const selected = choices.find(button =>
        button.classList.contains("selected")
      );

      if (selected) {
        step = "creator-next-count";
        showSelector("#ffStart");
      } else {
        const ten = choices.find(b => b.dataset.count === "10");
        const fifteen = choices.find(b => b.dataset.count === "15");
        if (ten && fifteen) {
          showTarget(ten, { pointerOnly: true });
          setTimeout(() => {
            if (step === "creator-count") {
              showTarget(fifteen, { pointerOnly: true });
            }
          }, 1800);
        }
      }
    }
  }

  function onCreatorQuestion() {
    if (flow !== "creator" || !isNewUser) return;

    const question = $(".ff-question-layout");
    if (!question || !visible(question)) return;

    const answerButtons = [...question.querySelectorAll("[data-ff-answer]")];
    const ignore = $("#ffIgnore", question);
    const questionNumber = Number(
      $(".ff-question-leaf", question)?.textContent?.trim() || "1"
    );

    if (!questionSeen.has(questionNumber)) {
      questionSeen.add(questionNumber);

      if (questionNumber === 1) {
        const first = answerButtons[0];
        if (first) showTarget(first, { pointerOnly: true });
      } else if (questionNumber % 2 === 0 && answerButtons.length) {
        const choice = answerButtons[
          Math.floor(Math.random() * answerButtons.length)
        ];
        showTarget(choice, { pointerOnly: true });
      }
    }

    if (questionNumber > 1 && ignore && ignoreShown < 2 &&
        Math.random() < 0.45) {
      ignoreShown++;
      setTimeout(() => {
        if (flow === "creator" && isNewUser && visible(ignore)) {
          showTarget(ignore, { pointerOnly: true });
        }
      }, 1300);
    }
  }

  function onShareScreen() {
    if (flow !== "creator" || !isNewUser) return;
    const share = $("#ffShare");
    if (visible(share)) {
      step = "share";
      showTarget(share);
    }
  }

  function onFriendQuestion() {
    if (flow !== "friend" || !isNewUser) return;

    const buttons = [...document.querySelectorAll(
      "#friendPlayContent [data-answer-index]"
    )].filter(visible);

    if (!buttons.length) return;

    const key =
  $("#friendPlayContent .ff-board-question")?.textContent?.trim() ||
  String(answerSeen.size);
    if (answerSeen.has(key)) return;
    answerSeen.add(key);

    const choice = buttons[0];
    showTarget(choice, { pointerOnly: true });
  }

  function onFriendScore() {
    if (flow !== "friend" || !isNewUser) return;

    const target = $("#friendResultHome");
    if (!visible(target)) return;

    clearTimeout(scoreTimer);
    scoreTimer = setTimeout(() => {
      if (visible(target)) showTarget(target);
    }, 5000);
  }

  function onPageChange() {
    const page = getPage();
    if (!page || page === currentPage) return;

    currentPage = page;
    clearTimeout(startTimer);

    if (isNewUser && page === "home") {
      flow = "home";
      startTimer = setTimeout(startHomeGuide, DELAY);
    } else if (!isNewUser) {
      resetIdle();
    }
  }

  function handleNewUserClick(event) {
    if (!isNewUser) return;

    const target = event.target.closest("button,input");
    if (!target) return;

    if (flow === "home" && target.id === "websiteModeBtn") {
      flow = "creator";
      step = "creator-name";
      setTimeout(startCreatorGuide, 500);
      return;
    }

    if (flow === "creator") {
      if (target.id === "ffStart") {
        if (step === "creator-next-name") {
          step = "creator-gender";
          setTimeout(onCreatorSetupChange, 250);
        } else if (step === "creator-next-gender") {
          step = "creator-count";
          setTimeout(onCreatorSetupChange, 250);
        } else if (step === "creator-next-count") {
          step = "creator-questions";
          setTimeout(onCreatorQuestion, 500);
        }
        return;
      }

      if (target.matches("[data-gender]")) {
        setTimeout(onCreatorSetupChange, 100);
        return;
      }

      if (target.matches("[data-count]")) {
        setTimeout(onCreatorSetupChange, 100);
        return;
      }

      if (target.matches("[data-ff-answer],#ffIgnore")) {
        setTimeout(onCreatorQuestion, 500);
        setTimeout(onShareScreen, 700);
        return;
      }

      if (target.id === "ffShare" ||
          target.id === "ffCopyLink" ||
          target.id === "ffWhatsApp" ||
          target.id === "ffInstagram" ||
          target.id === "ffFacebook" ||
          target.id === "ffMessenger" ||
          target.id === "ffTelegram") {
        finishNewUserTutorial();
        return;
      }
    }

    if (flow === "friend") {
      if (target.id === "friendStartButton") {
        setTimeout(onFriendQuestion, 700);
        return;
      }

      if (target.matches("[data-answer-index]")) {
        setTimeout(onFriendQuestion, 500);
        setTimeout(onFriendScore, 800);
        return;
      }

      if (target.id === "friendResultHome") {
        finishNewUserTutorial();
      }
    }
  }

  document.addEventListener("click", event => {
    handleNewUserClick(event);

    if (!isNewUser) resetIdle();
  }, true);

  document.addEventListener("input", event => {
    if (event.target.id === "friendCreatorName") {
      onCreatorSetupChange();
    }
    if (event.target.id === "friendPlayerName") {
      // নাম লেখার পর Start বাটন দেখানো হবে
      if (flow === "friend" && event.target.value.trim()) {
        showSelector("#friendStartButton");
      }
    }
  }, true);

  window.addEventListener("scroll", () => {
    if (currentTarget && active) {
      requestAnimationFrame(() => placeHand(currentTarget));
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (currentTarget && active) placeHand(currentTarget);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hideGuide();
  });

  function init() {
    createUI();

    observer = new MutationObserver(() => {
      onPageChange();

      if (!isNewUser) return;

      if (getPage() === "websiteMode") {
        if ($("#ffShare") && visible($("#ffShare"))) {
          onShareScreen();
        } else if ($(".ff-question-layout")) {
          onCreatorQuestion();
        } else if ($("#friendCreatorName")) {
          if (flow !== "creator") startCreatorGuide();
          onCreatorSetupChange();
        }
      }

      if (getPage() === "friendPlayView") {
        if ($("#friendResultHome")) {
          onFriendScore();
        } else if ($("#friendPlayerName")) {
          if (flow !== "friend") startFriendGuide();
        } else {
          onFriendQuestion();
        }
      }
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
  
