import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowLeftToLineIcon,
  ArrowRightIcon,
  ArrowRightToLineIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  CirclePlusIcon,
  GripHorizontalIcon,
  GripVerticalIcon,
  PinOffIcon,
  PlusIcon,
  Settings2Icon,
  type LucideProps,
} from "lucide-react"

const ICONS = {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowLeftToLineIcon,
  ArrowRightIcon,
  ArrowRightToLineIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  CirclePlusIcon,
  GripHorizontalIcon,
  GripVerticalIcon,
  PinOffIcon,
  PlusIcon,
  Settings2Icon,
}

type Props = LucideProps & {
  lucide: keyof typeof ICONS
  tabler?: string
  hugeicons?: string
  phosphor?: string
  remixicon?: string
}

export function IconPlaceholder({
  lucide,
  tabler: _tabler,
  hugeicons: _hugeicons,
  phosphor: _phosphor,
  remixicon: _remixicon,
  ...props
}: Props) {
  const Icon = ICONS[lucide]
  return Icon ? <Icon {...props} /> : null
}
