import {Redirect, useLocalSearchParams} from 'expo-router';

import {Screens} from '@plaatfm/core/constants';

export default function LoggedOutIndex() {
    const params = useLocalSearchParams();
    return <Redirect href={{pathname: `/(logged_out)/${Screens.CHOOSER}`, params}} />;
}
