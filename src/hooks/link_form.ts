import {useFormState, isValid} from '@/hooks/form_state';
import type {CreateLinkValues} from '@/screens/logged_in/modals/CreateLinkModal';
import type {LinkCreateOptions} from '@/screens/logged_in/files/sidebar/links/CreateLinkFlow';
import {validateDate} from '@/utils/validation/date';

import type {LinkType} from '@plaatfm/core/client/rest/types';

/** The container state of the share-link dialog: its values, and what they mean as link options. */
export function useLinkForm() {
    const {values, errors, set, setErrors} = useFormState<CreateLinkValues>({type: 'view', password: '', expiry: ''});

    /** Validates on submit; true when the values are fine. */
    const check = () => {
        const next = {expiry: values.expiry ? validateDate(values.expiry) : undefined};
        setErrors(next);
        return isValid(next);
    };

    const options = (): LinkCreateOptions => ({
        type: values.type as LinkType,
        password: values.password.trim() || undefined,
        expirationDateTime: values.expiry ? new Date(`${values.expiry}T00:00:00`).toISOString() : undefined,
    });

    return {values, errors, set, check, options};
}
