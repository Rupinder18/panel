'use strict';

// Initial demo content written on first run only. Uses publicly hosted test media
// (Blender Foundation open movies, Apple/Mux/Unified Streaming HLS test streams, samplelib clips).
const DAY = 86400;
const IMAGES = {
  peach: 'https://peach.blender.org/wp-content/uploads/title_anouncement.jpg',
  durian: 'https://durian.blender.org/wp-content/uploads/2010/06/05.8b_comp_000272.jpg',
};

function seedContent(db, nextId) {
  const now = Math.floor(Date.now() / 1000);
  const addCategory = (type, name) => {
    const category = { id: nextId('category'), type, name };
    db.categories.push(category);
    return category.id;
  };

  const liveCategory = addCategory('live', 'Test Channels');
  for (const [name, source] of [
    ['Mux Test Stream (HLS)', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'],
    ['Apple BipBop (HLS)', 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8'],
  ]) {
    db.live.push({ id: nextId('live'), name, category_id: liveCategory, stream_icon: '', source, epg_channel_id: '', added: now });
  }

  const movieCategory = addCategory('movie', 'Open Movies');
  const movies = [
    {
      name: 'Tears of Steel',
      source: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
      container_extension: 'm3u8',
      image: IMAGES.durian,
      releasedate: '2012-09-26',
      duration: '00:12:14',
      plot: 'Warriors and scientists try to save the world from destructive robots (HLS source).',
      genre: 'Sci-Fi',
    },
    {
      name: 'Sample Clip (MP4)',
      source: 'https://download.samplelib.com/mp4/sample-30s.mp4',
      container_extension: 'mp4',
      image: IMAGES.peach,
      releasedate: '2020-01-01',
      duration: '00:00:30',
      plot: 'A short 30 second MP4 clip for quick playback tests.',
      genre: 'Test',
    },
  ];
  for (const movie of movies) {
    db.movies.push({
      id: nextId('movie'),
      name: movie.name,
      category_id: movieCategory,
      stream_icon: movie.image,
      backdrop: movie.image,
      source: movie.source,
      container_extension: movie.container_extension,
      plot: movie.plot,
      genre: movie.genre,
      cast: '',
      director: 'Blender Foundation',
      releasedate: movie.releasedate,
      rating: 7.5,
      duration: movie.duration,
      youtube_trailer: '',
      added: now,
    });
  }

  const seriesCategory = addCategory('series', 'Demo Series');
  db.series.push({
    id: nextId('series'),
    name: 'Blender Shorts',
    category_id: seriesCategory,
    cover: IMAGES.durian,
    backdrop: IMAGES.durian,
    plot: 'Short clips from Blender Foundation open movies, arranged as a series for testing.',
    genre: 'Animation',
    cast: '',
    director: 'Blender Foundation',
    releaseDate: '2010-09-27',
    rating: 7,
    youtube_trailer: '',
    added: now,
    episodes: [
      ['Sintel Trailer', 'https://download.blender.org/durian/trailer/sintel_trailer-480p.mp4', '00:00:52', IMAGES.durian],
      ['Big Buck Bunny Clip', 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4', '00:00:10', IMAGES.peach],
    ].map(([title, source, duration, image], index) => ({
      id: nextId('episode'),
      season: 1,
      episode_num: index + 1,
      title,
      source,
      container_extension: 'mp4',
      movie_image: image,
      plot: '',
      duration,
      added: now,
    })),
  });
}

function seed(db, nextId) {
  const now = Math.floor(Date.now() / 1000);
  db.lines.push({
    id: nextId('line'),
    username: 'test',
    password: 'test',
    exp_date: now + 7 * DAY,
    max_connections: 1,
    status: 'Active',
    is_trial: true,
    notes: 'Demo test line',
    created_at: now,
  });
  seedContent(db, nextId);
}

module.exports = { seed, seedContent };
