const tracks = db.getCollection("tracks");

print("\n1. Треки для вечірки");

tracks.find(
  {
    "audio_features.danceability": { $gt: 0.7 },
    "audio_features.energy": { $gt: 0.7 },
    duration_ms: { $gte: 180000, $lte: 300000 }
  },
  {
    _id: 0,
    track_name: 1,
    artists: 1,
    duration_ms: 1,
    "audio_features.danceability": 1,
    "audio_features.energy": 1
  }
).forEach(track => printjson(track));

print("\n2. Топ-20 виконавців, у яких усі треки популярні");

tracks.aggregate([
  { $unwind: "$artists" },
  {
    $group: {
      _id: "$artists",
      track_count: { $sum: 1 },
      min_popularity: { $min: "$popularity" },
      avg_popularity: { $avg: "$popularity" }
    }
  },
  {
    $match: {
      track_count: { $gte: 3 },
      min_popularity: { $gte: 60 }
    }
  },
  { $sort: { avg_popularity: -1, _id: 1 } },
  { $limit: 20 }
]).forEach(artist => {
  print(
    `${artist._id} | треків: ${artist.track_count}` +
    ` | мін.: ${artist.min_popularity.toFixed(1)}` +
    ` | сер.: ${artist.avg_popularity.toFixed(1)}`
  );
});

print("\n3. Нетипові треки за темпом");

tracks.aggregate([
  { $match: { "audio_features.tempo": { $type: "number" } } },
  {
    $group: {
      _id: "$track_genre",
      avg_tempo: { $avg: "$audio_features.tempo" },
      std_dev: { $stdDevPop: "$audio_features.tempo" },
      genre_tracks: {
        $push: {
          _id: "$_id",
          track_name: "$track_name",
          popularity: "$popularity",
          artists: "$artists",
          audio_features: { tempo: "$audio_features.tempo" }
        }
      }
    }
  },
  {
    $set: {
      outlier_threshold: {
        $add: ["$avg_tempo", { $multiply: [2, "$std_dev"] }]
      }
    }
  },
  {
    $project: {
      _id: 0,
      genre: "$_id",
      avg_tempo: 1,
      outlier_threshold: 1,
      outlier_tracks: {
        $filter: {
          input: "$genre_tracks",
          as: "track",
          cond: {
            $gt: ["$$track.audio_features.tempo", "$outlier_threshold"]
          }
        }
      }
    }
  },
  { $sort: { genre: 1 } }
]).forEach(genre => printjson(genre));

print("\n4. Треки для фонової роботи");

tracks.find(
  {
    "audio_features.loudness": { $lt: -10 },
    "audio_features.speechiness": { $lt: 0.1 },
    "audio_features.instrumentalness": { $gt: 0.5 },
    explicit: false
  },
  {
    _id: 0,
    track_name: 1,
    artists: 1,
    explicit: 1,
    "audio_features.loudness": 1,
    "audio_features.speechiness": 1,
    "audio_features.instrumentalness": 1
  }
).forEach(track => printjson(track));