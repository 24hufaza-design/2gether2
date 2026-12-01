// Datastrukturer enligt teknisk specifikation:
// 1. Dictionary (Map) för O(1) lookup av affischer via ID
const posterDictionary = new Map();

// 2. Set för unika intressekategorier utan dubbletter
const activeCategories = new Set(["Fika", "Träning", "Film & Kultur", "Studier", "Äventyr"]);

// 3. List (Array) för ordnat flöde av affisch-ID:n
let posterFeedList = [];

// Enkel AI-inspirerad innehållsmoderering (blockerar olämpliga ord)
const blockedWords = ["spam", "hat", "hot", "bedrägeri"];

function moderateContent(text) {
  const lower = text.toLowerCase();
  return !blockedWords.some((word) => lower.includes(word));
}

// Startdata för MVP-demonstration
const initialPosters = [
  {
    id: "p1",
    title: "Pluggsession & Fika inför matteprovet",
    category: "Fika",
    ageRange: "16–20 år",
    distance: 3,
    spotsTotal: 4,
    spotsJoined: 1,
    location: "Espresso House, Odenplan",
    description: "Vi kör 2 timmar matte och tar en kaffe. Alla nivåer välkomna!",
    joined: false
  },
  {
    id: "p2",
    title: "Kvällsjogg 5 km i lugnt tempo",
    category: "Träning",
    ageRange: "17–25 år",
    distance: 6,
    spotsTotal: 3,
    spotsJoined: 2,
    location: "Hagaparken",
    description: "Ingen tävling, bara skönt snack och rörelse utomhus.",
    joined: false
  }
];

function initApp() {
  const saved = localStorage.getItem("2gether_posters");
  const data = saved ? JSON.parse(saved) : initialPosters;

  data.forEach((poster) => {
    posterDictionary.set(poster.id, poster);
    posterFeedList.push(poster.id);
    activeCategories.add(poster.category);
  });

  populateCategoryFilter();
  renderFeed();
}

function populateCategoryFilter() {
  const select = document.getElementById("filter-category");
  select.innerHTML = `<option value="ALL">Alla kategorier (${activeCategories.size})</option>`;
  activeCategories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    select.appendChild(opt);
  });
}

function saveToStorage() {
  const all = posterFeedList.map((id) => posterDictionary.get(id));
  localStorage.setItem("2gether_posters", JSON.stringify(all));
}

function renderFeed() {
  const feedEl = document.getElementById("poster-feed");
  const selectedCat = document.getElementById("filter-category").value;
  const maxDist = parseInt(document.getElementById("filter-distance").value, 10);

  feedEl.innerHTML = "";

  const filteredIds = posterFeedList.filter((id) => {
    const p = posterDictionary.get(id);
    const matchCat = selectedCat === "ALL" || p.category === selectedCat;
    const matchDist = isNaN(maxDist) || p.distance <= maxDist;
    return matchCat && matchDist;
  });

  if (filteredIds.length === 0) {
    feedEl.innerHTML = `<p>Inga affischer matchade dina filter. Testa att öka avståndet!</p>`;
    return;
  }

  filteredIds.forEach((id) => {
    const p = posterDictionary.get(id);
    const isFull = p.spotsJoined >= p.spotsTotal && !p.joined;

    const card = document.createElement("article");
    card.className = "card poster-card";
    card.innerHTML = `
      <div>
        <span class="badge">${p.category}</span>
        <h3>${p.title}</h3>
        <p>${p.description}</p>
        <div class="meta">
          <div>📍 ${p.location} (inom ${p.distance} km)</div>
          <div>🎂 Målgrupp: ${p.ageRange}</div>
          <div>👥 Platser: ${p.spotsJoined} / ${p.spotsTotal}</div>
        </div>
      </div>
      <button class="${p.joined ? "btn-joined" : "btn-primary"}" ${isFull ? "disabled" : ""} onclick="toggleJoin('${p.id}')">
        ${p.joined ? "✓ Anmäld (Klicka för att lämna)" : isFull ? "Fullbokad" : "Gå med i aktivitet"}
      </button>
    `;
    feedEl.appendChild(card);
  });
}

window.toggleJoin = function (id) {
  const poster = posterDictionary.get(id);
  if (!poster) return;

  if (poster.joined) {
    poster.joined = false;
    poster.spotsJoined -= 1;
  } else if (poster.spotsJoined < poster.spotsTotal) {
    poster.joined = true;
    poster.spotsJoined += 1;
  }

  saveToStorage();
  renderFeed();
};

document.getElementById("poster-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("form-error");
  errorEl.textContent = "";

  const creatorAge = parseInt(document.getElementById("creator-age").value, 10);
  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();

  // 16+-åldersspärr (TEST 1.1)
  if (creatorAge < 16) {
    errorEl.textContent = "Åldersgräns: Du måste vara minst 16 år för att publicera en affisch på 2Gether.";
    return;
  }

  // Innehållsmoderering
  if (!moderateContent(title + " " + description)) {
    errorEl.textContent = "Inlägget stoppades av innehållsfiltret. Håll en schysst ton!";
    return;
  }

  const newPoster = {
    id: "p" + Date.now(),
    title,
    category: document.getElementById("category").value,
    ageRange: document.getElementById("age-range").value.trim(),
    distance: parseInt(document.getElementById("distance").value, 10),
    spotsTotal: parseInt(document.getElementById("spots").value, 10),
    spotsJoined: 1,
    location: document.getElementById("location").value.trim(),
    description,
    joined: true
  };

  posterDictionary.set(newPoster.id, newPoster);
  posterFeedList.unshift(newPoster.id);
  activeCategories.add(newPoster.category);

  saveToStorage();
  populateCategoryFilter();
  renderFeed();
  e.target.reset();
});

document.getElementById("filter-category").addEventListener("change", renderFeed);
document.getElementById("filter-distance").addEventListener("input", renderFeed);
document.getElementById("reset-filters").addEventListener("click", () => {
  document.getElementById("filter-category").value = "ALL";
  document.getElementById("filter-distance").value = "";
  renderFeed();
});

initApp();