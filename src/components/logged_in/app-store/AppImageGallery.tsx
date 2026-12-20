/** Port of web-app-app-store/src/components/AppImageGallery.vue. */
import AdwStatusPage from '@/components/adw/AdwStatusPage';
import {useState} from 'react';
import GtkPicture from '@/components/adw/GtkPicture';
import type {App} from '@/components/logged_in/app-store/types';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

const BADGE_CLASSES: Record<NonNullable<App['badge']>['color'] & string, string> = {
    primary: '',
    success: '',
    danger: '',
};

export default function AppImageGallery({app, showPagination = false}: {app: App; showPagination?: boolean}) {
    const images = [app.coverImage, ...app.screenshots].filter((image): image is NonNullable<typeof image> =>
        Boolean(image),
    );
    const [currentIndex, setCurrentIndex] = useState(0);
    const currentImage = images[currentIndex];
    const hasPagination = showPagination && images.length > 1;

    const badgeClass = app.badge ? BADGE_CLASSES[app.badge.color ?? 'primary'] : '';

    return (
        <GtkBox className='relative'>
            {app.badge ? (
                <GtkBox className={`absolute right-0 top-2 z-10 rounded px-2 py-0.5 ${badgeClass}`}>
                    <GtkLabel className=''>{app.badge.label}</GtkLabel>
                </GtkBox>
            ) : null}

            {currentImage?.url ? (
                <GtkPicture source={{uri: currentImage.url}} className='aspect-[3/2] w-full' resizeMode='cover' />
            ) : (
                <GtkBox className='aspect-[3/2] w-full'>
                    <AdwStatusPage icon='image' compact title='No image' />
                </GtkBox>
            )}

            {hasPagination ? (
                <GtkBox className='absolute bottom-0 w-full flex-row items-center justify-center py-2'>
                    <GtkButton
                        accessibilityLabel='Previous image'
                        className='p-1'
                        onPress={() => setCurrentIndex((index) => (index - 1 + images.length) % images.length)}
                    >
                        <GtkLabel className=''>{'<'}</GtkLabel>
                    </GtkButton>
                    {images.map((_, index) => (
                        <GtkButton
                            key={`gallery-page-${index}`}
                            accessibilityLabel={`Show image ${index + 1}`}
                            className='p-2'
                            onPress={() => setCurrentIndex(index)}
                        >
                            <GtkBox className={`size-2 rounded-full ${index === currentIndex ? '' : ''}`} />
                        </GtkButton>
                    ))}
                    <GtkButton
                        accessibilityLabel='Next image'
                        className='p-1'
                        onPress={() => setCurrentIndex((index) => (index + 1) % images.length)}
                    >
                        <GtkLabel className=''>{'>'}</GtkLabel>
                    </GtkButton>
                </GtkBox>
            ) : null}
        </GtkBox>
    );
}
