import { Composition, Still } from "remotion";
import { FPS, IgorDemo, TOTAL_FRAMES } from "./IgorDemo";
import { THUMB_H, THUMB_W, Thumbnail } from "./Thumbnail";

export const RemotionRoot = () => (
  <>
    <Composition id="IgorDemo" component={IgorDemo} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
    <Still id="Thumbnail" component={Thumbnail} width={THUMB_W} height={THUMB_H} />
  </>
);
