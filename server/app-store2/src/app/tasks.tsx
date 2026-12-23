import { Launch } from '../wopi';
import { Tasks } from '../tasks/Tasks';

export default function TasksApp() {
  return <Launch>{(store) => <Tasks store={store} />}</Launch>;
}
