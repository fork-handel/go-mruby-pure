import {useFormRequest} from '@/hooks/form_request';
import {useFormState} from '@/hooks/form_state';

/** The container state of a dialog with one entry: its value, its error, and the request it makes. */
export function useNameForm(initial: string, validate?: (name: string) => string | undefined) {
    const {values, errors, set, setErrors} = useFormState({name: initial});
    const request = useFormRequest();

    /** Validates on submit; true when the name is fine. */
    const check = () => {
        const found = validate?.(values.name);
        setErrors({name: found});
        return !found;
    };

    return {
        name: values.name,
        fieldError: errors.name,
        setFieldError: (message: string) => setErrors({name: message}),
        setName: (name: string) => set('name', name),
        canSave: values.name.trim() !== '',
        check,
        request,
    };
}
