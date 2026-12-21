import GtkBox from '@plaatfm/ui/GtkBox';
import {radio} from '@plaatfm/ui/gtk';

export default function GtkRadio({checked = false}: {checked?: boolean}) {
    const styles = radio();
    return (
        <GtkBox data-checked={checked} className={styles.root()}>
            {checked ? <GtkBox className={styles.dot()} /> : null}
        </GtkBox>
    );
}
