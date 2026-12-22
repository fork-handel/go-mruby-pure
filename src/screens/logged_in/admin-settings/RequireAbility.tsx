import {withDatabase, withObservables} from '@nozbe/watermelondb/react';
import {Redirect} from 'expo-router';

import {observeMyAbilityRules, type MyAbilityRules} from '@plaatfm/core/queries/servers/role';

import type {AbilityAction, AbilitySubject} from '@plaatfm/core/store/abilities_store';
import type {Database} from '@nozbe/watermelondb';
import type {ReactNode} from 'react';

type WithDatabaseArgs = {database: Database} & OuterProps;

type OuterProps = {action: AbilityAction; subject: AbilitySubject; children: ReactNode};

type Props = {
    action: AbilityAction;
    subject: AbilitySubject;
    children: ReactNode;
    ability: MyAbilityRules;
};

function RequireAbilityView({action, subject, children, ability}: Props) {
    if (!ability.loaded) return null;
    if (!ability.rules.includes(`${action}:${subject}`)) return <Redirect href='/' />;
    return <>{children}</>;
}

const enhanced = withObservables([], ({database}: WithDatabaseArgs) => ({
    ability: observeMyAbilityRules(database),
}));

export default withDatabase(enhanced(RequireAbilityView));
