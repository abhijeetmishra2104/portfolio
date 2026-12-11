import { World } from '../World';
import type { Quality } from '../../lib/tier';
export function StageWorld(_props: { quality: Quality }) {
  return (
    <World id="stage" background="#05060a">
      <ambientLight intensity={1} />
    </World>
  );
}
