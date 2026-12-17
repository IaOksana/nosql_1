const indexedTracks = db.getCollection("tracks");

function showExplain(label, plan) {
  const stats = plan.executionStats;

  print(`\n${label}`);
  printjson({
    winningPlan: plan.queryPlanner.winningPlan,
    nReturned: stats.nReturned,
    totalDocsExamined: stats.totalDocsExamined,
    totalKeysExamined: stats.totalKeysExamined,
    executionTimeMillis: stats.executionTimeMillis
  });
}

// Завдання 1. Пошук поптреків за танцювальністю.
const popFilter = {
  track_genre: "pop",
  "audio_features.danceability": { $gte: 0.7 }
};

const popSort = { popularity: -1 };

showExplain(
  "1а. Повне сканування колекції",
  indexedTracks.find(popFilter)
    .sort(popSort)
    .hint({ $natural: 1 })
    .explain("executionStats")
);

const popIndex = indexedTracks.createIndex(
  { track_genre: 1, popularity: -1, "audio_features.danceability": 1 },
  { name: "genre_popularity_danceability" }
);

showExplain(
  "1б. План, який MongoDB обрала після створення індексу",
  indexedTracks.find(popFilter)
    .sort(popSort)
    .explain("executionStats")
);

// Завдання 2. Пошук музики для роботи.
const workFilter = {
  explicit: false,
  "audio_features.instrumentalness": { $gt: 0.5 },
  "audio_features.speechiness": { $lt: 0.1 }
};

const workIndex = indexedTracks.createIndex(
  {
    explicit: 1,
    "audio_features.instrumentalness": 1,
    "audio_features.speechiness": 1
  },
  { name: "explicit_instrumentalness_speechiness" }
);

showExplain(
  "2а. План, який MongoDB обрала для пошуку музики",
  indexedTracks.find(workFilter).explain("executionStats")
);

showExplain(
  "2б. Той самий запит із примусовим використанням індексу",
  indexedTracks.find(workFilter)
    .hint(workIndex)
    .explain("executionStats")
);

// Завдання 3. Перевірка покривного запиту.
const popularFilter = { track_genre: "pop", popularity: { $gte: 70 } };

showExplain(
  "3а. Запит повертає повні документи",
  indexedTracks.find(popularFilter)
    .hint(popIndex)
    .explain("executionStats")
);

showExplain(
  "3б. Запит повертає тільки поля з індексу",
  indexedTracks.find(
    popularFilter,
    { _id: 0, track_genre: 1, popularity: 1 }
  ).hint(popIndex).explain("executionStats")
);