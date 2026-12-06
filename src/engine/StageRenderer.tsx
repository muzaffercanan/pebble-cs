import type { StageScene } from './types';
import { ArrayStage } from './stages/ArrayStage';
import { GraphStage } from './stages/GraphStage';
import { GridStage } from './stages/GridStage';
import { LaneStage } from './stages/LaneStage';
import { TreeStage } from './stages/TreeStage';

interface StageRendererProps {
  scene: StageScene;
}

export function StageRenderer({ scene }: StageRendererProps) {
  switch (scene.kind) {
    case 'array':
      return <ArrayStage scene={scene} />;
    case 'lane':
      return <LaneStage scene={scene} />;
    case 'graph':
      return <GraphStage scene={scene} />;
    case 'grid':
      return <GridStage scene={scene} />;
    case 'tree':
      return <TreeStage scene={scene} />;
  }
}
