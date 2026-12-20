import {Redirect, useLocalSearchParams} from 'expo-router';

/** Signed in, no route given: land on the personal space, as web does. */
export default function AppIndex() {
    const params = useLocalSearchParams();
    return <Redirect href={{pathname: '/files/spaces/personal', params}} />;
}
