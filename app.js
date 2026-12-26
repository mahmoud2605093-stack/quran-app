const menu = document.getElementById("surah-select");
const title = document.getElementById("surah-title");
const area = document.getElementById("ayahs-container");
const fullBtn = document.getElementById("full-quran-btn");
const goBookmarkBtn = document.getElementById("go-bookmark-btn");

const proto = "https:" + "//";
const host = "api." + "alquran." + "cloud";
const apiV1 = proto + host + "/v1";
const listUrl = apiV1 + "/surah";
const fullQuranUrl = apiV1 + "/quran" + "/quran-uthmani";
const BOOKMARK_KEY = "quran_saved_bookmark";

let cachedFullSurahs = null;
let currentMode = "single";

function readBookmark() {
  try {
    const raw = localStorage.getItem(BOOKMARK_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function updateBookmarkButton() {
  if (!goBookmarkBtn) return;
  const saved = readBookmark();
  if (!saved) {
    goBookmarkBtn.hidden = true;
    return;
  }
  goBookmarkBtn.hidden = false;
  goBookmarkBtn.textContent =
    "علامتي: " + saved.surahName + " (" + saved.ayahNumber + ")";
}

function applyBookmarkHighlight() {
  const previous = area.querySelectorAll(".ayah-bookmarked");
  for (let i = 0; i < previous.length; i++) {
    previous[i].classList.remove("ayah-bookmarked");
  }

  const saved = readBookmark();
  if (!saved) return;

  const el = document.getElementById(
    "ayah-" + saved.surahNumber + "-" + saved.ayahNumber
  );
  if (el) {
    el.classList.add("ayah-bookmarked");
  }
}

function buildAyahsHtml(ayahs, surahNumber, surahName) {
  let html = "";
  for (let i = 0; i < ayahs.length; i++) {
    const a = ayahs[i];
    const id = "ayah-" + surahNumber + "-" + a.numberInSurah;
    html +=
      '<span class="ayah-item" id="' +
      id +
      '" data-surah="' +
      surahNumber +
      '" data-surah-name="' +
      surahName +
      '" data-ayah="' +
      a.numberInSurah +
      '" title="اضغط للعلامة — ضغطة مطولة للتفسير">' +
      a.text +
      ' <span class="ayah-number">(' +
      a.numberInSurah +
      ")</span></span> ";
  }
  return html;
}

function scrollToSavedAyah(saved) {
  const el = document.getElementById(
    "ayah-" + saved.surahNumber + "-" + saved.ayahNumber
  );
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

function renderFullQuran(surahs, scrollToBookmark) {
  currentMode = "full";
  title.textContent = "المصحف الشريف كاملاً";
  let html = "";
  for (let i = 0; i < surahs.length; i++) {
    const s = surahs[i];
    html +=
      '<h3 class="full-surah-heading">' +
      s.number +
      ". " +
      s.name +
      "</h3>" +
      buildAyahsHtml(s.ayahs, s.number, s.name);
  }
  area.innerHTML = html;
  applyBookmarkHighlight();

  if (scrollToBookmark) {
    const saved = readBookmark();
    if (saved) scrollToSavedAyah(saved);
  }
}

function openFullQuran(scrollToBookmark) {
  if (cachedFullSurahs) {
    renderFullQuran(cachedFullSurahs, scrollToBookmark);
    return;
  }

  title.textContent = "جاري تحميل المصحف كاملاً (لحظات)...";
  area.innerHTML = "";

  fetch(fullQuranUrl)
    .then(function (r) {
      return r.json();
    })
    .then(function (d) {
      cachedFullSurahs = d.data.surahs;
      renderFullQuran(cachedFullSurahs, scrollToBookmark);
    })
    .catch(function (err) {
      title.textContent = "حصل خطأ: " + err.message;
    });
}

function openChapter(n, scrollToBookmark) {
  currentMode = "single";
  title.textContent = "جاري التحميل...";
  area.innerHTML = "";

  const surahUrl = listUrl + "/" + n + "/quran-uthmani";

  fetch(surahUrl)
    .then(function (r) {
      return r.json();
    })
    .then(function (d) {
      const surah = d.data;
      title.textContent = surah.name;
      area.innerHTML = buildAyahsHtml(surah.ayahs, surah.number, surah.name);
      applyBookmarkHighlight();

      if (scrollToBookmark) {
        const saved = readBookmark();
        if (saved) scrollToSavedAyah(saved);
      }
    })
    .catch(function (err) {
      title.textContent = "حصل خطأ: " + err.message;
    });
}

area.addEventListener("click", function (event) {
  const ayahEl = event.target.closest(".ayah-item");
  if (!ayahEl) return;

  const bookmark = {
    surahNumber: Number(ayahEl.dataset.surah),
    surahName: ayahEl.dataset.surahName,
    ayahNumber: Number(ayahEl.dataset.ayah),
    mode: currentMode
  };

  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bookmark));
  applyBookmarkHighlight();
  updateBookmarkButton();
});

if (goBookmarkBtn) {
  goBookmarkBtn.onclick = function () {
    const saved = readBookmark();
    if (!saved) return;
    if (saved.mode === "full") {
      openFullQuran(true);
      return;
    }
    menu.value = String(saved.surahNumber);
    openChapter(saved.surahNumber, true);
  };
}

if (fullBtn) {
  fullBtn.onclick = function () {
    openFullQuran(false);
  };
}

updateBookmarkButton();

fetch(listUrl)
  .then(function (r) {
    return r.json();
  })
  .then(function (d) {
    let options = "";
    for (let i = 0; i < d.data.length; i++) {
      const s = d.data[i];
      options +=
        '<option value="' +
        s.number +
        '">' +
        s.number +
        ". " +
        s.name +
        "</option>";
    }
    menu.innerHTML = options;
    menu.onchange = function () {
      openChapter(menu.value, false);
    };
    openChapter(1, false);
  })
  .catch(function (err) {
    title.textContent = "حصل خطأ في قائمة السور: " + err.message;
  });

(function () {
  const incBtn = document.getElementById("font-inc-btn");
  const decBtn = document.getElementById("font-dec-btn");
  const darkBtn = document.getElementById("theme-btn");
  const mainBox = document.querySelector("main");

  const FONT_KEY = "quran_font_size";
  const DARK_KEY = "quran_dark_mode";

  let size = parseInt(localStorage.getItem(FONT_KEY), 10);
  if (isNaN(size) || size < 12 || size > 60) {
    size = 26;
  }

  function updateFont() {
    if (!area) return;
    area.style.setProperty("font-size", size + "px", "important");
    const items = area.querySelectorAll(".ayah-item");
    for (let i = 0; i < items.length; i++) {
      items[i].style.setProperty("font-size", size + "px", "important");
    }
    localStorage.setItem(FONT_KEY, String(size));
  }

  function updateTheme(isDark) {
    document.body.classList.toggle("dark-mode", isDark);
    document.body.style.backgroundColor = isDark ? "#111827" : "#f8f5ee";
    document.body.style.color = isDark ? "#f3f4f6" : "#1f2937";
    if (mainBox) {
      mainBox.style.backgroundColor = isDark ? "#1f2937" : "#ffffff";
      mainBox.style.color = isDark ? "#f3f4f6" : "#1f2937";
    }
    if (darkBtn) {
      darkBtn.textContent = isDark ? "وضع نهاري" : "وضع ليلي";
    }
    localStorage.setItem(DARK_KEY, isDark ? "1" : "0");
  }

  if (incBtn) {
    incBtn.onclick = function () {
      if (size < 52) {
        size += 2;
        updateFont();
      }
    };
  }

  if (decBtn) {
    decBtn.onclick = function () {
      if (size > 12) {
        size -= 2;
        updateFont();
      }
    };
  }

  if (darkBtn) {
    darkBtn.onclick = function () {
      const nextDark = localStorage.getItem(DARK_KEY) !== "1";
      updateTheme(nextDark);
    };
  }

  updateFont();
  updateTheme(localStorage.getItem(DARK_KEY) === "1");
})();

(function () {
  const reciterSelect = document.getElementById("reciter-select");
  const audioEl = document.getElementById("quran-audio");
  const downloadBtn = document.getElementById("download-btn");
  if (!reciterSelect || !audioEl) return;

  const RECITER_KEY = "quran_selected_reciter";
  const WANTED = [
    { key: "jleel", label: "خالد الجليل", words: ["خالد", "الجليل"] },
    { key: "minsh", label: "محمد صديق المنشاوي", words: ["المنشاوي"] },
    { key: "basit", label: "عبد الباسط عبد الصمد", words: ["عبد الباسط"] },
    { key: "maher", label: "ماهر المعيقلي", words: ["المعيقلي"] },
    { key: "fares", label: "فارس عباد", words: ["فارس", "عباد"] },
    { key: "qatami", label: "ناصر القطامي", words: ["القطامي"] },
    { key: "afs", label: "مشاري راشد العفاسي", words: ["العفاسي"] },
    { key: "yasser", label: "ياسر الدوسري", words: ["ياسر", "الدوسري"] },
    { key: "shur", label: "سعود الشريم", words: ["الشريم"] },
    { key: "sds", label: "عبد الرحمن السديس", words: ["السديس"] },
    { key: "husr", label: "محمود خليل الحصري", words: ["الحصري"] },
    { key: "ajm", label: "أحمد بن علي العجمي", words: ["العجمي"] },
    {
      key: "basit_mujawwad",
      label: "عبد الباسط عبد الصمد (مجود)",
      words: ["عبد الباسط"],
      moshafWord: "مجود"
    }
  ];

  const apiUrl =
    proto + "www." + "mp3quran." + "net" + "/api/v3/reciters?language=ar";
  const serversByKey = {};

  function pad3(num) {
    return String(num).padStart(3, "0");
  }

  function pickMoshaf(reciter, wantedWord) {
    const list = reciter.moshaf || [];
    const word = wantedWord || "مرتل";
    for (let i = 0; i < list.length; i++) {
      if (String(list[i].name).indexOf(word) !== -1 && list[i].server) {
        return list[i];
      }
    }
    return list[0] || null;
  }

  function updateAudioSource(autoPlay) {
    const chosenKey = reciterSelect.value;
    const baseServer = serversByKey[chosenKey];
    if (!baseServer) return;

    const cleanServer = baseServer.endsWith("/") ? baseServer : baseServer + "/";
    const surahNum = parseInt(menu && menu.value, 10) || 1;
    audioEl.src = cleanServer + pad3(surahNum) + ".mp3";
    localStorage.setItem(RECITER_KEY, chosenKey);

    if (autoPlay) {
      audioEl.play().catch(function () {});
    }
  }

  function addOption(value, label) {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = label;
    reciterSelect.appendChild(opt);
  }

  reciterSelect.innerHTML = "";
  addOption("", "جاري تحميل القراء...");

  fetch(apiUrl)
    .then(function (r) {
      return r.json();
    })
    .then(function (data) {
      const reciters = data.reciters || [];
      reciterSelect.innerHTML = "";
   let count = 0;

      for (let w = 0; w < WANTED.length; w++) {
        const target = WANTED[w];
        let matchedServer = "";

        for (let i = 0; i < reciters.length; i++) {
          const rName = reciters[i].name || "";
          let allFound = true;
          for (let k = 0; k < target.words.length; k++) {
            if (rName.indexOf(target.words[k]) === -1) {
              allFound = false;
              break;
            }
          }
          if (allFound) {
            const m = pickMoshaf(reciters[i], target.moshafWord);
            if (m && m.server) {
              matchedServer = m.server;
              break;
            }
          }
        }

        if (matchedServer) {
          serversByKey[target.key] = matchedServer;
          addOption(target.key, target.label);
          count++;
        }
      }

      if (count === 0) {
        addOption("", "تعذر تحميل قائمة القراء");
        return;
      }

      const savedKey = localStorage.getItem(RECITER_KEY);
      if (savedKey && serversByKey[savedKey]) {
        reciterSelect.value = savedKey;
      }
      updateAudioSource(false);
    })
    .catch(function () {
      reciterSelect.innerHTML = "";
      addOption("", "تعذر الاتصال بسيرفر الصوت");
    });

  reciterSelect.addEventListener("change", function () {
    updateAudioSource(!audioEl.paused);
  });

  if (menu) {
    menu.addEventListener("change", function () {
      updateAudioSource(!audioEl.paused);
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", function () {
      const fileUrl = audioEl.currentSrc || audioEl.src;
      if (!fileUrl) return;

      const surahNum = pad3(parseInt(menu && menu.value, 10) || 1);
      const reciterKey = reciterSelect.value || "reciter";
      const fileName = surahNum + "-" + reciterKey + ".mp3";

      downloadBtn.disabled = true;
      downloadBtn.textContent = "جاري التنزيل...";

      fetch(fileUrl)
        .then(function (res) {
          if (!res.ok) throw new Error("download failed");
          return res.blob();
        })
        .then(function (blob) {
          const tempUrl = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = tempUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(function () {
            URL.revokeObjectURL(tempUrl);
          }, 5000);
        })
        .catch(function () {
          const fallback = document.createElement("a");
          fallback.href = fileUrl;
          fallback.target = "_blank";
          fallback.rel = "noopener";
          fallback.download = fileName;
          document.body.appendChild(fallback);
          fallback.click();
          fallback.remove();
        })
        .finally(function () {
          downloadBtn.disabled = false;
          downloadBtn.textContent = "تنزيل السورة";
        });
    });
  }
})();

(function () {
  const modal = document.getElementById("tafsir-modal");
  const titleEl = document.getElementById("tafsir-title");
  const ayahEl = document.getElementById("tafsir-ayah");
  const textEl = document.getElementById("tafsir-text");
  const closeBtn = document.getElementById("tafsir-close");
  if (!area || !modal) return;

  const tafsirCache = {};
  let pressTimer = null;
  let blockNextClick = false;

  function openTafsir(item) {
    const surahNum = Number(item.dataset.surah);
    const surahName = item.dataset.surahName || "";
    const ayahNum = Number(item.dataset.ayah);

    titleEl.textContent =
      "تفسير الجلالين — " + surahName + " (" + ayahNum + ")";
    ayahEl.textContent = item.textContent.trim();
    textEl.textContent = "جاري تحميل التفسير...";
    modal.hidden = false;

    if (tafsirCache[surahNum]) {
      textEl.textContent =
        tafsirCache[surahNum][ayahNum] || "لا يتوفر تفسير لهذه الآية";
      return;
    }

    const edition = "ar" + "." + "jalalayn";
    const url = listUrl + "/" + surahNum + "/" + edition;
    fetch(url)
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        const map = {};
        let ayahs = [];
        if (d.data && d.data.ayahs) {
          ayahs = d.data.ayahs;
        }
        for (let i = 0; i < ayahs.length; i++) {
          map[ayahs[i].numberInSurah] = ayahs[i].text;
        }
        tafsirCache[surahNum] = map;
        textEl.textContent = map[ayahNum] || "لا يتوفر تفسير لهذه الآية";
      })
      .catch(function () {
        textEl.textContent = "تعذر تحميل التفسير، تأكد من الاتصال بالإنترنت";
      });
  }

  function startHold(event) {
    const item = event.target.closest(".ayah-item");
    if (!item) return;
    if (event.type === "mousedown" && event.button !== 0) return;

    clearTimeout(pressTimer);
    pressTimer = setTimeout(function () {
      blockNextClick = true;
      openTafsir(item);
    }, 550);
  }

  function cancelHold() {
    clearTimeout(pressTimer);
  }

  area.addEventListener("mousedown", startHold);
  area.addEventListener("touchstart", startHold, { passive: true });
  area.addEventListener("mouseup", cancelHold);
  area.addEventListener("mouseleave", cancelHold);
  area.addEventListener("touchend", cancelHold);
  area.addEventListener("touchmove", cancelHold);

  area.addEventListener(
    "click",
    function (event) {
      if (blockNextClick) {
        event.stopPropagation();
        event.preventDefault();
        blockNextClick = false;
      }
    },
    true
  );

  closeBtn.onclick = function () {
    modal.hidden = true;
  };

  modal.onclick = function (event) {
    if (event.target === modal) {
      modal.hidden = true;
    }
  };
})();