import {Redirect, useLocalSearchParams} from 'expo-router';

import {Screens} from '@/constants';

export default function LoggedOutIndex() {
    const params = useLocalSearchParams();
    return <Redirect href={{pathname: `/(logged_out)/${Screens.CHOOSER}`, params}} />;
}
