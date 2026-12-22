import type {IconName} from '@plaatfm/ui/GtkImage';

export type AppTopBarAction = {id: string; label: string; icon: IconName; onPress: () => void};
