// The launch video. Drop the files into web/public/video/ with these names and the site picks them up:
//   launch-16x9.mp4   (landscape, shown on the home page)
//   launch-9x16.mp4   (portrait, optional, opened on phones)
//   launch-poster.jpg (optional still frame)
// Or set `youtube` to a YouTube video id to embed that instead. Until one of these exists the video blocks stay hidden.
import { useEffect, useState } from "react";

export const LAUNCH_VIDEO = {
  title: "SelfGraph Finance in 50 seconds",
  youtube: "",
  src: "/video/launch-16x9.mp4",
  portrait: "/video/launch-9x16.mp4",
  poster: "/video/launch-poster.jpg",
};

const probe = (url) =>
  fetch(url, { method: "HEAD" })
    .then((r) => r.ok && /^(video|image)\//.test(r.headers.get("content-type") || ""))
    .catch(() => false);

let found = null;
export function findLaunchVideo() {
  if (found) return found;
  const v = LAUNCH_VIDEO;
  if (v.youtube) return (found = Promise.resolve({ ...v }));
  found = Promise.all([probe(v.src), probe(v.portrait), probe(v.poster)]).then(([land, port, poster]) => {
    if (!land && !port) return null;
    return { ...v, src: land ? v.src : v.portrait, portrait: port ? v.portrait : null, poster: poster ? v.poster : null, onlyPortrait: !land };
  });
  return found;
}

export function useLaunchVideo() {
  const [video, setVideo] = useState(null);
  useEffect(() => { let live = true; findLaunchVideo().then((v) => live && setVideo(v)); return () => { live = false; }; }, []);
  return video;
}
