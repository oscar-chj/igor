import { Composition } from "remotion";
import { FPS, IgorDemo, TOTAL_FRAMES } from "./IgorDemo";

export const RemotionRoot = () => (
  <Composition id="IgorDemo" component={IgorDemo} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} />
);
