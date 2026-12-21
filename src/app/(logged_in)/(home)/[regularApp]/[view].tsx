/**
 * A regular app's own view as a path rather than a query, because that is what
 * the sidebar's active state can see: useNavItems compares usePathname(), which
 * drops the query, with startsWith -- so `/tasks?view=inbox` could never match
 * and no entry would ever highlight.
 *
 * Same screen as the app's root; useLocalSearchParams gives it `view` from here
 * and `regularApp` from the segment above.
 */
export {default} from '@/app/(logged_in)/(home)/[regularApp]/index';
