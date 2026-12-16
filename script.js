document.addEventListener("DOMContentLoaded", () => {
  // 1. Smooth Scroll Reveal via IntersectionObserver
  const revealElements = document.querySelectorAll(".reveal");

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -30px 0px",
    }
  );

  revealElements.forEach((el) => revealObserver.observe(el));

  // 2. Global Live Profile Visit Counter (Shared across all visitors)
  const visitCountEl = document.getElementById("visitCount");

  async function updateLiveVisits() {
    // Public counter endpoint tied to a unique namespace for Danny's site
    const namespace = "danny-personal-editorial-2026";
    const key = "profile-visits";
    const apiUrl = `https://api.counterapi.dev/v1/${namespace}/${key}/up`;

    try {
      const response = await fetch(apiUrl);
      if (!response.ok) throw new Error("Counter service unavailable");
      const data = await response.json();

      if (data && typeof data.count === "number") {
        visitCountEl.textContent = data.count.toLocaleString();
      }
    } catch (err) {
      // Fallback to localStorage if offline or blocked by an ad-blocker
      let localVisits = parseInt(localStorage.getItem("danny_local_visits") || "1", 10);
      localVisits += 1;
      localStorage.setItem("danny_local_visits", localVisits.toString());
      visitCountEl.textContent = localVisits.toLocaleString();
    }
  }

  updateLiveVisits();
});

document.addEventListener("DOMContentLoaded", () => {
  const track = document.getElementById("igCarouselTrack");
  const originalCards = Array.from(document.querySelectorAll(".ig-post-card"));
  const prevBtn = document.getElementById("prevCardBtn");
  const nextBtn = document.getElementById("nextCardBtn");
  const dots = document.querySelectorAll(".carousel-dot");

  if (!track || originalCards.length === 0) return;

  const totalReal = originalCards.length; // 3 cards: Dulquer, Pooja, Mrunal

  // Clone last card to front and first card to back for infinite loop
  const firstClone = originalCards[0].cloneNode(true);
  const lastClone = originalCards[totalReal - 1].cloneNode(true);

  firstClone.dataset.clone = "true";
  lastClone.dataset.clone = "true";

  track.insertBefore(lastClone, originalCards[0]);
  track.appendChild(firstClone);

  const allCards = Array.from(track.querySelectorAll(".ig-post-card"));
  // [0: Clone Mrunal], [1: Dulquer], [2: Pooja], [3: Mrunal], [4: Clone Dulquer]
  let currentTrackIndex = 1;
  let isTeleporting = false;
  let wrapRafId = null;
  let scrollFallbackTimer = null;

  function centerTrackItem(trackIndex, smooth = true) {
    const targetCard = allCards[trackIndex];
    if (!targetCard) return;

    const targetLeft =
      targetCard.offsetLeft - (track.clientWidth - targetCard.clientWidth) / 2;

    if (!smooth) {
      isTeleporting = true;
      const prevBehavior = track.style.scrollBehavior;
      track.style.scrollBehavior = "auto";
      track.scrollLeft = targetLeft;
      track.style.scrollBehavior = prevBehavior || "smooth";
      requestAnimationFrame(() => {
        isTeleporting = false;
      });
    } else {
      track.scrollTo({
        left: targetLeft,
        behavior: "smooth",
      });
    }
  }

  function updateDots(realIndex) {
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === realIndex);
    });
  }

  function performWrapIfSettled() {
    if (isTeleporting) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    const currentCard = allCards[currentTrackIndex];
    if (!currentCard) return;

    const cardCenter = currentCard.offsetLeft + currentCard.clientWidth / 2;
    const isCentered = Math.abs(trackCenter - cardCenter) < 14;

    if (!isCentered) return;

    if (currentTrackIndex === 0) {
      currentTrackIndex = totalReal;
      centerTrackItem(currentTrackIndex, false);
      updateDots(totalReal - 1);
    } else if (currentTrackIndex === totalReal + 1) {
      currentTrackIndex = 1;
      centerTrackItem(currentTrackIndex, false);
      updateDots(0);
    }
  }

  function scheduleWrapCheck() {
    cancelAnimationFrame(wrapRafId);
    clearTimeout(scrollFallbackTimer);

    wrapRafId = requestAnimationFrame(performWrapIfSettled);
    scrollFallbackTimer = setTimeout(performWrapIfSettled, 80);
  }

  centerTrackItem(1, false);
  updateDots(0);

  window.addEventListener("resize", () => {
    centerTrackItem(currentTrackIndex, false);
  });

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      currentTrackIndex = Math.max(0, currentTrackIndex - 1);
      centerTrackItem(currentTrackIndex, true);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      currentTrackIndex = Math.min(allCards.length - 1, currentTrackIndex + 1);
      centerTrackItem(currentTrackIndex, true);
    });
  }

  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      const realIdx = Number(dot.dataset.index);
      currentTrackIndex = realIdx + 1;
      centerTrackItem(currentTrackIndex, true);
    });
  });

  // Only convert wheel scroll into horizontal card scroll when Shift is held
  // so normal vertical scrolling always moves the full web page up and down.
  track.addEventListener(
    "wheel",
    (e) => {
      if (e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        track.scrollLeft += e.deltaY;
      }
    },
    { passive: false }
  );

  if ("onscrollend" in window) {
    track.addEventListener("scrollend", performWrapIfSettled, { passive: true });
  }

  track.addEventListener(
    "scroll",
    () => {
      if (isTeleporting) return;

      const trackCenter = track.scrollLeft + track.clientWidth / 2;
      let closestIndex = currentTrackIndex;
      let minDistance = Infinity;

      allCards.forEach((card, idx) => {
        const cardCenter = card.offsetLeft + card.clientWidth / 2;
        const dist = Math.abs(trackCenter - cardCenter);
        if (dist < minDistance) {
          minDistance = dist;
          closestIndex = idx;
        }
      });

      currentTrackIndex = closestIndex;
      const realIndex = (((closestIndex - 1) % totalReal) + totalReal) % totalReal;
      updateDots(realIndex);

      scheduleWrapCheck();
    },
    { passive: true }
  );

  allCards.forEach((card) => {
    const likeBtn = card.querySelector(".like-btn");
    const likeCountEl = card.querySelector(".like-count");
    const saveBtn = card.querySelector(".save-btn");
    const followBtn = card.querySelector(".ig-follow-btn");
    const nextShareBtn = card.querySelector(".share-next-btn");

    const baseLikes = likeCountEl
      ? Number(likeCountEl.textContent.replace(/,/g, "")) || 0
      : 0;
    let liked = false;

    if (likeBtn && likeCountEl) {
      likeBtn.addEventListener("click", () => {
        liked = !liked;
        likeBtn.classList.toggle("active-like", liked);
        likeBtn.textContent = liked ? "♥" : "♡";
        const updatedLikes = liked ? baseLikes + 1 : baseLikes;
        likeCountEl.textContent = updatedLikes.toLocaleString();
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const saved = saveBtn.classList.toggle("active-save");
        saveBtn.textContent = saved ? "⚑" : "⚐";
      });
    }

    if (followBtn) {
      followBtn.addEventListener("click", () => {
        const following = followBtn.classList.toggle("following");
        followBtn.textContent = following ? "FOLLOWING" : "FOLLOW";
      });
    }

    if (nextShareBtn) {
      nextShareBtn.addEventListener("click", () => {
        currentTrackIndex = Math.min(allCards.length - 1, currentTrackIndex + 1);
        centerTrackItem(currentTrackIndex, true);
      });
    }
  });
});
document.addEventListener("DOMContentLoaded", () => {
  // 1. Smooth Scroll Reveal via IntersectionObserver
  const revealElements = document.querySelectorAll(".reveal");

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -30px 0px",
    }
  );

  revealElements.forEach((el) => revealObserver.observe(el));

  // 2. Global Shared Profile Visit Counter (Same count across ALL devices)
  const visitCountEl = document.getElementById("visitCount");

  async function updateGlobalVisits() {
    const namespace = "danny-official-site-2026";
    const key = "total-visitors";

    // Prevent counting multiple times during the same open tab session
    const alreadyCounted = sessionStorage.getItem("danny_visit_recorded");

    // Primary: Abacus global counter API (fast, CORS-enabled, no auth required)
    const primaryUrl = alreadyCounted
      ? `https://abacus.jasoncameron.dev/get/${namespace}/${key}`
      : `https://abacus.jasoncameron.dev/hit/${namespace}/${key}`;

    // Secondary backup global counter API
    const backupUrl = alreadyCounted
      ? `https://api.counterapi.dev/v1/${namespace}/${key}`
      : `https://api.counterapi.dev/v1/${namespace}/${key}/up`;

    try {
      const response = await fetch(primaryUrl, { cache: "no-store" });
      if (!response.ok) throw new Error("Primary counter failed");
      const data = await response.json();

      if (data && typeof data.value === "number") {
        visitCountEl.textContent = data.value.toLocaleString();
        sessionStorage.setItem("danny_visit_recorded", "true");
        return;
      }
      throw new Error("Invalid primary response");
    } catch (primaryErr) {
      try {
        const backupResponse = await fetch(backupUrl, { cache: "no-store" });
        if (!backupResponse.ok) throw new Error("Backup counter failed");
        const backupData = await backupResponse.json();

        if (backupData && typeof backupData.count === "number") {
          visitCountEl.textContent = backupData.count.toLocaleString();
          sessionStorage.setItem("danny_visit_recorded", "true");
          return;
        }
      } catch (backupErr) {
        // Show "..." instead of fake device-local numbers if user is offline
        visitCountEl.textContent = "—";
      }
    }
  }

  updateGlobalVisits();
});