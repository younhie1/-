/*
 * AI·에듀테크 활용 약속 — 5트랙 미니 앨범 공방
 * 순수 JavaScript (서버·API·외부 저장소 미사용 / 이름·서명·진행 상황 메모리 내 임시 유지)
 */
(function () {
  "use strict";

  const DATA = window.ALBUM_DATA;
  const TRACKS = DATA.tracks;
  const STEP_LABELS = [
    { key: "comic", label: "1 만화" },
    { key: "explain", label: "2 설명" },
    { key: "mission", label: "3 미션" },
    { key: "promise", label: "4 약속" },
    { key: "badge", label: "5 배지" }
  ];

  // 모든 상태는 브라우저 메모리에만 유지됩니다 (저장·전송 금지 원칙).
  const state = {
    view: "home", // home | comic | explain | mission | promise | badge | certificate
    trackIndex: 0,
    checked: {}, // { [trackId]: { [promiseId]: boolean } }
    badges: {}, // { [trackId]: boolean }
    studentName: "",
    signatureDataUrl: "",
    hasSignature: false,
    feedback: { text: "", isOk: false },
    missingName: false,
    missingSig: false,
    soundOn: true,
    mission: {} // { [trackId]: { ... } } 메모리 내 임시 유지
  };

  function createEmptyMissionState(track) {
    const m = track && track.mission;
    if (!m) return null;
    if (m.mode === "order") {
      return { picks: [], solved: false, feedback: "", isOk: false };
    }
    if (m.mode === "dismiss") {
      return { closed: {}, wrongId: "", solved: false, feedback: "", isOk: false };
    }
    if (m.mode === "toggle") {
      const vals = {};
      m.items.forEach(function (it) {
        vals[it.id] = false;
      });
      return { vals: vals, wrongIds: {}, solved: false, feedback: "", isOk: false };
    }
    if (m.mode === "redact") {
      return { hidden: {}, wrongId: "", solved: false, feedback: "", isOk: false };
    }
    if (m.mode === "match") {
      return { placed: {}, selectedItem: "", wrongId: "", solved: false, feedback: "", isOk: false };
    }
    return { solved: false, feedback: "", isOk: false };
  }

  function getMissionState(track) {
    if (!track || !track.mission) return null;
    if (!state.mission[track.id]) {
      state.mission[track.id] = createEmptyMissionState(track);
    }
    return state.mission[track.id];
  }

  TRACKS.forEach(function (track) {
    state.checked[track.id] = {};
    track.promises.forEach(function (p) {
      state.checked[track.id][p.id] = false;
    });
    state.badges[track.id] = false;
    state.mission[track.id] = createEmptyMissionState(track);
  });

  const appEl = document.getElementById("app");
  if (DATA.background && DATA.background.image) {
    appEl.style.setProperty("--stage-bg-image", 'url("' + DATA.background.image + '")');
  }

  function getBadgeCount() {
    return TRACKS.filter(function (t) {
      return state.badges[t.id];
    }).length;
  }

  function getFirstIncompleteTrackIndex() {
    const idx = TRACKS.findIndex(function (t) {
      return !state.badges[t.id];
    });
    return idx === -1 ? 0 : idx;
  }

  function getTrackCheckedCount(track) {
    return track.promises.filter(function (p) {
      return state.checked[track.id][p.id];
    }).length;
  }

  function formatKoreanDate(d) {
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function setTrackTheme(track) {
    const root = document.documentElement.style;
    if (!track) return;
    root.setProperty("--t-bg", track.color.bg);
    root.setProperty("--t-bg-soft", track.color.bgSoft);
    root.setProperty("--t-accent", track.color.accent);
    root.setProperty("--t-accent-dark", track.color.accentDark);
    root.setProperty("--t-ink", track.color.ink);
    root.setProperty("--t-vinyl", track.color.vinyl);
    root.setProperty("--t-border", track.color.border);
  }

  // 트랙별 심볼 SVG (생성형 AI 이미지가 아닌 순수 벡터 도형)
  function getTrackIconSvg(iconName, color) {
    const stroke = color.accentDark;
    const fill = color.accent;
    switch (iconName) {
      case "compass":
        return (
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<circle cx="32" cy="32" r="26" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="3.5"/>' +
          '<polygon points="32,12 40,28 52,32 38,38 32,52 24,36 12,32 26,26" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.5" stroke-linejoin="round"/>' +
          '<circle cx="32" cy="32" r="4.5" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="2.5"/>' +
          "</svg>"
        );
      case "target":
        return (
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<circle cx="32" cy="32" r="26" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="3.5"/>' +
          '<circle cx="32" cy="32" r="16" fill="' + color.bg + '" stroke="' + stroke + '" stroke-width="3"/>' +
          '<circle cx="32" cy="32" r="7.5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.5"/>' +
          '<path d="M41 23L52 12M47 12H52V17" stroke="' + stroke + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          "</svg>"
        );
      case "hands":
        return (
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<circle cx="32" cy="32" r="26" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="3.5"/>' +
          '<path d="M32 46C32 46 15 36.5 15 24.5C15 19 19.5 15 24.5 15C28 15 30.8 17 32 19.6C33.2 17 36 15 39.5 15C44.5 15 49 19 49 24.5C49 36.5 32 46 32 46Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<path d="M25 27L29 31L39 22" stroke="#FFFDF8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          "</svg>"
        );
      case "shield":
        return (
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<circle cx="32" cy="32" r="26" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="3.5"/>' +
          '<path d="M32 12L48 18V31.5C48 41.2 41.1 48.8 32 52C22.9 48.8 16 41.2 16 31.5V18L32 12Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2.8" stroke-linejoin="round"/>' +
          '<path d="M25.5 31.5L30.2 36.2L39.5 26.8" stroke="#FFFDF8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          "</svg>"
        );
      default:
        return (
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<circle cx="32" cy="32" r="26" fill="#FFFDF8" stroke="' + stroke + '" stroke-width="3.5"/>' +
          '<circle cx="29" cy="29" r="12" fill="' + color.bg + '" stroke="' + stroke + '" stroke-width="3.2"/>' +
          '<path d="M38 38L48 48" stroke="' + stroke + '" stroke-width="5" stroke-linecap="round"/>' +
          '<circle cx="25" cy="25" r="3" fill="' + fill + '"/>' +
          '<path d="M29 22V36M22 29H36" stroke="' + fill + '" stroke-width="2.4" stroke-linecap="round"/>' +
          "</svg>"
        );
    }
  }

  function hasComic(track) {
    return Boolean(track && track.comic && Array.isArray(track.comic.panels) && track.comic.panels.length > 0);
  }

  function hasMission(track) {
    return Boolean(track && track.mission);
  }

  function isMissionSolved(track) {
    if (!hasMission(track)) return true;
    const ms = getMissionState(track);
    return Boolean(ms && ms.solved);
  }

  function getEntryStep(track) {
    return hasComic(track) ? "comic" : "explain";
  }

  function renderAiCredit(isAi, label) {
    return isAi ? '<small class="ai-credit">' + escapeHtml(label || "생성형 AI로 제작") + "</small>" : "";
  }

  function hasAnyAiBadge() {
    return TRACKS.some(function (t) {
      return Boolean(t.badgeImage && t.badgeAiGenerated);
    });
  }

  // 교표 자리 (실제 학교 교표는 방패 모양이 잘리지 않도록 has-image 처리)
  function renderEmblemHtml(small) {
    const em = DATA.emblem || { label: "교표", image: "", aiGenerated: false };
    const cls =
      "emblem-slot" +
      (small ? " emblem-slot-sm" : "") +
      (em.image ? " has-image" : "");
    if (em.image) {
      return (
        '<div><div class="' +
        cls +
        '"><img src="' +
        escapeHtml(em.image) +
        '" alt="' +
        escapeHtml(DATA.schoolName + " " + em.label) +
        '"/></div>' +
        renderAiCredit(em.aiGenerated) +
        "</div>"
      );
    }
    return (
      '<div class="' +
      cls +
      '" aria-label="' +
      escapeHtml(em.label) +
      ' 자리"><span class="emblem-slot-text">' +
      escapeHtml(em.label) +
      "</span></div>"
    );
  }

  // 배지 자리 (미획득은 흑백 / 육각형 칼선 배지 그림은 투명 배경으로 온전히 표시)
  function getLpDiscSvg(track, collected, large, mini) {
    const hasImg = Boolean(track.badgeImage);
    const cls =
      "badge-circle" +
      (hasImg ? " has-image" : "") +
      (collected ? " is-earned" : " is-uncollected") +
      (large ? " is-large" : "") +
      (mini ? " is-mini" : "");
    const earnedStyle =
      collected && !hasImg
        ? ' style="background:' +
          track.color.bg +
          ";border-color:" +
          track.color.accent +
          ";color:" +
          track.color.ink +
          ';"'
        : "";
    if (hasImg) {
      return (
        '<div class="' +
        cls +
        '"><img src="' +
        escapeHtml(track.badgeImage) +
        '" alt="' +
        escapeHtml(track.title) +
        ' 배지"/></div>'
      );
    }
    return (
      '<div class="' +
      cls +
      '"' +
      earnedStyle +
      '><span class="badge-circle-name"' +
      (collected ? ' style="color:' + track.color.ink + ';"' : "") +
      ">" +
      escapeHtml(track.title) +
      "</span></div>"
    );
  }

  function renderMiniBar(track) {
    const count = getBadgeCount();
    const stepOrder = STEP_LABELS.map(function (s) {
      return s.key;
    });
    const currentStepIdx = stepOrder.indexOf(state.view);
    const comicLocked = state.view === "comic" && hasComic(track);
    const missionLocked = !isMissionSolved(track);

    const stepsHtml = STEP_LABELS.map(function (s, idx) {
      let cls = "mini-step-item";
      if (idx === currentStepIdx) cls += " is-active";
      else if (idx < currentStepIdx) cls += " is-done";
      const isStepLocked =
        (comicLocked && s.key !== "comic") ||
        (missionLocked && (s.key === "promise" || s.key === "badge")) ||
        (s.key === "badge" && !state.badges[track.id]);
      if (isStepLocked) cls += " is-locked";
      const sep = idx < STEP_LABELS.length - 1 ? '<span class="mini-step-sep" aria-hidden="true">·</span>' : "";
      if (isStepLocked) {
        return '<span class="' + cls + '">' + s.label + "</span>" + sep;
      }
      return (
        '<button type="button" class="' +
        cls +
        '" data-step="' +
        s.key +
        '">' +
        s.label +
        "</button>" +
        sep
      );
    }).join("");

    const miniDiscsHtml = TRACKS.map(function (t, i) {
      const collected = state.badges[t.id];
      const cls = "mini-lp-btn" + (i === state.trackIndex ? " is-current" : "");
      return (
        '<button type="button" class="' +
        cls +
        '" data-goto-track="' +
        i +
        '"' +
        (comicLocked ? " disabled" : "") +
        ' aria-label="Track ' +
        t.num +
        " " +
        t.title +
        (collected ? " 배지 획득 완료" : " 미획득(흑백)") +
        '" title="' +
        t.num +
        " " +
        t.title +
        '">' +
        getLpDiscSvg(t, collected, false, true) +
        "</button>"
      );
    }).join("");

    return (
      '<header class="mini-bar">' +
      '<div class="mini-bar-left">' +
      '<button type="button" class="home-chip" data-action="home" aria-label="앨범 보드로 돌아가기">' +
      '<span aria-hidden="true">←</span> 앨범 보드' +
      "</button>" +
      '<div class="mini-track-title">' +
      '<span class="mini-track-num">Track ' +
      track.num +
      "</span>" +
      '<span class="mini-track-name">' +
      track.title +
      "</span>" +
      "</div>" +
      "</div>" +
      '<nav class="mini-steps" aria-label="트랙 진행 단계">' +
      stepsHtml +
      "</nav>" +
      '<div class="mini-bar-right">' +
      '<div class="mini-lp-row">' +
      miniDiscsHtml +
      "</div>" +
      '<span class="mini-count">' +
      count +
      " / 5</span>" +
      "</div>" +
      "</header>"
    );
  }

  function renderHome() {
    const badgeCount = getBadgeCount();
    const allDone = badgeCount === 5;
    const primaryLabel = allDone
      ? "다짐서 만들기"
      : badgeCount === 0
      ? "첫 트랙 시작하기"
      : "이어서 트랙 듣기";
    const primaryAction = allDone ? "certificate" : "continue";

    const discsHtml = TRACKS.map(function (t, i) {
      const done = state.badges[t.id];
      return (
        '<button type="button" class="shelf-disc-btn" data-goto-track="' +
        i +
        '" aria-label="' +
        t.title +
        (done ? " 배지 완료" : " 열기(미획득 흑백)") +
        '">' +
        '<div class="shelf-disc-wrap">' +
        getLpDiscSvg(t, done, false, false) +
        "</div>" +
        "</button>"
      );
    }).join("");

    const cardsHtml = TRACKS.map(function (t, i) {
      const done = state.badges[t.id];
      const checkedCount = getTrackCheckedCount(t);
      const statusText = done
        ? "배지 완료"
        : checkedCount > 0
        ? checkedCount + " / 3 체크"
        : "약속 3개";
      const vars =
        "--c-bg:" +
        t.color.bg +
        ";--c-border:" +
        t.color.border +
        ";--c-ink:" +
        t.color.ink +
        ";--c-accent-dark:" +
        t.color.accentDark +
        ";";
      return (
        '<button type="button" class="track-card" style="' +
        vars +
        '" data-goto-track="' +
        i +
        '">' +
        '<div class="track-card-top">' +
        '<span class="track-card-num">Track ' +
        t.num +
        "</span>" +
        '<span class="track-card-status">' +
        statusText +
        "</span>" +
        "</div>" +
        '<div class="track-card-icon">' +
        getTrackIconSvg(t.icon, t.color) +
        "</div>" +
        "<div>" +
        '<h2 class="track-card-title">' +
        t.title +
        "</h2>" +
        '<p class="track-card-sub">' +
        t.subtitle +
        "</p>" +
        "</div>" +
        '<div class="track-card-foot">' +
        "<span>" +
        (done ? "다시 보기" : "들어가기") +
        "</span>" +
        '<span aria-hidden="true">→</span>' +
        "</div>" +
        "</button>"
      );
    }).join("");

    appEl.innerHTML =
      '<div class="home-source-banner screen-enter">' +
      escapeHtml(DATA.sourceBanner) +
      "</div>" +
      '<div class="home-grid screen-enter">' +
      '<section class="home-hero">' +
      "<div>" +
      '<div class="home-brand-row">' +
      renderEmblemHtml(false) +
      "<div>" +
      '<div class="home-kicker">' +
      escapeHtml(DATA.schoolName) +
      " · " +
      escapeHtml(DATA.conceptTitle) +
      "</div>" +
      '<h1 class="home-title">' +
      escapeHtml(DATA.appTitle) +
      "</h1>" +
      "</div>" +
      "</div>" +
      '<p class="home-sub">5대 핵심 가치를 하나씩 살펴보며 약속에 체크하고, 배지 5개를 모아 나만의 다짐서를 완성해요.</p>' +
      "</div>" +
      "<div>" +
      '<div class="home-actions">' +
      '<button type="button" class="btn btn-primary" data-action="' +
      primaryAction +
      '">' +
      primaryLabel +
      ' <span aria-hidden="true">→</span></button>' +
      (allDone
        ? '<button type="button" class="btn btn-soft" data-action="reset">처음부터 다시</button>'
        : badgeCount > 0
        ? '<button type="button" class="btn btn-text" data-action="reset">처음부터 다시</button>'
        : "") +
      "</div>" +
      '<div class="home-meta">' +
      DATA.sourceNote +
      " · 저장·전송 없음" +
      "</div>" +
      "</div>" +
      "</section>" +
      '<section class="home-shelf" aria-label="모은 배지 보드">' +
      '<div class="shelf-head">' +
      '<h2 class="shelf-title">내 앨범 배지</h2>' +
      '<span class="shelf-count">' +
      badgeCount +
      " / 5</span>" +
      "</div>" +
      '<div class="shelf-discs-area">' +
      '<div class="shelf-discs">' +
      discsHtml +
      "</div>" +
      (hasAnyAiBadge()
        ? '<small class="ai-credit badge-row-credit">' +
          escapeHtml(DATA.badgeCreditText || "배지 그림: 생성형 AI로 제작") +
          "</small>"
        : "") +
      "</div>" +
      '<div class="shelf-note">' +
      (allDone
        ? "모든 트랙을 완성했어요! 이제 다짐서를 만들 수 있어요."
        : "각 트랙의 약속 3개를 체크하면 LP 배지가 여기 꽂혀요.") +
      "</div>" +
      "</section>" +
      '<section class="home-tracks" aria-label="5대 핵심 가치 트랙 목록">' +
      cardsHtml +
      "</section>" +
      "</div>" +
      '<div class="home-bottom-bar screen-enter">' +
      '<button type="button" class="home-sticker-btn" data-action="stickers">' +
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="6" y="14" width="12" height="7" rx="1" stroke="currentColor" stroke-width="2.2"/>' +
      "</svg>" +
      "<span>스티커 인쇄</span>" +
      "</button>" +
      (DATA.background && DATA.background.creditText
        ? '<footer class="home-bg-credit">' + escapeHtml(DATA.background.creditText) + "</footer>"
        : "") +
      "</div>";
  }

  // 만화 자동 재생 & 음성 타이머 관리 (소리 켜짐: 음성 끝나면 다음 컷 / 꺼짐: 6초 뒤 · 건너뛰기 불가)
  const COMIC_END_PAUSE_MS = 650;
  let comicPanelTimer = null;
  let comicProgressTimer = null;
  let comicAudio = null;
  let comicActiveTrack = null;
  let comicCurrentIdx = 0;
  let comicPanelStartedAt = 0;
  let comicPanelExpectedMs = 6000;

  function stopComicAudio() {
    if (comicAudio) {
      try {
        comicAudio.onended = null;
        comicAudio.onerror = null;
        comicAudio.onloadedmetadata = null;
        comicAudio.pause();
        comicAudio.currentTime = 0;
      } catch (e) {
        // 오디오 정지 오류 무시
      }
      comicAudio = null;
    }
  }

  function clearComicTimers() {
    if (comicPanelTimer) {
      window.clearTimeout(comicPanelTimer);
      comicPanelTimer = null;
    }
    if (comicProgressTimer) {
      window.clearInterval(comicProgressTimer);
      comicProgressTimer = null;
    }
  }

  function stopComicPlayback() {
    clearComicTimers();
    stopComicAudio();
    comicActiveTrack = null;
  }

  function updateSoundButtonUi() {
    const btn = document.getElementById("sound-toggle-btn");
    const label = document.getElementById("sound-toggle-label");
    if (!btn) return;
    btn.setAttribute("aria-pressed", state.soundOn ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      state.soundOn ? "소리 켜짐 (누르면 끄기)" : "소리 꺼짐 (누르면 켜기)"
    );
    btn.classList.toggle("is-muted", !state.soundOn);
    if (label) {
      label.textContent = state.soundOn ? "소리 켜짐" : "소리 꺼짐";
    }
  }

  function updateComicProgressBar(track) {
    const el = document.getElementById("comic-progress-fill");
    if (!el || !track || !hasComic(track)) return;
    const totalPanels = track.comic.panels.length;
    let frac = 0;

    if (state.soundOn && comicAudio && comicAudio.duration > 0 && isFinite(comicAudio.duration)) {
      frac = Math.min(1, comicAudio.currentTime / comicAudio.duration);
    } else {
      const elapsed = Date.now() - comicPanelStartedAt;
      frac = Math.min(1, elapsed / Math.max(1, comicPanelExpectedMs));
    }

    const totalPct = Math.min(100, ((comicCurrentIdx + frac) / totalPanels) * 100);
    el.style.width = totalPct.toFixed(2) + "%";
  }

  function updateComicPanelDom(track, panelIdx) {
    const panels = track.comic.panels;
    const panel = panels[panelIdx];
    const imgEl = document.getElementById("comic-frame-img");
    const bubbleEl = document.getElementById("comic-bubble");
    const speakerEl = document.getElementById("comic-bubble-speaker");
    const textEl = document.getElementById("comic-bubble-text");
    if (!imgEl || !bubbleEl || !panel) return;

    imgEl.src = panel.image;
    imgEl.alt = track.title + " 만화 장면";
    bubbleEl.className = "comic-bubble comic-bubble-" + (panel.bubblePos || "center-down");
    if (speakerEl) speakerEl.textContent = panel.speaker || "";
    if (textEl) textEl.textContent = panel.line || "";

    bubbleEl.classList.remove("is-entering");
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add("is-entering");
  }

  function advanceComicPanel(track) {
    if (state.view !== "comic" || comicActiveTrack !== track) {
      stopComicPlayback();
      return;
    }
    const panels = track.comic.panels;
    comicCurrentIdx += 1;
    if (comicCurrentIdx >= panels.length) {
      const el = document.getElementById("comic-progress-fill");
      if (el) el.style.width = "100%";
      stopComicPlayback();
      state.view = "explain";
      render();
      return;
    }
    updateComicPanelDom(track, comicCurrentIdx);
    playCurrentComicPanel(track);
  }

  function startFallbackTimer(track, durationMs) {
    if (comicPanelTimer) {
      window.clearTimeout(comicPanelTimer);
      comicPanelTimer = null;
    }
    comicPanelStartedAt = Date.now();
    comicPanelExpectedMs = durationMs;
    comicPanelTimer = window.setTimeout(function () {
      advanceComicPanel(track);
    }, durationMs);
  }

  function playCurrentComicPanel(track) {
    stopComicAudio();
    if (comicPanelTimer) {
      window.clearTimeout(comicPanelTimer);
      comicPanelTimer = null;
    }
    const panel = track.comic.panels[comicCurrentIdx];
    const fallbackMs = Number(track.comic.durationMs) || 6000;
    comicPanelStartedAt = Date.now();
    comicPanelExpectedMs = fallbackMs;

    if (!state.soundOn || !panel || !panel.audio) {
      startFallbackTimer(track, fallbackMs);
      return;
    }

    const audio = new Audio(panel.audio);
    comicAudio = audio;

    audio.onloadedmetadata = function () {
      if (comicAudio === audio && audio.duration > 0 && isFinite(audio.duration)) {
        comicPanelExpectedMs = audio.duration * 1000 + COMIC_END_PAUSE_MS;
      }
    };

    audio.onended = function () {
      if (comicAudio !== audio || state.view !== "comic" || comicActiveTrack !== track) return;
      comicAudio = null;
      comicPanelTimer = window.setTimeout(function () {
        advanceComicPanel(track);
      }, COMIC_END_PAUSE_MS);
    };

    audio.onerror = function () {
      if (comicAudio !== audio || state.view !== "comic" || comicActiveTrack !== track) return;
      comicAudio = null;
      startFallbackTimer(track, fallbackMs);
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(function () {
        if (comicAudio !== audio || state.view !== "comic" || comicActiveTrack !== track) return;
        comicAudio = null;
        startFallbackTimer(track, fallbackMs);
      });
    }
  }

  function startComicPlayback(track) {
    stopComicPlayback();
    comicActiveTrack = track;
    comicCurrentIdx = 0;

    // 4장 모두 미리 불러와 컷 전환 시 깜빡임 방지
    track.comic.panels.forEach(function (p) {
      if (p.image) {
        const pre = new Image();
        pre.src = p.image;
      }
    });

    const fillEl = document.getElementById("comic-progress-fill");
    if (fillEl) fillEl.style.width = "0%";

    comicProgressTimer = window.setInterval(function () {
      if (state.view !== "comic" || comicActiveTrack !== track) {
        stopComicPlayback();
        return;
      }
      updateComicProgressBar(track);
    }, 50);

    playCurrentComicPanel(track);
  }

  function toggleGlobalSound() {
    state.soundOn = !state.soundOn;
    updateSoundButtonUi();

    if (state.view === "comic" && comicActiveTrack && hasComic(comicActiveTrack)) {
      const track = comicActiveTrack;
      if (state.soundOn) {
        // 소리 켬: 현재 컷 대사 처음부터 재생
        playCurrentComicPanel(track);
      } else {
        // 소리 끔: 음성 중지 후 현재 컷을 6초 타이머로 이어 진행
        stopComicAudio();
        startFallbackTimer(track, Number(track.comic.durationMs) || 6000);
      }
    }
  }

  function renderComic(track) {
    setTrackTheme(track);
    if (hasComic(track)) {
      const first = track.comic.panels[0];
      appEl.innerHTML =
        renderMiniBar(track) +
        '<div class="track-body screen-enter">' +
        '<section class="comic-player" aria-label="' +
        escapeHtml(track.title) +
        ' 만화">' +
        '<div class="comic-stage-frame">' +
        '<img id="comic-frame-img" class="comic-frame-img" src="' +
        escapeHtml(first.image) +
        '" alt="' +
        escapeHtml(track.title) +
        ' 만화 장면"/>' +
        '<div id="comic-bubble" class="comic-bubble comic-bubble-' +
        escapeHtml(first.bubblePos || "center-down") +
        ' is-entering">' +
        '<span id="comic-bubble-speaker" class="comic-bubble-speaker">' +
        escapeHtml(first.speaker || "") +
        "</span>" +
        '<span id="comic-bubble-text" class="comic-bubble-text">' +
        escapeHtml(first.line || "") +
        "</span>" +
        "</div>" +
        "</div>" +
        '<div class="comic-player-foot">' +
        '<div class="comic-progress-track" role="progressbar" aria-label="만화 진행 바">' +
        '<div id="comic-progress-fill" class="comic-progress-fill"></div>' +
        "</div>" +
        (track.comic.aiGenerated
          ? '<small class="ai-credit comic-ai-credit">' +
            escapeHtml(track.comic.creditText || "그림: 생성형 AI로 제작") +
            "</small>"
          : "") +
        "</div>" +
        "</section>" +
        "</div>";

      startComicPlayback(track);
      return;
    }

    stopComicPlayback();
    const panelPhases = ["1컷 · 시작", "2컷 · 고민", "3컷 · 확인", "4컷 · 다짐"];
    const panelsHtml = panelPhases
      .map(function (label, idx) {
        return (
          '<article class="comic-panel" aria-label="' +
          track.title +
          " 만화 " +
          label +
          '">' +
          '<div class="comic-panel-head">' +
          '<span class="comic-panel-num">' +
          (idx + 1) +
          "컷</span>" +
          '<span class="comic-panel-phase">' +
          label.split(" · ")[1] +
          "</span>" +
          "</div>" +
          '<div class="comic-panel-placeholder">' +
          '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
          '<rect x="8" y="12" width="48" height="36" rx="6" stroke="currentColor" stroke-width="2.5" stroke-dasharray="5 4"/>' +
          '<path d="M18 39L27 29L35 37L42 30L48 39" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="23" cy="23" r="3.5" fill="currentColor"/>' +
          "</svg>" +
          "<span>만화 장면이 들어갈 자리예요</span>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    appEl.innerHTML =
      renderMiniBar(track) +
      '<div class="track-body screen-enter">' +
      '<div class="track-main">' +
      '<div class="comic-layout">' +
      '<aside class="comic-intro">' +
      "<div>" +
      '<div class="step-kicker">Track ' +
      track.num +
      " · 1단계</div>" +
      '<h1 class="step-heading">4컷 만화</h1>' +
      '<p class="step-desc"><strong>' +
      track.title +
      "</strong> 트랙의 첫 순서예요. " +
      track.subtitle +
      " 이야기를 만화로 만나 볼 자리입니다.</p>" +
      "</div>" +
      '<div class="comic-tip-box">만화 그림과 말풍선은 나중에 채울 예정이에요. 지금은 다음 버튼을 눌러 <strong>핵심 가치 설명</strong>으로 넘어가요.</div>' +
      "</aside>" +
      '<section class="comic-grid" aria-label="4컷 만화 칸">' +
      panelsHtml +
      "</section>" +
      "</div>" +
      "</div>" +
      '<footer class="track-footer">' +
      '<button type="button" class="btn btn-soft" data-action="home">← 앨범 보드</button>' +
      '<span class="footer-hint">4컷 만화 자리 (추후 삽입)</span>' +
      '<button type="button" class="btn btn-track" data-step="explain">설명 보기 →</button>' +
      "</footer>" +
      "</div>";
  }

  function renderExplain(track) {
    setTrackTheme(track);
    const stagesHtml = track.stages
      .map(function (st) {
        return (
          '<article class="stage-row-card">' +
          '<div class="stage-row-phase">' +
          '<span class="stage-row-label">' +
          escapeHtml(st.phase) +
          "</span>" +
          (st.cite ? '<span class="stage-row-cite">' + escapeHtml(st.cite) + "</span>" : "") +
          "</div>" +
          '<p class="stage-row-text">' +
          escapeHtml(st.text) +
          "</p>" +
          "</article>"
        );
      })
      .join("");

    const backAction = hasComic(track)
      ? '<button type="button" class="btn btn-soft" data-step="comic">← 만화로</button>'
      : '<button type="button" class="btn btn-soft" data-action="home">← 앨범 보드</button>';
    const nextAction = hasMission(track)
      ? '<button type="button" class="btn btn-track" data-step="mission">상황 미션으로 →</button>'
      : '<button type="button" class="btn btn-track" data-step="promise">약속 체크로 →</button>';

    appEl.innerHTML =
      renderMiniBar(track) +
      '<div class="track-body screen-enter">' +
      '<div class="track-main">' +
      '<div class="explain-layout">' +
      '<section class="explain-hero">' +
      '<div class="explain-hero-top">' +
      '<div class="explain-icon">' +
      getTrackIconSvg(track.icon, track.color) +
      "</div>" +
      "<div>" +
      '<div class="step-kicker">Track ' +
      track.num +
      " · 2단계 · 핵심 가치 설명</div>" +
      '<h1 class="explain-title">' +
      escapeHtml(track.title) +
      "</h1>" +
      "</div>" +
      "</div>" +
      '<p class="explain-def">' +
      escapeHtml(track.definition) +
      "</p>" +
      (track.definitionCite
        ? '<div class="explain-cite">(' + escapeHtml(track.definitionCite) + ")</div>"
        : "") +
      "</section>" +
      '<section class="explain-stages" aria-label="활용 전중후 핵심 내용">' +
      stagesHtml +
      "</section>" +
      "</div>" +
      "</div>" +
      '<footer class="track-footer">' +
      backAction +
      '<span class="footer-hint">' +
      (hasComic(track)
        ? hasMission(track)
          ? "설명을 읽고 다음 단계로 넘어가요"
          : "미션은 준비 중이라 약속 체크로 바로 이어져요"
        : "만화와 미션은 준비 중이라 설명부터 시작해요") +
      "</span>" +
      nextAction +
      "</footer>" +
      "</div>";
  }

  function buildSafetySceneSvg() {
    return (
      '<svg class="m-photo-svg" viewBox="0 0 640 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="640" height="320" fill="#DDF3FF"/>' +
      '<rect y="190" width="640" height="130" fill="#BEE6A8"/>' +
      '<circle cx="565" cy="54" r="28" fill="#FFE27A"/>' +
      // 배경 현수막 (아파트 동·호수 축하 문구)
      '<line x1="125" y1="22" x2="125" y2="95" stroke="#8C6A50" stroke-width="4"/>' +
      '<line x1="355" y1="22" x2="355" y2="95" stroke="#8C6A50" stroke-width="4"/>' +
      '<rect x="132" y="34" width="216" height="58" rx="10" fill="#FFF7DF" stroke="#E0B15D" stroke-width="3"/>' +
      '<text x="240" y="57" text-anchor="middle" font-size="14" font-weight="800" fill="#6E4B17">하늘아파트 103동 502호</text>' +
      '<text x="240" y="77" text-anchor="middle" font-size="12" font-weight="700" fill="#8C6A30">생일 축하해요 🎉</text>' +
      // 공원 나무와 꽃
      '<rect x="525" y="128" width="22" height="72" rx="6" fill="#9A6C49"/>' +
      '<circle cx="536" cy="112" r="46" fill="#63BE7A"/>' +
      '<circle cx="505" cy="126" r="28" fill="#77CC8B"/>' +
      '<circle cx="566" cy="126" r="26" fill="#77CC8B"/>' +
      '<circle cx="482" cy="196" r="8" fill="#FF92A5"/>' +
      '<circle cx="502" cy="202" r="7" fill="#FFD166"/>' +
      '<circle cx="592" cy="198" r="8" fill="#FF92A5"/>' +
      // 학생 캐릭터 (명찰 착용)
      '<rect x="92" y="160" width="126" height="128" rx="34" fill="#9CCCF4" stroke="#5A8EBA" stroke-width="3"/>' +
      '<circle cx="155" cy="126" r="44" fill="#FFE0C2" stroke="#D1A682" stroke-width="2.5"/>' +
      '<path d="M111 124 C112 86 198 86 199 124 C186 106 124 106 111 124 Z" fill="#4A3832"/>' +
      '<circle cx="141" cy="128" r="4.5" fill="#2F2625"/>' +
      '<circle cx="169" cy="128" r="4.5" fill="#2F2625"/>' +
      '<path d="M146 142 Q155 151 164 142" stroke="#2F2625" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      // 가방 (전화번호 이름표)
      '<rect x="308" y="176" width="102" height="106" rx="22" fill="#F29F7E" stroke="#C56D4C" stroke-width="3"/>' +
      '<rect x="328" y="196" width="62" height="44" rx="10" fill="#FFE8DC" stroke="#C56D4C" stroke-width="2"/>' +
      '<path d="M336 176 C336 154 382 154 382 176" stroke="#C56D4C" stroke-width="6" fill="none"/>' +
      // 돗자리 & 도시락 통
      '<polygon points="432,265 592,265 612,308 412,308" fill="#FFF0C9" stroke="#E0B663" stroke-width="3"/>' +
      '<rect x="462" y="218" width="96" height="58" rx="12" fill="#FFD166" stroke="#C48F1A" stroke-width="3"/>' +
      '<rect x="462" y="236" width="96" height="8" fill="#FFE599"/>' +
      '</svg>'
    );
  }

  function renderMissionBody(track, m, ms) {
    if (m.mode === "order") {
      const done = Boolean(ms.solved);
      const hasError = Boolean(ms.feedback && !done);
      // 다 맞히면 카드가 1→5 바른 순서로 가지런히 정리되어 성취감을 줍니다.
      const displayItems = done
        ? m.items.slice().sort(function (a, b) { return a.order - b.order; })
        : m.items;

      const cardsHtml = displayItems
        .map(function (it) {
          const idx = ms.picks.indexOf(it.id);
          const picked = idx !== -1;
          const assignedNum = idx + 1;
          const isWrongCard = hasError && picked && it.order !== assignedNum;
          return (
            '<button type="button" class="m-order-card' +
            (picked ? " is-picked" : "") +
            (done ? " is-correct" : "") +
            (isWrongCard ? " is-wrong" : "") +
            '" data-m-order="' +
            it.id +
            '"' +
            (done ? " disabled" : "") +
            ' aria-pressed="' +
            (picked ? "true" : "false") +
            '">' +
            '<span class="m-order-badge">' +
            (done ? assignedNum + "✓" : picked ? assignedNum : "") +
            "</span>" +
            '<span class="m-emoji-bubble" aria-hidden="true">' +
            escapeHtml(it.emoji) +
            "</span>" +
            '<span class="m-card-text">' +
            escapeHtml(it.text) +
            "</span>" +
            (picked && !done
              ? '<span class="m-undo-hint" aria-hidden="true">눌러서 취소</span>'
              : !picked && !done
              ? '<span class="m-pick-hint" aria-hidden="true">' + (ms.picks.length + 1) + "번?</span>"
              : "") +
            "</button>"
          );
        })
        .join("");

      return '<div class="m-order-pool" aria-label="할 일 카드">' + cardsHtml + "</div>";
    }

    if (m.mode === "dismiss") {
      const rowsHtml = m.items
        .map(function (it) {
          const isClosed = Boolean(ms.closed[it.id]);
          const isWrong = ms.wrongId === it.id;
          return (
            '<div class="m-toast' +
            (isClosed ? " is-closed" : "") +
            (isWrong ? " is-shake" : "") +
            '">' +
            '<span class="m-toast-emoji">' +
            escapeHtml(it.emoji) +
            "</span>" +
            '<span class="m-toast-text">' +
            escapeHtml(it.text) +
            "</span>" +
            (isClosed
              ? '<span class="m-toast-done">닫았어요 ✓</span>'
              : '<button type="button" class="m-toast-close" data-m-dismiss="' +
                it.id +
                '" aria-label="알림 닫기">✕</button>') +
            "</div>"
          );
        })
        .join("");

      return '<div class="m-toast-list">' + rowsHtml + "</div>";
    }

    if (m.mode === "toggle") {
      const rowsHtml = m.items
        .map(function (it) {
          const isOn = Boolean(ms.vals[it.id]);
          const isWrong = Boolean(ms.wrongIds[it.id]);
          return (
            '<button type="button" class="m-toggle-row' +
            (isOn ? " is-on" : "") +
            (isWrong ? " is-wrong" : "") +
            '" data-m-toggle="' +
            it.id +
            '" aria-pressed="' +
            (isOn ? "true" : "false") +
            '">' +
            '<span class="m-toggle-emoji">' +
            escapeHtml(it.emoji) +
            "</span>" +
            '<span class="m-toggle-text">' +
            escapeHtml(it.text) +
            "</span>" +
            '<span class="m-switch" aria-hidden="true"><span class="m-switch-knob"></span></span>' +
            "</button>"
          );
        })
        .join("");

      return (
        '<div class="m-toggle-wrap">' +
        '<div class="m-toggle-list">' +
        rowsHtml +
        "</div>" +
        '<div class="m-action-row">' +
        '<button type="button" class="btn btn-track m-check-btn" data-m-action="check-toggle">설정 확인하기</button>' +
        "</div>" +
        "</div>"
      );
    }

    if (m.mode === "redact") {
      const hotspotsHtml = m.items
        .map(function (it) {
          const isHidden = Boolean(ms.hidden[it.id]);
          const isWrong = ms.wrongId === it.id;
          return (
            '<button type="button" class="m-hotspot' +
            (isHidden ? " is-hidden" : "") +
            (isWrong ? " is-shake" : "") +
            '" style="left:' +
            it.x +
            "%;top:" +
            it.y +
            '%;" data-m-redact="' +
            it.id +
            '">' +
            (isHidden
              ? '<span class="m-mosaic">🔒 가림</span>'
              : '<span class="m-hotspot-emoji">' +
                escapeHtml(it.emoji) +
                "</span>" +
                '<span class="m-hotspot-label">' +
                escapeHtml(it.label) +
                "</span>" +
                '<span class="m-hotspot-sub">' +
                escapeHtml(it.detail) +
                "</span>") +
            "</button>"
          );
        })
        .join("");

      return (
        '<div class="m-photo-frame">' +
        buildSafetySceneSvg() +
        hotspotsHtml +
        "</div>"
      );
    }

    if (m.mode === "match") {
      const slotsHtml = m.slots
        .map(function (sl) {
          const placedId = ms.placed[sl.id];
          const placedItem = placedId
            ? m.items.find(function (it) { return it.id === placedId; })
            : null;
          return (
            '<div class="m-slide-card' +
            (placedItem ? " is-matched" : "") +
            '" data-m-slot="' +
            sl.id +
            '">' +
            '<div class="m-slide-art">' +
            '<span class="m-slide-emoji">' +
            escapeHtml(sl.emoji) +
            "</span>" +
            '<div class="m-slide-label">' +
            escapeHtml(sl.label) +
            "</div>" +
            '<div class="m-slide-note">' +
            escapeHtml(sl.note) +
            "</div>" +
            "</div>" +
            '<button type="button" class="m-drop-zone' +
            (ms.selectedItem && !placedItem ? " is-ready" : "") +
            '" data-m-place-slot="' +
            sl.id +
            '">' +
            (placedItem
              ? escapeHtml(placedItem.emoji + " " + placedItem.text)
              : "여기에 출처 놓기") +
            "</button>" +
            "</div>"
          );
        })
        .join("");

      const chipsHtml = m.items
        .map(function (it) {
          const used = Object.keys(ms.placed).some(function (k) {
            return ms.placed[k] === it.id;
          });
          const isSelected = ms.selectedItem === it.id;
          const isWrong = ms.wrongId === it.id;
          return (
            '<button type="button" draggable="' +
            (used ? "false" : "true") +
            '" class="m-source-chip' +
            (used ? " is-used" : "") +
            (isSelected ? " is-selected" : "") +
            (isWrong ? " is-shake" : "") +
            '" data-m-chip="' +
            it.id +
            '"' +
            (used ? " disabled" : "") +
            ">" +
            '<span class="m-card-emoji">' +
            escapeHtml(it.emoji) +
            "</span>" +
            '<span class="m-card-text">' +
            escapeHtml(it.text) +
            "</span>" +
            "</button>"
          );
        })
        .join("");

      return (
        '<div class="m-match-wrap">' +
        '<div class="m-slide-row">' +
        slotsHtml +
        "</div>" +
        '<div class="m-chip-tray" aria-label="출처 스티커">' +
        chipsHtml +
        "</div>" +
        "</div>"
      );
    }

    return "";
  }

  function renderMission(track) {
    setTrackTheme(track);
    const m = track.mission;
    if (!m) {
      state.view = "promise";
      renderPromise(track);
      return;
    }
    const ms = getMissionState(track);
    const bodyHtml = renderMissionBody(track, m, ms);
    const isOrderWrong = m.mode === "order" && Boolean(ms.feedback) && !ms.solved;
    const resultCls = ms.solved
      ? "mission-result is-ok"
      : ms.feedback
      ? "mission-result is-hint is-shake"
      : "mission-result";

    let resultHtml = "";
    const nextStepNum = m.mode === "order" ? Math.min(ms.picks.length + 1, m.items.length) : 0;
    const pickedCount = m.mode === "order" ? ms.picks.length : 0;
    const totalCount = m.mode === "order" ? m.items.length : 0;

    if (ms.solved) {
      resultHtml =
        '<div class="mission-result-copy">' +
        '<strong class="mission-result-title">🎉 미션 완료!</strong> ' +
        '<span class="mission-result-text">' +
        escapeHtml(m.takeaway) +
        "</span>" +
        "</div>" +
        '<button type="button" class="btn btn-track mission-next-btn" data-step="promise">약속 보러 가기 →</button>';
    } else if (ms.feedback) {
      resultHtml =
        '<div class="mission-result-copy">' +
        '<strong class="mission-result-title">💡 힌트</strong> ' +
        '<span class="mission-result-text">' +
        escapeHtml(ms.feedback) +
        "</span>" +
        "</div>" +
        '<button type="button" class="btn btn-soft mission-retry-btn" data-m-action="reset">다시 하기</button>';
    } else {
      resultHtml =
        '<div class="mission-result-copy">' +
        '<span class="mission-result-text">지금은 <strong>' +
        nextStepNum +
        '번</strong>에 들어갈 카드를 눌러 주세요! <span class="mission-count">(' +
        pickedCount +
        " / " +
        totalCount +
        ")</span></span>" +
        "</div>" +
        '<button type="button" class="btn btn-soft mission-retry-btn" data-step="explain">← 설명으로</button>';
    }

    appEl.innerHTML =
      renderMiniBar(track) +
      '<div class="track-body mission-screen-body screen-enter">' +
      // 1~2. '미션' 꼬리표·제목 + 상황·지시 (밝은 카드 위로 올려 pool 배경 위에서도 또렷하게)
      '<header class="mission-hero-card">' +
      '<div class="mission-head">' +
      '<span class="mission-tag">미션</span>' +
      '<h1 class="mission-title">' +
      escapeHtml(m.title) +
      "</h1>" +
      "</div>" +
      '<p class="mission-situation">' +
      escapeHtml(m.situation) +
      "</p>" +
      '<p class="mission-instruction">' +
      escapeHtml(m.instruction) +
      "</p>" +
      "</header>" +
      // 3. 조작 화면: 진짜 디벗 화면처럼 보이는 카드 하나
      '<section class="mission-dibot-frame' +
      (isOrderWrong ? " is-shake" : "") +
      '" aria-label="' +
      escapeHtml(m.screenLabel) +
      '">' +
      '<div class="dibot-camera" aria-hidden="true"></div>' +
      '<div class="dibot-screen">' +
      '<div class="dibot-status-bar">' +
      '<span class="dibot-app-name">' +
      escapeHtml(m.screenLabel) +
      "</span>" +
      '<div class="dibot-status-right">' +
      (!ms.solved && !ms.feedback && totalCount > 0
        ? '<span class="dibot-next-pill">다음 번호: ' + nextStepNum + "번</span>"
        : "") +
      (!ms.solved
        ? '<button type="button" class="dibot-reset-btn" data-m-action="reset">처음부터</button>'
        : '<span class="dibot-done-mark">바른 순서 완성 ✓</span>') +
      "</div>" +
      "</div>" +
      '<div class="dibot-content">' +
      bodyHtml +
      "</div>" +
      "</div>" +
      "</section>" +
      // 4. 결과 칸
      '<footer class="' +
      resultCls +
      '" role="status" aria-live="polite">' +
      resultHtml +
      "</footer>" +
      "</div>";
  }

  function handleMissionPlaceMatch(track, itemId, slotId) {
    const m = track.mission;
    const ms = getMissionState(track);
    if (!m || m.mode !== "match" || !itemId || !slotId) return;
    if (ms.placed[slotId]) return;
    const item = m.items.find(function (it) { return it.id === itemId; });
    if (!item) return;

    if (item.matchSlot === slotId) {
      ms.placed[slotId] = item.id;
      ms.selectedItem = "";
      ms.wrongId = "";
      ms.feedback = "";
      const allDone = m.slots.every(function (sl) { return Boolean(ms.placed[sl.id]); });
      if (allDone) {
        ms.solved = true;
        ms.isOk = true;
      }
    } else {
      ms.wrongId = item.id;
      ms.feedback = m.hint;
      ms.isOk = false;
    }
    renderMission(track);
  }

  function renderPromise(track) {
    setTrackTheme(track);
    const checkedCount = getTrackCheckedCount(track);
    const allChecked = checkedCount === track.promises.length;

    const cardsHtml = track.promises
      .map(function (p, i) {
        const isChecked = state.checked[track.id][p.id];
        return (
          '<button type="button" class="promise-card' +
          (isChecked ? " is-checked" : "") +
          '" data-toggle-promise="' +
          p.id +
          '" aria-pressed="' +
          (isChecked ? "true" : "false") +
          '">' +
          '<span class="promise-check" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="none">' +
          '<path d="M5 12.5L10 17.5L19 7.5" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
          "</svg>" +
          "</span>" +
          '<span class="promise-copy">' +
          '<span class="promise-text">' +
          escapeHtml(p.text) +
          "</span>" +
          (p.cite ? '<span class="promise-cite">' + escapeHtml(p.cite) + "</span>" : "") +
          "</span>" +
          '<span class="promise-num">0' +
          (i + 1) +
          "</span>" +
          "</button>"
        );
      })
      .join("");

    const backPromiseBtn = hasMission(track)
      ? '<button type="button" class="btn btn-soft" data-step="mission">← 미션으로</button>'
      : '<button type="button" class="btn btn-soft" data-step="explain">← 설명으로</button>';

    appEl.innerHTML =
      renderMiniBar(track) +
      '<div class="track-body screen-enter">' +
      '<div class="track-main">' +
      '<div class="promise-layout">' +
      '<div class="promise-head">' +
      '<h1 class="promise-heading">' +
      escapeHtml(track.title) +
      " 약속 3개를 읽고 체크해요</h1>" +
      '<span class="promise-counter">' +
      checkedCount +
      " / 3 확인</span>" +
      "</div>" +
      '<div class="promise-stack">' +
      cardsHtml +
      "</div>" +
      "</div>" +
      "</div>" +
      '<footer class="track-footer">' +
      backPromiseBtn +
      '<span class="footer-hint">' +
      (allChecked ? "모두 체크했어요! 배지를 받아 보세요." : "3개 모두 체크하면 배지를 받을 수 있어요.") +
      "</span>" +
      '<button type="button" class="btn btn-track" data-action="earn-badge"' +
      (allChecked ? "" : " disabled") +
      ">배지 받기 →</button>" +
      "</footer>" +
      "</div>";
  }

  function buildSparklesMarkup(track) {
    const glyphs = ["♪", "♫", "★", "♪", "✦", "♫", "★", "♪", "✦", "♫", "●", "▲"];
    const palette = [track.color.accent, "#FFB81C", "#1BC59B", "#2F9BFF", "#8C63FF", "#FF6B6B"];
    const items = [];
    for (let i = 0; i < glyphs.length; i++) {
      const angle = (i / glyphs.length) * Math.PI * 2 - Math.PI / 6;
      const dist = i % 2 === 0 ? 22 : 16;
      const x = Math.round(Math.cos(angle) * dist);
      const y = Math.round(Math.sin(angle) * dist);
      const rot = (i % 2 === 0 ? 1 : -1) * (18 + i * 3);
      const delay = (i % 4) * 55;
      const size = i % 3 === 0 ? 4.8 : 3.6;
      items.push(
        '<span class="sparkle-item" style="--sp-x:' +
          x +
          "cqh;--sp-y:" +
          y +
          "cqh;--sp-rot:" +
          rot +
          "deg;--sp-delay:" +
          delay +
          "ms;--sp-size:" +
          size +
          "cqh;--sp-color:" +
          palette[i % palette.length] +
          '">' +
          glyphs[i] +
          "</span>"
      );
    }
    return items.join("");
  }

  function triggerBadgeBurst() {
    const holder = appEl.querySelector(".badge-disc-holder");
    const sparkles = appEl.querySelector(".sparkle-layer");
    if (!holder || !sparkles) return;
    holder.classList.remove("animate-spin-in");
    sparkles.classList.remove("is-bursting");
    void holder.offsetWidth;
    holder.classList.add("animate-spin-in");
    sparkles.classList.add("is-bursting");
  }

  function renderBadge(track) {
    setTrackTheme(track);
    const count = getBadgeCount();
    const allDone = count === 5;
    const nextIdx = getFirstIncompleteTrackIndex();
    const nextTrack = TRACKS[nextIdx];

    appEl.innerHTML =
      renderMiniBar(track) +
      '<div class="track-body screen-enter">' +
      '<div class="track-main">' +
      '<section class="badge-layout" aria-label="배지 획득 축하">' +
      '<div class="badge-stage">' +
      '<div class="sparkle-layer is-bursting" aria-hidden="true">' +
      buildSparklesMarkup(track) +
      "</div>" +
      '<div class="badge-disc-holder animate-spin-in">' +
      '<div class="badge-disc-inner">' +
      getLpDiscSvg(track, true, true, false) +
      "</div>" +
      "</div>" +
      (track.badgeImage ? renderAiCredit(track.badgeAiGenerated, DATA.badgeCreditText) : "") +
      "</div>" +
      '<div class="badge-info">' +
      '<div class="badge-kicker">Track ' +
      track.num +
      " · 배지 획득</div>" +
      '<h1 class="badge-title">' +
      track.title +
      " LP 완성!</h1>" +
      '<p class="badge-desc">' +
      track.title +
      " 약속 3개를 모두 확인했어요.<br/>메인 앨범 보드와 상단 미니 바에 배지가 꽂혔습니다.</p>" +
      '<div class="badge-progress">모은 배지: ' +
      count +
      " / 5</div>" +
      '<div class="badge-actions">' +
      (allDone
        ? '<button type="button" class="btn btn-primary" data-action="certificate">다짐서 만들기 →</button>'
        : '<button type="button" class="btn btn-track" data-goto-track="' +
          nextIdx +
          '">다음 트랙(' +
          nextTrack.title +
          ") →</button>") +
      '<button type="button" class="btn btn-soft" data-action="home">앨범 보드 보기</button>' +
      '<button type="button" class="btn btn-text" data-action="replay-burst">반짝이 다시 보기</button>' +
      "</div>" +
      "</div>" +
      "</section>" +
      "</div>" +
      "</div>";
  }

  function renderCertificate() {
    const todayText = formatKoreanDate(new Date());

    const badgesHtml = TRACKS.map(function (t) {
      return (
        '<div class="cert-badge-item">' +
        '<div class="cert-badge-disc">' +
        getLpDiscSvg(t, true, false, true) +
        "</div>" +
        "<span>" +
        escapeHtml(t.title) +
        "</span>" +
        "</div>"
      );
    }).join("");

    const rightBoxesHtml = TRACKS.map(function (t) {
      const vars =
        "--c-bg:" +
        t.color.bg +
        ";--c-border:" +
        t.color.border +
        ";--c-ink:" +
        t.color.ink +
        ";--c-accent-dark:" +
        t.color.accentDark +
        ";";
      const listHtml = t.promises
        .map(function (p) {
          return "<li>" + escapeHtml(p.text) + "</li>";
        })
        .join("");
      return (
        '<section class="cert-track-box" style="' +
        vars +
        '">' +
        '<div class="cert-track-label">' +
        '<span class="cert-track-num">Track ' +
        t.num +
        "</span>" +
        '<span class="cert-track-name">' +
        escapeHtml(t.title) +
        "</span>" +
        "</div>" +
        '<ul class="cert-promise-list">' +
        listHtml +
        "</ul>" +
        "</section>"
      );
    }).join("");

    appEl.innerHTML =
      '<div class="cert-topbar screen-enter">' +
      '<button type="button" class="btn btn-soft" data-action="home">← 앨범 보드</button>' +
      '<div class="cert-topbar-title">' +
      escapeHtml(DATA.schoolName + " · " + DATA.appTitle) +
      "</div>" +
      '<div class="cert-topbar-actions">' +
      '<button type="button" class="btn btn-text" data-action="reset">처음부터 다시</button>' +
      '<button type="button" class="btn btn-primary" data-action="download-png">PNG로 내려받기</button>' +
      "</div>" +
      "</div>" +
      '<article class="cert-spread screen-enter" aria-label="' +
      escapeHtml(DATA.schoolName + " " + DATA.appTitle) +
      ' 다짐서">' +
      '<div class="cert-page cert-page-left">' +
      '<div class="cert-head-row">' +
      renderEmblemHtml(true) +
      "<div>" +
      '<div class="cert-eyebrow">' +
      escapeHtml(DATA.schoolName) +
      "</div>" +
      '<h1 class="cert-title">' +
      escapeHtml(DATA.appTitle) +
      "</h1>" +
      "</div>" +
      "</div>" +
      '<div class="cert-badge-tray">' +
      '<div class="cert-badge-row" aria-label="모은 배지 5개">' +
      badgesHtml +
      "</div>" +
      (hasAnyAiBadge()
        ? '<small class="ai-credit badge-row-credit">' +
          escapeHtml(DATA.badgeCreditText || "배지 그림: 생성형 AI로 제작") +
          "</small>"
        : "") +
      "</div>" +
      '<div class="cert-pledge-box">' +
      DATA.pledgeMessage +
      "</div>" +
      '<div class="cert-date-line">' +
      todayText +
      "</div>" +
      '<div class="cert-inputs">' +
      '<div class="cert-field-row">' +
      '<label class="cert-field-label" for="student-name">이름</label>' +
      '<input id="student-name" type="text" class="cert-name-input' +
      (state.missingName ? " is-error" : "") +
      '" maxlength="20" placeholder="여기에 이름을 써요" autocomplete="off" value="' +
      escapeHtml(state.studentName) +
      '"/>' +
      "</div>" +
      '<div class="cert-sig-area">' +
      '<span class="cert-field-label">서명</span>' +
      '<div class="cert-sig-wrap' +
      (state.missingSig ? " is-error" : "") +
      '">' +
      '<canvas id="sig-canvas" class="cert-sig-canvas" aria-label="마우스나 손가락으로 서명하는 칸"></canvas>' +
      '<div id="sig-placeholder" class="cert-sig-placeholder"' +
      (state.hasSignature ? ' style="display:none"' : "") +
      ">여기에 마우스나 손으로 서명해요</div>" +
      '<button type="button" class="cert-sig-clear" data-action="clear-sig">지우기</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div>' +
      '<div id="cert-feedback" class="cert-feedback' +
      (state.feedback.isOk ? " is-ok" : "") +
      '" role="status">' +
      escapeHtml(state.feedback.text) +
      "</div>" +
      '<div class="cert-privacy">이름과 서명은 저장하거나 보내지 않고, 지금 내려받는 PNG 그림에만 담겨요.</div>' +
      "</div>" +
      "</div>" +
      '<div class="cert-page cert-page-right">' +
      '<div class="cert-right-head">' +
      '<h2 class="cert-right-title">내가 지킬 약속 15개</h2>' +
      '<span class="cert-right-sub">' + escapeHtml(DATA.schoolName) + " 5대 핵심 가치</span>" +
      "</div>" +
      '<div class="cert-bento-promises">' +
      rightBoxesHtml +
      "</div>" +
      "</div>" +
      "</article>";

    bindCertificateInputs();
  }

  function bindCertificateInputs() {
    const nameInput = document.getElementById("student-name");
    const sigCanvas = document.getElementById("sig-canvas");
    const placeholder = document.getElementById("sig-placeholder");

    if (nameInput) {
      nameInput.addEventListener("input", function (e) {
        state.studentName = e.target.value;
        if (state.studentName.trim().length > 0 && state.missingName) {
          state.missingName = false;
          nameInput.classList.remove("is-error");
        }
      });
    }

    if (!sigCanvas) return;

    const rect = sigCanvas.getBoundingClientRect();
    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    sigCanvas.width = Math.max(1, Math.round(rect.width * dpr));
    sigCanvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = sigCanvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#232136";
    ctx.lineWidth = 3.2;

    if (state.signatureDataUrl) {
      const img = new Image();
      img.onload = function () {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = state.signatureDataUrl;
    }

    let drawing = false;
    let lastX = 0;
    let lastY = 0;

    function getPos(ev) {
      const r = sigCanvas.getBoundingClientRect();
      return {
        x: ev.clientX - r.left,
        y: ev.clientY - r.top
      };
    }

    sigCanvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      sigCanvas.setPointerCapture(ev.pointerId);
      const pos = getPos(ev);
      drawing = true;
      lastX = pos.x;
      lastY = pos.y;
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
      ctx.stroke();

      state.hasSignature = true;
      if (state.missingSig) {
        state.missingSig = false;
        const wrap = sigCanvas.parentElement;
        if (wrap) wrap.classList.remove("is-error");
      }
      if (placeholder) placeholder.style.display = "none";
    });

    sigCanvas.addEventListener("pointermove", function (ev) {
      if (!drawing) return;
      ev.preventDefault();
      const pos = getPos(ev);
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastX = pos.x;
      lastY = pos.y;
    });

    function finishStroke() {
      if (!drawing) return;
      drawing = false;
      state.signatureDataUrl = sigCanvas.toDataURL("image/png");
    }

    sigCanvas.addEventListener("pointerup", finishStroke);
    sigCanvas.addEventListener("pointercancel", finishStroke);
  }

  function clearSignature() {
    state.hasSignature = false;
    state.signatureDataUrl = "";
    const sigCanvas = document.getElementById("sig-canvas");
    const placeholder = document.getElementById("sig-placeholder");
    if (sigCanvas) {
      const ctx = sigCanvas.getContext("2d");
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
      ctx.restore();
    }
    if (placeholder) placeholder.style.display = "flex";
  }

  // Canvas 도우미: 둥근 사각형
  function drawRoundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  // Canvas 도우미: 한국어 문장 줄바꿈
  function wrapCanvasText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let current = "";
    for (let i = 0; i < words.length; i++) {
      const testLine = current ? current + " " + words[i] : words[i];
      if (ctx.measureText(testLine).width <= maxWidth) {
        current = testLine;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(words[i]).width <= maxWidth) {
          current = words[i];
        } else {
          let chunk = "";
          for (let j = 0; j < words[i].length; j++) {
            const ch = words[i][j];
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function loadCanvasImage(src) {
    if (!src) return Promise.resolve(null);
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  function drawImageContain(ctx, img, x, y, boxW, boxH) {
    const scale = Math.min(boxW / img.width, boxH / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = x + (boxW - dw) / 2;
    const dy = y + (boxH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // Canvas 도우미: 배지 그리기 (실제 스티커 PNG 우선, 실패 시 원형 자리)
  function drawLpBadgeOnCanvas(ctx, cx, cy, r, track, badgeImg) {
    ctx.save();
    if (badgeImg) {
      const size = r * 2.15;
      drawImageContain(ctx, badgeImg, cx - size / 2, cy - size / 2, size, size);
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = track.color.bg;
    ctx.fill();
    ctx.strokeStyle = track.color.accent;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = track.color.ink;
    ctx.font = '20px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(track.title, cx, cy + 1);
    ctx.restore();
  }

  async function downloadCertificatePng() {
    const feedbackEl = document.getElementById("cert-feedback");
    const nameInput = document.getElementById("student-name");
    const sigWrap = document.querySelector(".cert-sig-wrap");
    const trimmedName = (state.studentName || "").trim();

    state.missingName = trimmedName.length === 0;
    state.missingSig = !state.hasSignature;

    if (nameInput) nameInput.classList.toggle("is-error", state.missingName);
    if (sigWrap) sigWrap.classList.toggle("is-error", state.missingSig);

    if (state.missingName || state.missingSig) {
      let msg = "";
      if (state.missingName && state.missingSig) {
        msg = "이름을 쓰고 서명 칸에 서명한 뒤 내려받아 주세요.";
      } else if (state.missingName) {
        msg = "이름을 입력한 뒤 내려받아 주세요.";
      } else {
        msg = "서명 칸에 마우스나 손으로 서명한 뒤 내려받아 주세요.";
      }
      state.feedback = { text: msg, isOk: false };
      if (feedbackEl) {
        feedbackEl.classList.remove("is-ok");
        feedbackEl.textContent = msg;
      }
      return;
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (e) {
        // 폰트 대기 실패 시 기본 시스템 글꼴로 진행
      }
    }

    const W = 1920;
    const H = 1080;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    // 1. 크림 배경
    ctx.fillStyle = "#FAF5EB";
    ctx.fillRect(0, 0, W, H);

    // 2. 앨범 펼침 외곽 커버
    const sx = 44;
    const sy = 44;
    const sw = W - 88;
    const sh = H - 88;
    drawRoundRect(ctx, sx, sy + 10, sw, sh, 36);
    ctx.fillStyle = "rgba(35, 33, 54, 0.1)";
    ctx.fill();

    drawRoundRect(ctx, sx, sy, sw, sh, 36);
    ctx.fillStyle = "#EDE3D0";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.2)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // 좌·우 페이지 좌표
    const pad = 22;
    const leftX = sx + pad;
    const leftY = sy + pad;
    const leftW = Math.round((sw - pad * 2) * 0.435);
    const pageH = sh - pad * 2;
    const rightX = leftX + leftW;
    const rightW = sw - pad * 2 - leftW;

    // 왼쪽 페이지
    drawRoundRect(ctx, leftX, leftY, leftW, pageH, 26);
    ctx.fillStyle = "#FFFDF8";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.14)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 오른쪽 페이지
    drawRoundRect(ctx, rightX, leftY, rightW, pageH, 26);
    ctx.fillStyle = "#FFFDF8";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.14)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 가운데 책등 음영
    const spineGrad = ctx.createLinearGradient(rightX - 16, 0, rightX + 16, 0);
    spineGrad.addColorStop(0, "rgba(35, 33, 54, 0)");
    spineGrad.addColorStop(0.5, "rgba(35, 33, 54, 0.14)");
    spineGrad.addColorStop(1, "rgba(35, 33, 54, 0)");
    ctx.fillStyle = spineGrad;
    ctx.fillRect(rightX - 16, leftY, 32, pageH);

    // 3. 왼쪽 페이지 내용
    const lPad = 56;
    const lInnerW = leftW - lPad * 2;
    ctx.textBaseline = "top";

    // 실제 교표 및 배지 이미지 미리 로드
    const emblemImg = await loadCanvasImage(DATA.emblem && DATA.emblem.image);
    const badgeImgs = await Promise.all(
      TRACKS.map(function (t) {
        return loadCanvasImage(t.badgeImage);
      })
    );

    // 교표 표시 (실제 방패 교표 우선, 실패 시 회색 자리)
    const emX = leftX + lPad;
    const emY = leftY + 52;
    const emSize = 96;
    if (emblemImg) {
      drawImageContain(ctx, emblemImg, emX, emY, emSize, emSize);
    } else {
      const emR = emSize / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(emX + emR, emY + emR, emR, 0, Math.PI * 2);
      ctx.fillStyle = "#E2E2E5";
      ctx.fill();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = "#A3A3AC";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#5C5C66";
      ctx.font = '800 22px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((DATA.emblem && DATA.emblem.label) || "교표", emX + emR, emY + emR + 1);
      ctx.restore();
    }

    ctx.fillStyle = "#58546F";
    ctx.font = '800 24px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(DATA.schoolName, emX + emSize + 24, leftY + 58);

    ctx.fillStyle = "#232136";
    ctx.font = '56px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(DATA.appTitle, emX + emSize + 24, leftY + 94);

    // 배지 5개 상자
    const badgeBoxY = leftY + 186;
    const badgeBoxH = 178;
    drawRoundRect(ctx, leftX + lPad, badgeBoxY, lInnerW, badgeBoxH, 22);
    ctx.fillStyle = "#FAF4E8";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const slotW = lInnerW / 5;
    TRACKS.forEach(function (t, i) {
      const cx = leftX + lPad + slotW * i + slotW / 2;
      drawLpBadgeOnCanvas(ctx, cx, badgeBoxY + 58, 42, t, badgeImgs[i]);
      ctx.fillStyle = "#232136";
      ctx.font = '800 20px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(t.title, cx, badgeBoxY + 114);
    });
    if (hasAnyAiBadge()) {
      ctx.fillStyle = "#767385";
      ctx.font = '600 16px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(
        DATA.badgeCreditText || "배지 그림: 생성형 AI로 제작",
        leftX + lPad + lInnerW / 2,
        badgeBoxY + 148
      );
    }
    ctx.textAlign = "left";

    // 다짐 문구 박스
    const pledgeY = badgeBoxY + badgeBoxH + 26;
    const pledgeH = 158;
    drawRoundRect(ctx, leftX + lPad, pledgeY, lInnerW, pledgeH, 22);
    ctx.fillStyle = "#FFF7EA";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#232136";
    ctx.font = '700 25px "Pretendard", "Malgun Gothic", sans-serif';
    const pledgeLines = wrapCanvasText(ctx, DATA.pledgeMessage, lInnerW - 56);
    const pledgeLineH = 38;
    const pledgeTextH = pledgeLines.length * pledgeLineH;
    const pledgeStartY = pledgeY + Math.round((pledgeH - pledgeTextH) / 2);
    pledgeLines.forEach(function (line, idx) {
      ctx.fillText(line, leftX + lPad + 28, pledgeStartY + idx * pledgeLineH);
    });

    // 날짜
    const dateY = pledgeY + pledgeH + 30;
    ctx.fillStyle = "#58546F";
    ctx.font = '700 26px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(formatKoreanDate(new Date()), leftX + lPad + lInnerW, dateY);
    ctx.textAlign = "left";

    // 이름 칸
    const nameY = dateY + 62;
    ctx.fillStyle = "#232136";
    ctx.font = '34px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText("이름", leftX + lPad, nameY + 10);

    drawRoundRect(ctx, leftX + lPad + 94, nameY - 4, lInnerW - 94, 66, 16);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.22)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#232136";
    ctx.font = '700 32px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(trimmedName, leftX + lPad + 120, nameY + 12);

    // 서명 칸
    const sigY = nameY + 90;
    ctx.fillStyle = "#232136";
    ctx.font = '34px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText("서명", leftX + lPad, sigY + 16);

    const sigBoxX = leftX + lPad + 94;
    const sigBoxW = lInnerW - 94;
    const sigBoxH = 148;
    drawRoundRect(ctx, sigBoxX, sigY, sigBoxW, sigBoxH, 16);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.22)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (state.signatureDataUrl) {
      await new Promise(function (resolve) {
        const img = new Image();
        img.onload = function () {
          ctx.drawImage(img, sigBoxX + 10, sigY + 6, sigBoxW - 20, sigBoxH - 12);
          resolve();
        };
        img.onerror = resolve;
        img.src = state.signatureDataUrl;
      });
    }

    // 하단 출처 안내
    ctx.fillStyle = "#6C6782";
    ctx.font = '600 18px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(DATA.sourceNote, leftX + leftW / 2, leftY + pageH - 46);
    ctx.textAlign = "left";

    // 4. 오른쪽 페이지: 5색 벤토 칸 · 약속 15개 전체
    const rPadX = 48;
    const rPadTop = 44;
    const rInnerW = rightW - rPadX * 2;

    ctx.fillStyle = "#232136";
    ctx.font = '44px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText("내가 지킬 약속 15개", rightX + rPadX, leftY + rPadTop);

    ctx.fillStyle = "#58546F";
    ctx.font = '700 20px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(DATA.schoolName + " 5대 핵심 가치", rightX + rPadX + rInnerW, leftY + rPadTop + 16);
    ctx.textAlign = "left";

    const listTop = leftY + 114;
    const listAvailH = pageH - 150;
    const boxGap = 16;
    const boxH = Math.floor((listAvailH - boxGap * 4) / 5);

    TRACKS.forEach(function (t, tIdx) {
      const by = listTop + tIdx * (boxH + boxGap);
      drawRoundRect(ctx, rightX + rPadX, by, rInnerW, boxH, 20);
      ctx.fillStyle = t.color.bg;
      ctx.fill();
      ctx.strokeStyle = t.color.border;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 왼쪽 트랙 이름
      const labelW = 148;
      ctx.fillStyle = t.color.accentDark;
      ctx.font = '800 18px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText("Track " + t.num, rightX + rPadX + 24, by + Math.round(boxH * 0.28));

      ctx.fillStyle = t.color.ink;
      ctx.font = '34px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
      ctx.fillText(t.title, rightX + rPadX + 24, by + Math.round(boxH * 0.45));

      // 구분선
      ctx.strokeStyle = "rgba(35, 33, 54, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rightX + rPadX + labelW, by + 18);
      ctx.lineTo(rightX + rPadX + labelW, by + boxH - 18);
      ctx.stroke();

      // 약속 3개
      const px = rightX + rPadX + labelW + 22;
      const pMaxW = rInnerW - labelW - 42;
      ctx.font = '700 18.5px "Pretendard", "Malgun Gothic", sans-serif';

      // 약속 3개 (다짐서에는 출처 없이 약속 문장만 표시)
      const blocks = t.promises.map(function (p) {
        return wrapCanvasText(ctx, "✓ " + p.text, pMaxW);
      });
      const totalLines = blocks.reduce(function (sum, b) {
        return sum + b.length;
      }, 0);
      const lineH = totalLines >= 5 ? 21 : 24;
      const itemGap = totalLines >= 5 ? 5 : 7;
      const contentH = totalLines * lineH + itemGap * (blocks.length - 1);
      let cursorY = by + Math.max(10, Math.round((boxH - contentH) / 2));

      ctx.fillStyle = "#232136";
      blocks.forEach(function (lines) {
        lines.forEach(function (line, li) {
          ctx.fillText(line, px, cursorY);
          cursorY += lineH;
        });
        cursorY += itemGap;
      });
    });

    // PNG 다운로드 실행
    let dataUrl = "";
    try {
      dataUrl = c.toDataURL("image/png");
    } catch (err) {
      const failMsg = "브라우저 보안 설정으로 PNG 변환이 막혔어요. 로컬 서버로 열어 다시 시도해 주세요.";
      state.feedback = { text: failMsg, isOk: false };
      if (feedbackEl) {
        feedbackEl.classList.remove("is-ok");
        feedbackEl.textContent = failMsg;
      }
      return;
    }

    const link = document.createElement("a");
    link.download = "AI_에듀테크_활용_다짐서.png";
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    const okMsg = "다짐서 PNG를 내려받았어요!";
    state.feedback = { text: okMsg, isOk: true };
    if (feedbackEl) {
      feedbackEl.classList.add("is-ok");
      feedbackEl.textContent = okMsg;
    }
  }

  function resetAll() {
    TRACKS.forEach(function (t) {
      state.badges[t.id] = false;
      t.promises.forEach(function (p) {
        state.checked[t.id][p.id] = false;
      });
      state.mission[t.id] = createEmptyMissionState(t);
    });
    state.studentName = "";
    state.signatureDataUrl = "";
    state.hasSignature = false;
    state.feedback = { text: "", isOk: false };
    state.missingName = false;
    state.missingSig = false;
    state.trackIndex = 0;
    state.view = "home";
    render();
  }

  // =============================================
  // 8. 인쇄용 스티커 2종 (디벗 부착용 이름표 + 실천 점검용 스티커)
  // =============================================
  const stickerState = {
    nameTagCanvas: null,
    checkSheetCanvas: null,
    printPage1Canvas: null,
    ready: false
  };

  function createHexCutPath(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  // 투명 PNG 알파 실루엣을 사방으로 확장해 매끈한 흰 칼선 스프라이트 생성
  function createWhiteOutlineBadgeSprite(img, drawSize, outlinePx, cutLineColor) {
    const pad = Math.ceil(outlinePx + 10);
    const size = drawSize + pad * 2;
    const sprite = document.createElement("canvas");
    sprite.width = size;
    sprite.height = size;
    const sctx = sprite.getContext("2d");

    if (!img) {
      return { canvas: sprite, pad: pad, size: size };
    }

    // 1. 원본 비율 맞춰 흰 실루엣 오프스크린 제작
    const mask = document.createElement("canvas");
    mask.width = drawSize;
    mask.height = drawSize;
    const mctx = mask.getContext("2d");
    drawImageContain(mctx, img, 0, 0, drawSize, drawSize);
    mctx.globalCompositeOperation = "source-in";
    mctx.fillStyle = "#FFFFFF";
    mctx.fillRect(0, 0, drawSize, drawSize);

    // 2. 선택적 얇은 회색 칼선 가이드 마스크 제작 (인쇄·화면에서 흰 칼선 경계가 선명하도록)
    if (cutLineColor) {
      const cutMask = document.createElement("canvas");
      cutMask.width = drawSize;
      cutMask.height = drawSize;
      const cctx = cutMask.getContext("2d");
      drawImageContain(cctx, img, 0, 0, drawSize, drawSize);
      cctx.globalCompositeOperation = "source-in";
      cctx.fillStyle = cutLineColor;
      cctx.fillRect(0, 0, drawSize, drawSize);

      const outerR = outlinePx + 2.2;
      const outerSteps = 28;
      for (let i = 0; i < outerSteps; i++) {
        const ang = (Math.PI * 2 * i) / outerSteps;
        sctx.drawImage(
          cutMask,
          pad + Math.cos(ang) * outerR,
          pad + Math.sin(ang) * outerR
        );
      }
    }

    // 3. 흰 칼선(다이컷 테두리) 360도 확장
    const steps = 28;
    for (let i = 0; i < steps; i++) {
      const ang = (Math.PI * 2 * i) / steps;
      sctx.drawImage(
        mask,
        pad + Math.cos(ang) * outlinePx,
        pad + Math.sin(ang) * outlinePx
      );
    }
    sctx.drawImage(mask, pad, pad);

    // 4. 가운데 실제 배지 PNG 합성
    drawImageContain(sctx, img, pad, pad, drawSize, drawSize);
    return { canvas: sprite, pad: pad, size: size };
  }

  function renderNameTagStickerCanvas(emblemImg, badgeImgs) {
    const W = 1800;
    const H = 560;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    // 배경 카드
    ctx.clearRect(0, 0, W, H);
    drawRoundRect(ctx, 8, 8, W - 16, H - 16, 38);
    ctx.fillStyle = "#FFFDF8";
    ctx.fill();
    ctx.save();
    ctx.clip();

    // 상단 5색 파스텔 리본 띠
    const stripeW = (W - 16) / TRACKS.length;
    TRACKS.forEach(function (t, i) {
      ctx.fillStyle = t.color.accent;
      ctx.fillRect(8 + stripeW * i, 8, stripeW + 1, 20);
    });
    ctx.restore();

    // 외곽 테두리
    drawRoundRect(ctx, 8, 8, W - 16, H - 16, 38);
    ctx.strokeStyle = "rgba(35, 33, 54, 0.24)";
    ctx.lineWidth = 4;
    ctx.stroke();

    // ── 위 줄: 교표 + 학교명 + 약속 이름 + 손으로 쓸 빈칸 ──
    const topCenterY = 128;
    const emSize = 112;
    const emX = 56;
    const emY = topCenterY - emSize / 2;

    if (emblemImg) {
      drawImageContain(ctx, emblemImg, emX, emY, emSize, emSize);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.arc(emX + emSize / 2, topCenterY, emSize / 2, 0, Math.PI * 2);
      ctx.fillStyle = "#E2E2E5";
      ctx.fill();
      ctx.strokeStyle = "#A3A3AC";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#5C5C66";
      ctx.font = '800 26px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((DATA.emblem && DATA.emblem.label) || "교표", emX + emSize / 2, topCenterY);
      ctx.restore();
    }

    const titleX = emX + emSize + 28;
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#58546F";
    ctx.font = '800 29px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(DATA.schoolName, titleX, topCenterY - 46);

    ctx.fillStyle = "#232136";
    ctx.font = '56px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
    ctx.fillText(DATA.appTitle, titleX, topCenterY - 8);

    // 오른쪽 손글씨 빈칸 박스 (__학년 __반 __번 이름______)
    const blankBoxX = 876;
    const blankBoxW = W - blankBoxX - 52;
    const blankBoxH = 92;
    const blankBoxY = topCenterY - blankBoxH / 2 + 4;
    drawRoundRect(ctx, blankBoxX, blankBoxY, blankBoxW, blankBoxH, 20);
    ctx.fillStyle = "#FAF5EB";
    ctx.fill();
    ctx.strokeStyle = "rgba(35, 33, 54, 0.2)";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#232136";
    ctx.font = '700 38px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "__학년  __반  __번   이름 ________",
      blankBoxX + blankBoxW / 2,
      blankBoxY + blankBoxH / 2 + 2
    );

    // 위·아래 줄 구분 점선
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([12, 9]);
    ctx.moveTo(48, 214);
    ctx.lineTo(W - 48, 214);
    ctx.strokeStyle = "rgba(35, 33, 54, 0.16)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // ── 아래 줄: 배지 5개 나란히 + 가치 이름 ──
    const rowPadX = 56;
    const rowInnerW = W - rowPadX * 2;
    const colW = rowInnerW / TRACKS.length;
    const badgeDrawSize = 184;
    const badgeCenterY = 334;

    TRACKS.forEach(function (t, i) {
      const cx = rowPadX + colW * i + colW / 2;
      const bImg = badgeImgs[i];

      // 은은한 파스텔 원형 받침(흰 칼선이 선명하게 보이도록)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, badgeCenterY, 100, 0, Math.PI * 2);
      ctx.fillStyle = t.color.bgSoft;
      ctx.fill();
      ctx.restore();

      if (bImg) {
        const sprite = createWhiteOutlineBadgeSprite(bImg, badgeDrawSize, 10, "#C9C1B3");
        ctx.save();
        ctx.shadowColor = "rgba(35, 33, 54, 0.14)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;
        ctx.drawImage(
          sprite.canvas,
          cx - sprite.size / 2,
          badgeCenterY - sprite.size / 2
        );
        ctx.restore();
      } else {
        drawLpBadgeOnCanvas(ctx, cx, badgeCenterY, 80, t, null);
      }

      // 가치 이름
      ctx.fillStyle = t.color.ink;
      ctx.font = '38px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(t.title, cx, 452);
    });

    // 생성형 AI 표기 (작은 회색 글씨)
    if (hasAnyAiBadge()) {
      ctx.fillStyle = "#767385";
      ctx.font = '600 20px "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        DATA.badgeCreditText || "배지 그림: 생성형 AI로 제작",
        W / 2,
        H - 22
      );
    }

    return c;
  }

  // 인쇄용 A4 페이지 1: 디벗 부착용 이름표 4장 배치 + 자르는 점선
  function renderNameTagPrintPageCanvas(nameTagCanvas) {
    const W = 1488;
    const H = 2105;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, W, H);

    const cardW = 1360;
    const cardH = Math.round((cardW * nameTagCanvas.height) / nameTagCanvas.width);
    const gap = 58;
    const count = 4;
    const totalH = cardH * count + gap * (count - 1);
    const startX = Math.round((W - cardW) / 2);
    const startY = Math.round((H - totalH) / 2);

    for (let i = 0; i < count; i++) {
      const y = startY + i * (cardH + gap);
      // 바깥쪽 절취선
      ctx.save();
      drawRoundRect(ctx, startX - 10, y - 10, cardW + 20, cardH + 20, 36);
      ctx.strokeStyle = "#BDB6A8";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.restore();

      ctx.drawImage(nameTagCanvas, startX, y, cardW, cardH);
    }

    return c;
  }

  // 스티커 2: A4 세로 한 장 실천 점검용 스티커 (5열 × 6행 = 30개, 흰 칼선 표시)
  function renderCheckSheetCanvas(badgeImgs) {
    const W = 1488;
    const H = 2105;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");

    // 은은한 크림 시트 배경 (흰 칼선이 한눈에 잘 보이게)
    ctx.fillStyle = "#EFE7D8";
    ctx.fillRect(0, 0, W, H);

    // 상단 미세 여백 제목 + 열 이름
    ctx.fillStyle = "#58546F";
    ctx.font = '700 26px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(
      DATA.schoolName + " · " + DATA.appTitle + "  실천 점검용 스티커",
      W / 2,
      46
    );

    const padX = 56;
    const topGridY = 140;
    const bottomPad = 84;
    const cols = TRACKS.length; // 5
    const rows = 6; // 30개
    const cellW = (W - padX * 2) / cols;
    const cellH = (H - topGridY - bottomPad) / rows;
    const badgeDrawSize = 214;

    // 각 열 가치 라벨 + 스티커 스프라이트 미리 생성 (빠르고 선명)
    const sprites = TRACKS.map(function (t, i) {
      const cx = padX + cellW * i + cellW / 2;
      ctx.fillStyle = t.color.accentDark;
      ctx.font = '32px "Jua", "Pretendard", "Malgun Gothic", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(t.title, cx, 94);

      return createWhiteOutlineBadgeSprite(badgeImgs[i], badgeDrawSize, 13, "#C6BEB0");
    });

    // 5×6 스티커 배치
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = padX + cellW * col + cellW / 2;
        const cy = topGridY + cellH * r + cellH / 2;
        const t = TRACKS[col];
        const bImg = badgeImgs[col];

        if (bImg) {
          const sp = sprites[col];
          ctx.save();
          ctx.shadowColor = "rgba(35, 33, 54, 0.16)";
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 4;
          ctx.drawImage(sp.canvas, cx - sp.size / 2, cy - sp.size / 2);
          ctx.restore();
        } else {
          // 이미지 없을 때 흰 칼선 육각형 자리
          ctx.save();
          createHexCutPath(ctx, cx, cy, 118);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "#C6BEB0";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
          drawLpBadgeOnCanvas(ctx, cx, cy, 94, t, null);
        }
      }
    }

    // 시트 맨 아래 작은 회색 글씨로 AI 제작 표기
    ctx.fillStyle = "#6E6B7B";
    ctx.font = '600 24px "Pretendard", "Malgun Gothic", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(
      DATA.badgeCreditText || "배지 그림: 생성형 AI로 제작",
      W / 2,
      H - 30
    );

    return c;
  }

  function clearPrintSheetRoot() {
    const root = document.getElementById("print-sheet-root");
    if (root) root.innerHTML = "";
  }

  function populatePrintSheetRoot(page1Canvas, page2Canvas) {
    const root = document.getElementById("print-sheet-root");
    if (!root) return;
    root.innerHTML = "";

    const p1 = document.createElement("div");
    p1.className = "print-page";
    const c1 = document.createElement("canvas");
    c1.width = page1Canvas.width;
    c1.height = page1Canvas.height;
    c1.getContext("2d").drawImage(page1Canvas, 0, 0);
    p1.appendChild(c1);

    const p2 = document.createElement("div");
    p2.className = "print-page";
    const c2 = document.createElement("canvas");
    c2.width = page2Canvas.width;
    c2.height = page2Canvas.height;
    c2.getContext("2d").drawImage(page2Canvas, 0, 0);
    p2.appendChild(c2);

    root.appendChild(p1);
    root.appendChild(p2);
  }

  function setStickerFeedback(text, isOk) {
    const el = document.getElementById("sticker-feedback");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-ok", Boolean(isOk));
  }

  async function renderStickers() {
    stickerState.ready = false;
    appEl.innerHTML =
      '<div class="cert-topbar screen-enter">' +
      '<button type="button" class="btn btn-soft" data-action="home">← 앨범 보드</button>' +
      '<div class="cert-topbar-title">스티커 인쇄 (2종)</div>' +
      '<div class="cert-topbar-actions">' +
      '<button type="button" class="btn btn-soft" id="btn-print-stickers" data-action="print-stickers" disabled>인쇄</button>' +
      '<button type="button" class="btn btn-primary" id="btn-download-stickers" data-action="download-stickers-png" disabled>PNG로 저장</button>' +
      "</div>" +
      "</div>" +
      '<div class="stickers-grid screen-enter">' +
      '<section class="sticker-card sticker-card-wide" aria-label="1. 디벗 부착용 이름표">' +
      '<div class="sticker-card-head">' +
      '<h2 class="sticker-card-title">1. 디벗 부착용 이름표</h2>' +
      '<span class="sticker-card-note">A4 인쇄 시 4장이 나란히 배치돼요</span>' +
      "</div>" +
      '<div class="sticker-preview-box" id="nametag-preview-box">' +
      '<div class="sticker-loading">스티커를 준비하는 중이에요...</div>' +
      "</div>" +
      '<div class="sticker-card-foot">교표 · 학교명 · 약속 이름 · 학년/반/번호/이름 빈칸 · 배지 5개 (PNG는 가로 이름표 1장)</div>' +
      "</section>" +
      '<section class="sticker-card sticker-card-a4" aria-label="2. 실천 점검용 스티커">' +
      '<div class="sticker-card-head">' +
      '<h2 class="sticker-card-title">2. 실천 점검용 스티커</h2>' +
      '<span class="sticker-card-note">A4 1장 · 30개</span>' +
      "</div>" +
      '<div class="sticker-preview-box sticker-preview-a4" id="checksheet-preview-box">' +
      '<div class="sticker-loading">시트를 준비하는 중이에요...</div>' +
      "</div>" +
      '<div class="sticker-card-foot">흰 칼선이 보이도록 5종×6줄 반복 배치 · 맨 아래 AI 제작 표기</div>' +
      "</section>" +
      "</div>" +
      '<div id="sticker-feedback" class="sticker-feedback" role="status"></div>';

    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (e) {
        // 폰트 대기 실패 시 기본 시스템 글꼴로 진행
      }
    }

    const emblemImg = await loadCanvasImage(DATA.emblem && DATA.emblem.image);
    const badgeImgs = await Promise.all(
      TRACKS.map(function (t) {
        return loadCanvasImage(t.badgeImage);
      })
    );

    // 렌더링 도중 사용자가 다른 화면으로 이동했으면 중단
    if (state.view !== "stickers") return;

    const nameTagCanvas = renderNameTagStickerCanvas(emblemImg, badgeImgs);
    const checkSheetCanvas = renderCheckSheetCanvas(badgeImgs);
    const printPage1Canvas = renderNameTagPrintPageCanvas(nameTagCanvas);

    stickerState.nameTagCanvas = nameTagCanvas;
    stickerState.checkSheetCanvas = checkSheetCanvas;
    stickerState.printPage1Canvas = printPage1Canvas;
    stickerState.ready = true;

    const nameTagBox = document.getElementById("nametag-preview-box");
    if (nameTagBox) {
      nameTagCanvas.className = "sticker-canvas sticker-canvas-wide";
      nameTagCanvas.setAttribute("aria-label", "디벗 부착용 이름표 미리보기");
      nameTagBox.innerHTML = "";
      nameTagBox.appendChild(nameTagCanvas);
    }

    const checkSheetBox = document.getElementById("checksheet-preview-box");
    if (checkSheetBox) {
      checkSheetCanvas.className = "sticker-canvas sticker-canvas-a4";
      checkSheetCanvas.setAttribute("aria-label", "실천 점검용 스티커 A4 미리보기");
      checkSheetBox.innerHTML = "";
      checkSheetBox.appendChild(checkSheetCanvas);
    }

    populatePrintSheetRoot(printPage1Canvas, checkSheetCanvas);

    const printBtn = document.getElementById("btn-print-stickers");
    const dlBtn = document.getElementById("btn-download-stickers");
    if (printBtn) printBtn.disabled = false;
    if (dlBtn) dlBtn.disabled = false;
  }

  function downloadStickersPng() {
    if (!stickerState.ready || !stickerState.nameTagCanvas || !stickerState.checkSheetCanvas) {
      setStickerFeedback("스티커를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.", false);
      return;
    }

    const files = [
      {
        canvas: stickerState.nameTagCanvas,
        name: "디벗_부착용_이름표.png"
      },
      {
        canvas: stickerState.checkSheetCanvas,
        name: "실천_점검용_스티커.png"
      }
    ];

    try {
      const urls = files.map(function (f) {
        return { name: f.name, url: f.canvas.toDataURL("image/png") };
      });

      urls.forEach(function (item, idx) {
        window.setTimeout(function () {
          const link = document.createElement("a");
          link.download = item.name;
          link.href = item.url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }, idx * 280);
      });

      setStickerFeedback("스티커 2종 PNG를 내려받았어요! (디벗 이름표 · 실천 점검용 시트)", true);
    } catch (err) {
      setStickerFeedback(
        "브라우저 보안 설정으로 PNG 변환이 막혔어요. '인쇄' 버튼을 사용하거나 웹 서버로 열어 주세요.",
        false
      );
    }
  }

  function render() {
    appEl.setAttribute("data-view", state.view);
    if (state.view !== "comic") {
      stopComicPlayback();
    }
    if (state.view !== "stickers") {
      clearPrintSheetRoot();
    }
    const track = TRACKS[state.trackIndex];
    switch (state.view) {
      case "comic":
        renderComic(track);
        break;
      case "explain":
        renderExplain(track);
        break;
      case "mission":
        renderMission(track);
        break;
      case "promise":
        renderPromise(track);
        break;
      case "badge":
        renderBadge(track);
        break;
      case "certificate":
        renderCertificate();
        break;
      case "stickers":
        renderStickers();
        break;
      default:
        renderHome();
        break;
    }
  }

  // 이벤트 위임 (모든 버튼 클릭 처리)
  appEl.addEventListener("click", function (ev) {
    const target = ev.target.closest("button");
    if (!target || target.disabled) return;

    if (target.hasAttribute("data-goto-track")) {
      const idx = parseInt(target.getAttribute("data-goto-track"), 10);
      if (!isNaN(idx) && TRACKS[idx]) {
        state.trackIndex = idx;
        state.view = getEntryStep(TRACKS[idx]);
        render();
      }
      return;
    }

    if (target.hasAttribute("data-step")) {
      const nextView = target.getAttribute("data-step");
      const currentTrack = TRACKS[state.trackIndex];
      if ((nextView === "promise" || nextView === "badge") && !isMissionSolved(currentTrack)) {
        state.view = "mission";
        render();
        return;
      }
      state.view = nextView;
      render();
      return;
    }

    if (target.hasAttribute("data-toggle-promise")) {
      const pid = target.getAttribute("data-toggle-promise");
      const track = TRACKS[state.trackIndex];
      state.checked[track.id][pid] = !state.checked[track.id][pid];
      renderPromise(track);
      return;
    }

    // 상황 미션 상호작용 처리
    const trackForMission = TRACKS[state.trackIndex];
    if (trackForMission && trackForMission.mission) {
      const m = trackForMission.mission;
      const ms = getMissionState(trackForMission);

      if (target.getAttribute("data-m-action") === "reset") {
        state.mission[trackForMission.id] = createEmptyMissionState(trackForMission);
        renderMission(trackForMission);
        return;
      }

      if (target.hasAttribute("data-m-order") && m.mode === "order") {
        if (ms.solved) return;
        const oid = target.getAttribute("data-m-order");
        const existing = ms.picks.indexOf(oid);
        if (existing !== -1) {
          ms.picks.splice(existing, 1);
          ms.feedback = "";
          ms.isOk = false;
        } else if (ms.picks.length < m.items.length) {
          ms.picks.push(oid);
          if (ms.picks.length === m.items.length) {
            // 5번째 카드를 누르면 바로 확인해 초등학생이 별도 확인 버튼 없이도 쉽게 끝낼 수 있게 합니다.
            const ok = ms.picks.every(function (id, idx) {
              const it = m.items.find(function (x) { return x.id === id; });
              return it && it.order === idx + 1;
            });
            if (ok) {
              ms.solved = true;
              ms.isOk = true;
              ms.feedback = "";
            } else {
              ms.solved = false;
              ms.isOk = false;
              ms.feedback = m.hint;
            }
          } else {
            ms.feedback = "";
            ms.isOk = false;
          }
        }
        renderMission(trackForMission);
        return;
      }

      if (target.hasAttribute("data-m-dismiss") && m.mode === "dismiss") {
        const did = target.getAttribute("data-m-dismiss");
        const dit = m.items.find(function (x) { return x.id === did; });
        if (dit) {
          if (dit.shouldClose) {
            ms.closed[did] = true;
            ms.wrongId = "";
            ms.feedback = "";
            const allClosed = m.items.every(function (x) {
              return !x.shouldClose || Boolean(ms.closed[x.id]);
            });
            if (allClosed) {
              ms.solved = true;
              ms.isOk = true;
            }
          } else {
            ms.wrongId = did;
            ms.feedback = m.hint;
          }
          renderMission(trackForMission);
        }
        return;
      }

      if (target.hasAttribute("data-m-toggle") && m.mode === "toggle") {
        const tid = target.getAttribute("data-m-toggle");
        ms.vals[tid] = !ms.vals[tid];
        delete ms.wrongIds[tid];
        ms.solved = false;
        ms.feedback = "";
        renderMission(trackForMission);
        return;
      }

      if (target.getAttribute("data-m-action") === "check-toggle" && m.mode === "toggle") {
        ms.wrongIds = {};
        let allRight = true;
        m.items.forEach(function (it) {
          if (Boolean(ms.vals[it.id]) !== Boolean(it.shouldOn)) {
            ms.wrongIds[it.id] = true;
            allRight = false;
          }
        });
        if (allRight) {
          ms.solved = true;
          ms.isOk = true;
          ms.feedback = "";
        } else {
          ms.solved = false;
          ms.isOk = false;
          ms.feedback = m.hint;
        }
        renderMission(trackForMission);
        return;
      }

      if (target.hasAttribute("data-m-redact") && m.mode === "redact") {
        const rid = target.getAttribute("data-m-redact");
        const rit = m.items.find(function (x) { return x.id === rid; });
        if (rit) {
          if (rit.isPrivate) {
            ms.hidden[rid] = !ms.hidden[rid];
            ms.wrongId = "";
            ms.feedback = "";
            const allHidden = m.items.every(function (x) {
              return !x.isPrivate || Boolean(ms.hidden[x.id]);
            });
            ms.solved = allHidden;
            ms.isOk = allHidden;
          } else {
            ms.wrongId = rid;
            ms.feedback = m.hint;
          }
          renderMission(trackForMission);
        }
        return;
      }

      if (target.hasAttribute("data-m-chip") && m.mode === "match") {
        const cid = target.getAttribute("data-m-chip");
        ms.selectedItem = ms.selectedItem === cid ? "" : cid;
        ms.wrongId = "";
        ms.feedback = "";
        renderMission(trackForMission);
        return;
      }

      if (target.hasAttribute("data-m-place-slot") && m.mode === "match") {
        const sid = target.getAttribute("data-m-place-slot");
        if (ms.selectedItem) {
          handleMissionPlaceMatch(trackForMission, ms.selectedItem, sid);
        } else if (ms.placed[sid]) {
          delete ms.placed[sid];
          ms.solved = false;
          renderMission(trackForMission);
        }
        return;
      }
    }

    const action = target.getAttribute("data-action");
    if (action === "home") {
      state.view = "home";
      render();
    } else if (action === "continue") {
      state.trackIndex = getFirstIncompleteTrackIndex();
      state.view = getEntryStep(TRACKS[state.trackIndex]);
      render();
    } else if (action === "earn-badge") {
      const track = TRACKS[state.trackIndex];
      if (getTrackCheckedCount(track) === track.promises.length) {
        state.badges[track.id] = true;
        state.view = "badge";
        render();
      }
    } else if (action === "replay-burst") {
      triggerBadgeBurst();
    } else if (action === "certificate") {
      state.feedback = { text: "", isOk: false };
      state.missingName = false;
      state.missingSig = false;
      state.view = "certificate";
      render();
    } else if (action === "clear-sig") {
      clearSignature();
    } else if (action === "download-png") {
      downloadCertificatePng();
    } else if (action === "stickers") {
      state.view = "stickers";
      render();
    } else if (action === "print-stickers") {
      window.print();
    } else if (action === "download-stickers-png") {
      downloadStickersPng();
    } else if (action === "reset") {
      resetAll();
    }
  });

  // 투명성 미션: 실제 마우스 끌어다 놓기(Drag & Drop) 지원
  let draggedMissionItem = "";
  appEl.addEventListener("dragstart", function (ev) {
    const chip = ev.target.closest("[data-m-chip]");
    if (!chip) return;
    draggedMissionItem = chip.getAttribute("data-m-chip") || "";
    if (ev.dataTransfer) {
      ev.dataTransfer.setData("text/plain", draggedMissionItem);
      ev.dataTransfer.effectAllowed = "move";
    }
  });

  appEl.addEventListener("dragover", function (ev) {
    const slot = ev.target.closest("[data-m-slot]");
    if (!slot || !draggedMissionItem) return;
    ev.preventDefault();
    slot.classList.add("is-drag-over");
  });

  appEl.addEventListener("dragleave", function (ev) {
    const slot = ev.target.closest("[data-m-slot]");
    if (slot) slot.classList.remove("is-drag-over");
  });

  appEl.addEventListener("drop", function (ev) {
    const slot = ev.target.closest("[data-m-slot]");
    if (!slot) return;
    ev.preventDefault();
    slot.classList.remove("is-drag-over");
    const track = TRACKS[state.trackIndex];
    const itemId =
      draggedMissionItem ||
      (ev.dataTransfer ? ev.dataTransfer.getData("text/plain") : "");
    draggedMissionItem = "";
    handleMissionPlaceMatch(track, itemId, slot.getAttribute("data-m-slot"));
  });

  appEl.addEventListener("dragend", function () {
    draggedMissionItem = "";
  });

  const soundToggleBtn = document.getElementById("sound-toggle-btn");
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener("click", function () {
      toggleGlobalSound();
    });
  }

  updateSoundButtonUi();
  render();
})();
