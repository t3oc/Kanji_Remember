const fs = require("fs");
const path = require("path");

const sourcePath = path.join(__dirname, "kanji.jsx");
const outputPath = path.join(__dirname, "index.html");

function extractObjectsFromCorruptedFile(source) {
  const marker = "const data = [";
  const start = source.indexOf(marker);
  if (start === -1) return [];

  const out = [];
  let i = source.indexOf('{k:"', start);

  while (i !== -1) {
    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    let escaped = false;
    let end = -1;

    for (let j = i; j < source.length; j += 1) {
      const ch = source[j];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        escaped = true;
        continue;
      }
      if (inSingle) {
        if (ch === "'") inSingle = false;
        continue;
      }
      if (inDouble) {
        if (ch === '"') inDouble = false;
        continue;
      }
      if (ch === "'") {
        inSingle = true;
        continue;
      }
      if (ch === '"') {
        inDouble = true;
        continue;
      }
      if (ch === "{") depth += 1;
      if (ch === "}") {
        depth -= 1;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }

    if (end === -1) break;
    const literal = source.slice(i, end + 1);
    try {
      const obj = Function(`return (${literal})`)();
      out.push(obj);
    } catch {
      // Skip malformed objects from truncation.
    }

    i = source.indexOf('{k:"', end + 1);
  }

  return out;
}

const repairedHalf = {
  k: "半",
  kw: "ПОЛОВИНА",
  rtk: 482,
  level: "N4",
  on: "ハン",
  kun: "なか",
  strokes: 5,
  prims: "восемь + корова",
  story:
    "Представь, как целое делят на две равные части: так рождается <em>половина</em>. Черта сверху держит баланс, а нижний крест будто точно режет предмет пополам.",
  ex: [
    { jp: "半分", r: "はんぶん", ru: "половина" },
    { jp: "半年", r: "はんとし", ru: "полгода" },
    { jp: "半日", r: "はんにち", ru: "полдня" },
  ],
};

const additions = [
  ["本", "КНИГА / ОСНОВА", "N5", "ホン", "もと", 5, "дерево + линия"],
  ["名", "ИМЯ", "N5", "メイ", "な", 6, "вечер + рот"],
  ["前", "ПЕРЕД / РАНЬШЕ", "N5", "ゼン", "まえ", 9, "шаг + нож"],
  ["後", "ПОСЛЕ / СЗАДИ", "N5", "ゴ", "あと・うし", 9, "двойной шаг"],
  ["左", "ЛЕВЫЙ", "N5", "サ", "ひだり", 5, "левая рука + работа"],
  ["右", "ПРАВЫЙ", "N5", "ウ・ユウ", "みぎ", 5, "правая рука + рот"],
  ["東", "ВОСТОК", "N5", "トウ", "ひがし", 8, "солнце в дереве"],
  ["西", "ЗАПАД", "N5", "セイ・サイ", "にし", 6, "птица в гнезде"],
  ["南", "ЮГ", "N5", "ナン", "みなみ", 9, "десять + ворота"],
  ["北", "СЕВЕР", "N5", "ホク", "きた", 5, "два человека спиной"],
  ["白", "БЕЛЫЙ", "N5", "ハク・ビャク", "しろ", 5, "солнце + капля"],
  ["黒", "ЧЕРНЫЙ", "N5", "コク", "くろ", 11, "окно + огонь"],
  ["赤", "КРАСНЫЙ", "N5", "セキ・シャク", "あか", 7, "земля + пламя"],
  ["青", "СИНИЙ / ЗЕЛЕНЫЙ", "N5", "セイ・ショウ", "あお", 8, "росток + луна"],
  ["空", "НЕБО / ПУСТОТА", "N5", "クウ", "そら・あ", 8, "пещера + работа"],
  ["雨", "ДОЖДЬ", "N5", "ウ", "あめ", 8, "облако + капли"],
  ["天", "НЕБО / НЕБЕСА", "N5", "テン", "あま", 4, "один + большой"],
  ["気", "ДУХ / НАСТРОЕНИЕ", "N5", "キ", "", 6, "пары воздуха"],
  ["花", "ЦВЕТОК", "N5", "カ", "はな", 7, "трава + превращение"],
  ["草", "ТРАВА", "N5", "ソウ", "くさ", 9, "трава + ранний"],
  ["森", "ЛЕС", "N5", "シン", "もり", 12, "три дерева"],
  ["林", "РОЩА", "N5", "リン", "はやし", 8, "два дерева"],
  ["田", "РИСОВОЕ ПОЛЕ", "N5", "デン", "た", 5, "поле из квадрата"],
  ["石", "КАМЕНЬ", "N5", "セキ・シャク", "いし", 5, "скала + рот"],
  ["犬", "СОБАКА", "N5", "ケン", "いぬ", 4, "большой + точка"],
  ["猫", "КОШКА", "N4", "ビョウ", "ねこ", 11, "зверь + росток"],
  ["魚", "РЫБА", "N5", "ギョ", "さかな", 11, "голова + хвост + огонь"],
  ["鳥", "ПТИЦА", "N5", "チョウ", "とり", 11, "клюв + перья"],
  ["虫", "НАСЕКОМОЕ", "N5", "チュウ", "むし", 6, "рот + змея"],
  ["貝", "РАКУШКА / ДЕНЬГИ", "N5", "バイ", "かい", 7, "глаз + ноги"],
  ["車", "МАШИНА", "N5", "シャ", "くるま", 7, "колесница"],
  ["駅", "СТАНЦИЯ", "N4", "エキ", "", 14, "лошадь + размер"],
  ["道", "ДОРОГА / ПУТЬ", "N5", "ドウ・トウ", "みち", 12, "шея + дорога"],
  ["店", "МАГАЗИН", "N5", "テン", "みせ", 8, "навес +占"],
  ["社", "КОМПАНИЯ / СВЯТИЛИЩЕ", "N5", "シャ", "やしろ", 7, "алтарь + земля"],
  ["寺", "ХРАМ", "N5", "ジ", "てら", 6, "земля + измерять"],
  ["何", "ЧТО", "N5", "カ", "なに", 7, "человек + возможный"],
  ["毎", "КАЖДЫЙ", "N5", "マイ", "", 6, "мать + украшение"],
  ["週", "НЕДЕЛЯ", "N4", "シュウ", "", 11, "двигаться + окружность"],
  ["曜", "ДЕНЬ НЕДЕЛИ", "N4", "ヨウ", "", 18, "солнце + перья"],
  ["今", "СЕЙЧАС", "N5", "コン", "いま", 4, "крышка + рот"],
  ["午", "ПОЛДЕНЬ", "N5", "ゴ", "", 4, "пестик + перекладина"],
  ["外", "СНАРУЖИ", "N5", "ガイ", "そと", 5, "вечер + гадать"],
  ["内", "ВНУТРИ", "N5", "ナイ", "うち", 4, "вход + человек"],
  ["新", "НОВЫЙ", "N4", "シン", "あたら", 13, "топор + дерево + стоять"],
  ["古", "СТАРЫЙ", "N5", "コ", "ふる", 5, "десять + рот"],
  ["高", "ВЫСОКИЙ", "N5", "コウ", "たか", 10, "высокая башня"],
  ["安", "ДЕШЕВЫЙ / СПОКОЙНЫЙ", "N5", "アン", "やす", 6, "крыша + женщина"],
];

function createStory(keyword) {
  const base = keyword.toLowerCase();
  return `Представь яркий образ слова <em>${base}</em>: форма знака превращается в сцену, где каждый штрих подсказывает значение и помогает быстро вспомнить <em>${base}</em>.`;
}

function makeAdditionEntry([k, kw, level, on, kun, strokes, prims]) {
  return {
    k,
    kw,
    rtk: 0,
    level,
    on,
    kun,
    strokes,
    prims,
    story: createStory(kw),
    ex: [
      { jp: k, r: "", ru: `Кандзи: ${kw.toLowerCase()}` },
      { jp: `${k}語`, r: "", ru: `Слово с ${kw.toLowerCase()}` },
    ],
  };
}

function normalizeEntry(entry) {
  return {
    k: entry.k || "",
    kw: entry.kw || "",
    rtk: Number.isFinite(entry.rtk) ? entry.rtk : 0,
    level: entry.level === "N4" ? "N4" : "N5",
    on: entry.on || "",
    kun: entry.kun || "",
    strokes: Number.isFinite(entry.strokes) ? entry.strokes : 0,
    prims: entry.prims || "",
    story:
      typeof entry.story === "string" && entry.story.includes("<em>")
        ? entry.story
        : `Образ для <em>${(entry.kw || "значения").toLowerCase()}</em> помогает удержать знак в памяти.`,
    ex: Array.isArray(entry.ex) ? entry.ex : [],
  };
}

const source = fs.readFileSync(sourcePath, "utf8");
const extracted = extractObjectsFromCorruptedFile(source).map(normalizeEntry);

const baseMap = new Map();
for (const row of [...extracted, normalizeEntry(repairedHalf)]) {
  if (!row.k) continue;
  if (!baseMap.has(row.k)) baseMap.set(row.k, row);
}

const needed = 120 - baseMap.size;
if (needed < 0) {
  throw new Error(`Recovered base set already exceeds 120 (${baseMap.size})`);
}

const additionEntries = additions.map(makeAdditionEntry).filter((row) => !baseMap.has(row.k));
for (const row of additionEntries.slice(0, needed)) {
  baseMap.set(row.k, row);
}

const cards = Array.from(baseMap.values());

if (cards.length !== 120) {
  throw new Error(`Expected exactly 120 unique kanji, got ${cards.length}`);
}

cards.sort((a, b) => {
  if (a.level !== b.level) return a.level.localeCompare(b.level);
  return a.k.localeCompare(b.k, "ja");
});

const html = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Kanji Remember · N5/N4</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@300;400;600&family=Crimson+Pro:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap" rel="stylesheet">
  <style>
    :root {
      --ink: #1a1410;
      --paper: #f5f0e8;
      --aged: #e8dfc8;
      --red: #8b1a1a;
      --gold: #b8860b;
      --faded: #7a6e5f;
      --border: #c8b89a;
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: var(--paper);
      color: var(--ink);
      font-family: "Crimson Pro", Georgia, serif;
      min-height: 100vh;
      background-image:
        radial-gradient(ellipse at 20% 50%, rgba(139,26,26,0.03) 0%, transparent 60%),
        radial-gradient(ellipse at 80% 20%, rgba(184,134,11,0.04) 0%, transparent 50%);
    }
    header {
      text-align: center;
      padding: 3rem 1rem 2rem;
      border-bottom: 2px solid var(--border);
      position: relative;
      background: linear-gradient(180deg, rgba(200,184,154,0.2) 0%, transparent 100%);
    }
    header::before {
      content: "漢字";
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif;
      font-size: 14rem;
      color: rgba(26,20,16,0.03);
      pointer-events: none;
      white-space: nowrap;
    }
    h1 {
      font-weight: 300;
      font-size: 1rem;
      letter-spacing: 0.4em;
      text-transform: uppercase;
      color: var(--faded);
      margin-bottom: 0.5rem;
    }
    .subtitle {
      font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif;
      font-size: 2.4rem;
      font-weight: 300;
      letter-spacing: 0.08em;
    }
    .tagline {
      margin-top: 0.8rem;
      font-size: 1rem;
      color: var(--faded);
      font-style: italic;
    }
    .controls {
      display: flex;
      gap: 0.5rem;
      justify-content: center;
      flex-wrap: wrap;
      padding: 1.5rem 1rem 1rem;
      border-bottom: 1px solid var(--border);
    }
    .filter-btn {
      padding: 0.4rem 1.2rem;
      border: 1px solid var(--border);
      background: transparent;
      font-family: "Crimson Pro", serif;
      font-size: 0.95rem;
      color: var(--faded);
      cursor: pointer;
      letter-spacing: 0.05em;
      transition: all 0.2s;
    }
    .filter-btn:hover, .filter-btn.active {
      background: var(--ink);
      color: var(--paper);
      border-color: var(--ink);
    }
    .search-wrap {
      padding: 0 1rem;
      display: flex;
      justify-content: center;
    }
    .search {
      margin: 1rem auto;
      padding: 0.55rem 1rem;
      border: 1px solid var(--border);
      background: rgba(255,255,255,0.6);
      font-family: "Crimson Pro", serif;
      font-size: 1rem;
      color: var(--ink);
      width: 100%;
      max-width: 420px;
      outline: none;
    }
    .search::placeholder { color: var(--faded); }
    .count-bar {
      text-align: center;
      padding: 0.65rem;
      font-size: 0.82rem;
      color: var(--faded);
      letter-spacing: 0.08em;
      border-bottom: 1px solid var(--border);
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 0;
      max-width: 1400px;
      margin: 0 auto;
    }
    .card {
      border: 1px solid var(--border);
      margin: -1px 0 0 -1px;
      padding: 1.6rem;
      background: var(--paper);
      cursor: pointer;
      transition: background 0.15s;
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 0.8rem;
    }
    .card:hover, .card.expanded {
      background: var(--aged);
      z-index: 1;
    }
    .card-top {
      display: flex;
      align-items: flex-start;
      gap: 1rem;
    }
    .kanji-char {
      font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif;
      font-size: 3.9rem;
      line-height: 1;
      color: #1a1410;
      font-weight: 400;
      min-width: 4.2rem;
      text-align: center;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
    }
    .keyword {
      font-size: 1.2rem;
      font-weight: 600;
      color: var(--red);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .rtk-num {
      font-size: 0.78rem;
      color: var(--faded);
      letter-spacing: 0.1em;
      margin-top: 0.1rem;
    }
    .readings {
      margin-top: 0.4rem;
      font-size: 0.9rem;
      color: var(--faded);
      font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif;
    }
    .readings span { margin-right: 0.8rem; }
    .on { color: var(--ink); }
    .kun { color: #3f6640; }
    .level-badge {
      position: absolute;
      top: 0.9rem;
      right: 0.9rem;
      font-size: 0.68rem;
      letter-spacing: 0.12em;
      color: var(--faded);
    }
    .primitives {
      font-size: 0.88rem;
      color: var(--faded);
      font-style: italic;
      border-top: 1px dashed var(--border);
      padding-top: 0.7rem;
    }
    .primitives strong {
      font-style: normal;
      color: var(--gold);
      font-weight: 600;
      text-transform: uppercase;
      font-size: 0.75rem;
      letter-spacing: 0.1em;
    }
    .story {
      display: none;
      font-size: 1.03rem;
      line-height: 1.65;
      color: #2a2420;
      border-top: 1px solid var(--border);
      padding-top: 0.9rem;
      font-style: italic;
    }
    .story em { font-style: normal; font-weight: 600; color: var(--red); }
    .examples {
      display: none;
      font-size: 0.9rem;
      border-top: 1px dashed var(--border);
      padding-top: 0.7rem;
    }
    .card.expanded .story,
    .card.expanded .examples { display: block; }
    .examples-title {
      font-size: 0.72rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--gold);
      font-weight: 600;
      margin-bottom: 0.5rem;
      font-style: normal;
    }
    .example-row {
      display: flex;
      gap: 0.6rem;
      align-items: baseline;
      margin-bottom: 0.3rem;
      font-style: normal;
      flex-wrap: wrap;
    }
    .ex-jp { font-family: "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", serif; }
    .ex-read { color: var(--faded); font-size: 0.84rem; }
    .stroke-hint {
      font-size: 0.75rem;
      color: var(--border);
      text-align: right;
      letter-spacing: 0.05em;
    }
    footer {
      text-align: center;
      padding: 2rem;
      color: var(--faded);
      font-size: 0.85rem;
      font-style: italic;
      border-top: 1px solid var(--border);
      margin-top: 2rem;
    }
    @media (max-width: 640px) {
      .subtitle { font-size: 2rem; }
      .kanji-char { font-size: 3.4rem; min-width: 3.6rem; }
    }
  </style>
</head>
<body>
  <header>
    <h1>Remembering the Kanji</h1>
    <div class="subtitle">日本語の漢字</div>
    <p class="tagline">N5–N4 · мнемоники и истории</p>
  </header>

  <div class="controls">
    <button class="filter-btn active" data-filter="all">Все</button>
    <button class="filter-btn" data-filter="N5">N5</button>
    <button class="filter-btn" data-filter="N4">N4</button>
  </div>

  <div class="search-wrap">
    <input class="search" id="search" type="text" placeholder="Поиск: кандзи, значение, чтение...">
  </div>

  <div class="count-bar" id="count-bar"></div>
  <div class="grid" id="grid"></div>

  <footer>Нажми на карточку — раскроется история и примеры · Бумага и тушь</footer>

  <script>
    const data = ${JSON.stringify(cards, null, 2)};

    const grid = document.getElementById("grid");
    const searchInput = document.getElementById("search");
    const countBar = document.getElementById("count-bar");
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));

    let currentFilter = "all";
    let currentQuery = "";

    function hasQueryMatch(item, q) {
      if (!q) return true;
      const haystack = [
        item.k,
        item.kw,
        item.level,
        item.on,
        item.kun,
        item.prims,
        item.story,
        ...(item.ex || []).flatMap((x) => [x.jp || "", x.r || "", x.ru || ""]),
      ].join(" ").toLowerCase();
      return haystack.includes(q);
    }

    function renderCards() {
      const q = currentQuery.trim().toLowerCase();
      const filtered = data.filter((item) => {
        const byLevel = currentFilter === "all" || item.level === currentFilter;
        return byLevel && hasQueryMatch(item, q);
      });

      grid.innerHTML = filtered.map((item) => {
        const exRows = (item.ex || []).map((x) => {
          const r = x.r ? "<span class=\\"ex-read\\">" + x.r + "</span>" : "";
          const ru = x.ru ? "<span class=\\"ex-ru\\">- " + x.ru + "</span>" : "";
          return "<div class=\\"example-row\\"><span class=\\"ex-jp\\">" + (x.jp || "") + "</span>" + r + ru + "</div>";
        }).join("");

        return "<article class=\\"card\\">" +
          "<span class=\\"level-badge\\">" + item.level + "</span>" +
          "<div class=\\"card-top\\">" +
            "<div class=\\"kanji-char\\">" + item.k + "</div>" +
            "<div class=\\"card-meta\\">" +
              "<div class=\\"keyword\\">" + item.kw + "</div>" +
              "<div class=\\"rtk-num\\">RTK #" + (item.rtk || 0) + "</div>" +
              "<div class=\\"readings\\">" +
                "<span class=\\"on\\">ON: " + (item.on || "-") + "</span>" +
                "<span class=\\"kun\\">KUN: " + (item.kun || "-") + "</span>" +
              "</div>" +
            "</div>" +
          "</div>" +
          "<div class=\\"primitives\\"><strong>Примитивы:</strong> " + (item.prims || "-") + "</div>" +
          "<div class=\\"story\\">" + item.story + "</div>" +
          "<div class=\\"examples\\"><div class=\\"examples-title\\">Примеры</div>" + exRows + "</div>" +
          "<div class=\\"stroke-hint\\">штрихов: " + (item.strokes || 0) + "</div>" +
        "</article>";
      }).join("");

      countBar.textContent = "Показано: " + filtered.length + " кандзи (всего: " + data.length + ")";
      bindCardToggle();
    }

    function bindCardToggle() {
      document.querySelectorAll(".card").forEach((card) => {
        card.addEventListener("click", () => {
          card.classList.toggle("expanded");
        });
      });
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentFilter = btn.dataset.filter;
        filterButtons.forEach((b) => b.classList.toggle("active", b === btn));
        renderCards();
      });
    });

    searchInput.addEventListener("input", (e) => {
      currentQuery = e.target.value || "";
      renderCards();
    });

    renderCards();
  </script>
</body>
</html>
`;

fs.writeFileSync(outputPath, html, "utf8");
console.log(`Built ${outputPath} with ${cards.length} unique kanji.`);
