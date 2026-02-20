import type { VideoItem, VideoMediaType } from "../types";

type SeedVideo = Omit<VideoItem, "mediaType" | "durationSeconds"> & {
  durationSeconds: number;
  mediaType?: VideoMediaType;
};

const seedVideos: SeedVideo[] = [
  {
    id: "tech-01",
    title: "Big Buck Bunny",
    durationSeconds: 634,
    category: "Tech",
    thumbnailUrl:
      "https://images.pexels.com/photos/1714208/pexels-photo-1714208.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
  },
  {
    id: "tech-02",
    title: "Technological Discussion",
    durationSeconds: 17,
    category: "Tech",
    thumbnailUrl:
      "https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2024/02/27/202134-917314709_large.mp4",
  },
  {
    id: "tech-03",
    title: "Robots in World",
    durationSeconds: 49,
    category: "Tech",
    thumbnailUrl:
      "https://images.pexels.com/photos/546819/pexels-photo-546819.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://cdn.pixabay.com/video/2024/08/13/226315_large.mp4",
  },
  {
    id: "tech-04",
    title: "Programming in a Mesh",
    durationSeconds: 54,
    category: "Tech",
    thumbnailUrl:
      "https://images.pexels.com/photos/2004161/pexels-photo-2004161.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2019/05/06/23355-334950213_large.mp4",
  },

  {
    id: "travel-01",
    title: "Bustling Life in Tokyo Streets",
    durationSeconds: 18,
    category: "Travel",
    thumbnailUrl:
      "https://images.pexels.com/photos/2506923/pexels-photo-2506923.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2020/07/13/44622-439940246_large.mp4",
  },
  {
    id: "travel-02",
    title: "Mountains in Iceland",
    durationSeconds: 7,
    category: "Travel",
    thumbnailUrl:
      "https://images.pexels.com/photos/1659438/pexels-photo-1659438.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://cdn.pixabay.com/video/2025/08/08/296270_large.mp4",
  },
  {
    id: "travel-03",
    title: "Hidden Gems of the Amalfi Coast",
    durationSeconds: 8,
    category: "Travel",
    thumbnailUrl:
      "https://images.pexels.com/photos/2440061/pexels-photo-2440061.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://videos.pexels.com/video-files/1093662/1093662-hd_1920_1080_30fps.mp4",
  },
  {
    id: "travel-04",
    title: "Solo Backpacking New Zealand",
    durationSeconds: 33,
    category: "Travel",
    thumbnailUrl:
      "https://images.pexels.com/photos/1687845/pexels-photo-1687845.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://videos.pexels.com/video-files/3571264/3571264-uhd_2560_1440_30fps.mp4",
  },
  {
    id: "food-01",
    title: "Tears Of Steel",
    durationSeconds: 733,
    category: "Food",
    thumbnailUrl:
      "https://images.pexels.com/photos/958545/pexels-photo-958545.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
  },
  {
    id: "food-02",
    title: "Mastering 3 Quick Pasta Sauces",
    durationSeconds: 11,
    category: "Food",
    thumbnailUrl:
      "https://images.pexels.com/photos/1437267/pexels-photo-1437267.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://cdn.pixabay.com/video/2025/01/02/250276_large.mp4",
  },
  {
    id: "food-03",
    title: "Homemade Ramen in 30 Minutes",
    durationSeconds: 5,
    category: "Food",
    thumbnailUrl:
      "https://images.pexels.com/photos/884600/pexels-photo-884600.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://cdn.pixabay.com/video/2025/09/13/303831_large.mp4",
  },
  {
    id: "music-01",
    title: "Live Session: Neon City Beats",
    durationSeconds: 19,
    category: "Music",
    thumbnailUrl:
      "https://images.pexels.com/photos/1763075/pexels-photo-1763075.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2015/12/11/1630-148614385_large.mp4",
  },
  {
    id: "music-02",
    title: "How I Mix Vocals from Scratch",
    durationSeconds: 15,
    category: "Music",
    thumbnailUrl:
      "https://images.pexels.com/photos/210922/pexels-photo-210922.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl: "https://cdn.pixabay.com/video/2024/10/29/238854_large.mp4",
  },
  {
    id: "music-03",
    title: "Building a Pedalboard on a Budget",
    durationSeconds: 25,
    category: "Music",
    thumbnailUrl:
      "https://images.pexels.com/photos/164737/pexels-photo-164737.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2022/10/12/134486-759714562_large.mp4",
  },
  {
    id: "science-01",
    title: "How Black Holes Actually Work",
    durationSeconds: 10,
    category: "Science",
    thumbnailUrl:
      "https://images.pexels.com/photos/956981/milky-way-starry-sky-night-sky-star-956981.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2022/11/27/140733-775596128_large.mp4",
  },
  {
    id: "science-02",
    title: "Chemistry of Everyday Cooking",
    durationSeconds: 9,
    category: "Science",
    thumbnailUrl:
      "https://images.pexels.com/photos/2280571/pexels-photo-2280571.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://videos.pexels.com/video-files/5752729/5752729-uhd_2560_1440_30fps.mp4",
  },
  {
    id: "science-03",
    title: "The Physics of Skateboarding",
    durationSeconds: 9,
    category: "Science",
    thumbnailUrl:
      "https://images.pexels.com/photos/3825527/pexels-photo-3825527.jpeg?auto=compress&cs=tinysrgb&w=1200",
    videoUrl:
      "https://cdn.pixabay.com/video/2020/05/02/37845-415200790_large.mp4",
  },
  {
    id: "science-04",
    title: "The Elephant Dreams",
    durationSeconds: 37,
    category: "Science",
    thumbnailUrl:
      "https://studio.blender.org/files/cache/14/18/14187e8a59454bce2ec7bcbf1ab48190.jpg",
    videoUrl:
      "https://thepaciellogroup.github.io/AT-browser-tests/video/ElephantsDream.mp4",
  },
];

export const videos: VideoItem[] = seedVideos.map((video) => ({
  ...video,
  durationSeconds: video.durationSeconds ?? null,
  mediaType: video.mediaType ?? "VIDEO",
  viewsLabel: `${Math.max(42, Math.floor(Math.random() * 950))}K views`,
  uploadedLabel: `${Math.max(1, Math.floor(Math.random() * 11))} days ago`,
}));
