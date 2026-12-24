import { Launch } from '../wopi';
import { Todos } from '../todo/Todos';

export default function Todo() {
  return <Launch>{() => <Todos />}</Launch>;
}
