(() => {
  "use strict";

  const STORAGE_KEY = "rff_tutorial_seen_pages_v1";
  const DELAY_MS = 2500;
  const IDLE_MS = 15000;

  // Supported language codes: India and nearby countries
  const supportedLanguages = [
    "en", "bn", "hi", "as", "gu", "mr", "pa",
    "ta", "te", "kn", "ml", "or", "ur", "ks",
    "sd", "doi", "mai", "ne", "sa",
    "zh", "bo", "dz", "si", "my"
  ];

  const translations = {
    en: {
      skip: "Skip",
      next: "Next",
      finish: "Finish",
      help: "View tutorial",
      suggestion: "Need a little help? You can view this page's tutorial.",
      home1: "Start a quiz using questions already available here.",
      home2: "Create your own quiz with your own questions here.",
      home3: "Learn how to play the game here.",
      create1: "First, enter your name.",
      create2: "Choose your gender here.",
      create3: "Choose how many questions you want.",
      create4: "Continue after entering the details.",
      editor1: "Create your questions and answer options here.",
      editor2: "Add another question here.",
      editor3: "Save your quiz when you finish.",
      play1: "Enter your name here.",
      play2: "Choose your friend's quiz questions here.",
      play3: "Start playing after choosing the questions.",
      how1: "Read the game instructions here.",
      public1: "Enter your name before submitting a question.",
      public2: "Write your question here.",
      public3: "Submit your question here.",
      public4: "See the approved questions here.",
      website1: "Choose questions here to create your quiz.",
      profile1: "View the creator's profile here.",
      profile2: "Find social links here."
    },
    bn: {
      skip: "skip",
      next: "next",
      finish: "finished",
      help: "Tutorial",
      suggestion: "কোনো সাহায্য দরকার? চাইলে এই পেজের নির্দেশনা দেখে নিতে পারো।",
      home1: "এখানে আগে থেকে থাকা প্রশ্ন দিয়ে কুইজ শুরু করতে পারো।",
      home2: "এখানে নিজের প্রশ্ন দিয়ে কুইজ তৈরি করতে পারো।",
      home3: "এখানে খেলার নিয়ম জানতে পারো।",
      create1: "প্রথমে নিজের নাম লিখো।",
      create2: "এখানে নিজের Gender নির্বাচন করো।",
      create3: "কতগুলো প্রশ্ন চাই, তা নির্বাচন করো।",
      create4: "সব তথ্য দেওয়ার পর এখানে এগিয়ে যাও।",
      editor1: "এখানে প্রশ্ন ও উত্তর তৈরি করো।",
      editor2: "এখানে আরও একটি প্রশ্ন যোগ করো।",
      editor3: "প্রশ্ন তৈরি শেষ হলে কুইজ সেভ করো।",
      play1: "এখানে নিজের নাম লিখো।",
      play2: "এখানে কুইজের প্রশ্ন বেছে নাও।",
      play3: "প্রশ্ন বেছে নেওয়ার পর খেলা শুরু করো।",
      how1: "এখানে খেলার নিয়মগুলো পড়তে পারো।",
      public1: "প্রশ্ন জমা দেওয়ার আগে নিজের নাম লিখো।",
      public2: "এখানে তোমার প্রশ্নটি লেখো।",
      public3: "এখানে প্রশ্ন জমা দাও।",
      public4: "এখানে অনুমোদিত প্রশ্নগুলো দেখতে পারো।",
      website1: "এখানে প্রশ্ন বেছে নিয়ে নিজের কুইজ তৈরি করো।",
      profile1: "এখানে Creator-এর প্রোফাইল দেখতে পারো।",
      profile2: "এখানে সোশ্যাল লিংকগুলো পাবে।"
    },
    hi: {
      skip: "skip",
      next: "next",
      finish: "finished",
      help: "Tutorial",
      suggestion: "क्या आपको मदद चाहिए? इस पेज का ट्यूटोरियल देख सकते हैं।",
      home1: "यहाँ पहले से मौजूद सवालों से क्विज़ शुरू करें।",
      home2: "यहाँ अपने सवालों से क्विज़ बनाएँ।",
      home3: "यहाँ खेल के नियम जानें।",
      create1: "सबसे पहले अपना नाम लिखें।",
      create2: "यहाँ अपना Gender चुनें।",
      create3: "सवालों की संख्या चुनें।",
      create4: "जानकारी भरने के बाद आगे बढ़ें।",
      editor1: "यहाँ अपने सवाल और जवाब बनाएँ।",
      editor2: "यहाँ एक और सवाल जोड़ें।",
      editor3: "पूरा होने पर क्विज़ सेव करें।",
      play1: "यहाँ अपना नाम लिखें।",
      play2: "यहाँ अपने दोस्त के क्विज़ के सवाल चुनें।",
      play3: "सवाल चुनने के बाद खेल शुरू करें।",
      how1: "यहाँ खेल के नियम पढ़ें।",
      public1: "सवाल भेजने से पहले अपना नाम लिखें।",
      public2: "यहाँ अपना सवाल लिखें।",
      public3: "यहाँ सवाल जमा करें।",
      public4: "यहाँ स्वीकृत सवाल देख सकते हैं।",
      website1: "यहाँ सवाल चुनकर अपना क्विज़ बनाएँ।",
      profile1: "यहाँ Creator की प्रोफ़ाइल देखें।",
      profile2: "यहाँ सोशल लिंक मिलेंगे।"
    }
  };

  const languageAliases = {
    "zh-cn": "zh", "zh-sg": "zh", "zh-tw": "zh",
    "zh-hk": "zh", "en-in": "en", "en-us": "en",
    "en-gb": "en", "bn-bd": "bn", "bn-in": "bn",
    "hi-in": "hi", "ur-pk": "ur", "ne-np": "ne",
    "si-lk": "si", "my-mm": "my"
  };

  function getLanguage() {
    const selector = document.getElementById("language");
    const selected = selector?.value?.toLowerCase();

    if (selected && selected !== "auto" && selected !== "default") {
      const code = selected.split("-")[0];
      if (supportedLanguages.includes(code)) return code;
    }

    const browserLanguages = navigator.languages?.length
      ? navigator.languages
      : [navigator.language || "en"];

    for (const lang of browserLanguages) {
      const full = lang.toLowerCase();
      const code = languageAliases[full] || full.split("-")[0];
      if (supportedLanguages.includes(code)) return code;
    }

    return "en";
  }

  function t(key) {
    const language = getLanguage();
    return translations[language]?.[key] ||
      translations.en[key] ||
      key;
  }

  const pageGuides = {
    home: [
      ["#websiteModeBtn", "home1"],
      ["#createBtn", "home2"],
      ["#howBtn", "home3"]
    ],
    create: [
      ["#creatorName", "create1"],
      ["#gender", "create2"],
      ["#count", "create3"],
      ["#build", "create4"]
    ],
    editor: [
      ["#questionEditor", "editor1"],
      ["#addQuestion", "editor2"],
      ["#saveQuiz", "editor3"]
    ],
    play: [
      ["#playerName", "play1"],
      ["#pickList", "play2"],
      ["#startPlay", "play3"]
    ],
    how: [
      ["#how ol", "how1"]
    ],
    publicMode: [
      ["#publicName", "public1"],
      ["#publicQuestion", "public2"],
      ["#submitPublicQuestion", "public3"],
      ["#publicQuestionList", "public4"]
    ],
    websiteMode: [
      ["#websiteQuestionList", "website1"]
    ],
    profile: [
      ["#largeAvatar", "profile1"],
      ["#socialLinks", "profile2"]
    ]
  };

  let overlay;
  let spotlight;
  let pointer;
  let tip;
  let currentPage = "";
  let currentSteps = [];
  let stepIndex = 0;
  let active = false;
  let suggestionShown = false;
  let idleTimer;
  let startTimer;

  function readSeen() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function markSeen(page) {
    const seen = readSeen();
    seen[page] = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seen));
    } catch {}
  }

  function getCurrentPage() {
    return document.querySelector(".view:not(.hidden)")?.id || "";
  }

  function ensureUI() {
    if (overlay) return;

    overlay = document.createElement("div");
    overlay.className = "rff-guide-overlay";
    overlay.innerHTML = `
      <div class="rff-guide-spotlight"></div>
      <div class="rff-guide-pointer">👆</div>
      <div class="rff-guide-tip" role="dialog" aria-live="polite">
        <p class="rff-guide-text"></p>
        <div class="rff-guide-actions">
          <button type="button" class="rff-guide-skip"></button>
          <button type="button" class="rff-guide-next"></button>
        </div>
      </div>`;

    document.body.appendChild(overlay);
    spotlight = overlay.querySelector(".rff-guide-spotlight");
    pointer = overlay.querySelector(".rff-guide-pointer");
    tip = overlay.querySelector(".rff-guide-tip");

    overlay.querySelector(".rff-guide-skip")
      .addEventListener("click", closeGuide);

    overlay.querySelector(".rff-guide-next")
      .addEventListener("click", nextStep);
  }

  function positionTarget(target) {
    const rect = target.getBoundingClientRect();
    const pad = 7;

    spotlight.style.top = Math.max(8, rect.top - pad) + "px";
    spotlight.style.left = Math.max(8, rect.left - pad) + "px";
    spotlight.style.width = Math.min(
      innerWidth - 16, rect.width + pad * 2
    ) + "px";
    spotlight.style.height = Math.min(
      innerHeight - 16, rect.height + pad * 2
    ) + "px";

    tip.style.bottom = "auto";
    tip.style.transform = "none";
    tip.style.top = (
      rect.bottom + 170 < innerHeight
        ? rect.bottom + 15
        : Math.max(12, rect.top - 150)
    ) + "px";

    tip.style.left = Math.max(
      12, Math.min(innerWidth - 292, rect.left)
    ) + "px";

    pointer.style.display = "block";
    pointer.style.top = Math.max(8, rect.top - 38) + "px";
    pointer.style.left = Math.max(
      8, Math.min(innerWidth - 42, rect.left + rect.width / 2 - 16)
    ) + "px";
  }

  function closeGuide() {
    active = false;
    overlay?.classList.remove("is-visible", "is-suggestion");
    if (currentPage) markSeen(currentPage);
    suggestionShown = false;
    resetIdleTimer();
  }

  function showStep() {
    const step = currentSteps[stepIndex];
    if (!step) return closeGuide();

    const target = document.querySelector(step[0]);

    if (!target || target.closest(".hidden")) {
      stepIndex++;
      return showStep();
    }

    ensureUI();
    active = true;
    overlay.classList.remove("is-suggestion");
    overlay.classList.add("is-visible");

    overlay.querySelector(".rff-guide-text").textContent = t(step[1]);
    overlay.querySelector(".rff-guide-skip").textContent = t("skip");
    overlay.querySelector(".rff-guide-next").textContent =
      stepIndex === currentSteps.length - 1 ? t("finish") : t("next");

    target.scrollIntoView({ behavior: "smooth", block: "center" });

    requestAnimationFrame(() => {
      if (active) positionTarget(target);
    });
  }

  function nextStep() {
    stepIndex++;
    if (stepIndex >= currentSteps.length) {
      closeGuide();
    } else {
      showStep();
    }
  }

  function startGuide(page) {
    const steps = pageGuides[page];
    if (!steps?.length) return;

    currentPage = page;
    currentSteps = steps;
    stepIndex = 0;
    suggestionShown = false;
    showStep();
  }

  function showSuggestion() {
    ensureUI();
    active = false;
    overlay.classList.add("is-visible", "is-suggestion");
    spotlight.style.width = "0";
    spotlight.style.height = "0";
    pointer.style.display = "none";

    tip.style.top = "auto";
    tip.style.bottom = "20px";
    tip.style.left = "50%";
    tip.style.transform = "translateX(-50%)";

    overlay.querySelector(".rff-guide-text").textContent = t("suggestion");
    overlay.querySelector(".rff-guide-skip").textContent = t("skip");
    overlay.querySelector(".rff-guide-next").textContent = t("help");

    suggestionShown = true;
  }

  function resetIdleTimer() {
    clearTimeout(idleTimer);
    if (active || suggestionShown) return;

    idleTimer = setTimeout(() => {
      const page = getCurrentPage();
      if (pageGuides[page] && !readSeen()[page]) {
        currentPage = page;
        showSuggestion();
      }
    }, IDLE_MS);
  }

  function onPageChange() {
    const page = getCurrentPage();
    if (!page || page === "admin") return;
    if (page === currentPage && active) return;

    clearTimeout(startTimer);
    clearTimeout(idleTimer);
    currentPage = page;
    suggestionShown = false;

    if (pageGuides[page] && !readSeen()[page]) {
      startTimer = setTimeout(() => startGuide(page), DELAY_MS);
    } else {
      resetIdleTimer();
    }
  }

  function addHeaderButton() {
    const language = document.getElementById("languageControl");
    if (!language || document.getElementById("tutorialHelpButton")) return;

    const button = document.createElement("button");
    button.id = "tutorialHelpButton";
    button.type = "button";
    button.className = "rff-tutorial-help";
    button.textContent = "ⓘ";
    button.title = t("help");
    button.setAttribute("aria-label", t("help"));

    button.addEventListener("click", () => {
      const page = getCurrentPage() || "home";
      startGuide(page);
    });

    language.parentNode.insertBefore(button, language);
  }

  document.addEventListener("click", event => {
    if (event.target.closest(".rff-guide-overlay")) {
      if (event.target.closest(".rff-guide-next")) {
        if (suggestionShown) {
          suggestionShown = false;
          overlay.classList.remove("is-suggestion", "is-visible");
          startGuide(currentPage);
        }
      }
      return;
    }

    if (active) {
      const step = currentSteps[stepIndex];
      if (step && event.target.closest(step[0])) {
        nextStep();
      } else {
        closeGuide();
      }
    } else if (suggestionShown) {
      overlay.classList.remove("is-visible", "is-suggestion");
      suggestionShown = false;
    }

    resetIdleTimer();
  }, true);

  document.addEventListener("input", resetIdleTimer, true);
  document.addEventListener("keydown", resetIdleTimer, true);

  const observer = new MutationObserver(() => {
    addHeaderButton();
    const page = getCurrentPage();
    if (page && page !== currentPage) onPageChange();
  });

  function init() {
    addHeaderButton();
    onPageChange();

    observer.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"]
    });

    document.getElementById("language")?.addEventListener(
      "change", () => {
        if (active) showStep();
        addHeaderButton();
      }
    );

    window.addEventListener("resize", () => {
      if (active) showStep();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
