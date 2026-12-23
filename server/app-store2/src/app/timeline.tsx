import { Launch } from '../wopi';
import { Timeline } from '../timeline/Timeline';

export default function TimelineRoute() {
  return <Launch>{() => <Timeline />}</Launch>;
}
