import { useTranslations } from "next-intl";

const scenes = ["scene1", "scene2", "scene3", "scene4"] as const;
const now = "scene2";

/** The four demo scenes of Milo's story (#2777). The track above them is decoration: the list gives the order. */
export function StoryScenes() {
  const t = useTranslations("Discover");
  return (
    <>
      <div className="story-track" aria-hidden="true">
        <div className="story-track-line" />
        <div className="story-track-done" />
        <div className="story-track-dot story-track-dot--done" />
        <div className="story-track-dot story-track-dot--next" />
        <div className="story-track-dot story-track-dot--last" />
        <div className="story-track-now" />
        <div className="story-track-head" />
      </div>
      <ol className="story-scenes">
        {scenes.map((scene, index) => (
          <li key={scene} className={scene === now ? "story-scene--now" : index > 1 ? "story-scene--next" : undefined}>
            <p className="story-scene-meta">{t(`${scene}Meta`)}</p>
            <p className="story-scene-title">{t(`${scene}Title`)}</p>
            <p className="story-scene-text">{t(`${scene}Text`)}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
