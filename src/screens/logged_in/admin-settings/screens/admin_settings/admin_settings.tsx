import {Redirect} from 'expo-router';

import type {MyAbilityRules} from '@plaatfm/core/queries/servers/role';

type Props = {
    ability: MyAbilityRules;
};

const VIEWS = [
    ['read-all:Setting', '/admin-settings/general'],
    ['read-all:Account', '/admin-settings/users'],
    ['read-all:Group', '/admin-settings/groups'],
    ['read-all:Drive', '/admin-settings/spaces'],
] as const;

export default function AdminSettingsIndex({ability}: Props) {
    if (!ability.loaded) return null;
    const view = VIEWS.find(([rule]) => ability.rules.includes(rule));
    return <Redirect href={view?.[1] ?? '/'} />;
}
