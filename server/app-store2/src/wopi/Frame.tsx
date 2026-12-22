import type { ReactNode } from 'react';
import { View } from 'react-native';
import AdwHeaderBar from '@plaatfm/ui/AdwHeaderBar';
import AdwToolbarView from '@plaatfm/ui/AdwToolbarView';
import AdwWindowTitle from '@plaatfm/ui/AdwWindowTitle';

import { ActionButton } from './ActionButton';
import { Notice } from './Notice';
import type { Store } from './types';
import type { Wopi } from './Wopi';

interface FrameProps {
  store: Store;
  wopi?: Wopi;
  status: string;
  ended: boolean;
  /** The app's own buttons, before Close. */
  actions?: ReactNode;
  children: ReactNode;
}

/** The bar every app has (name, status, the app's buttons, Close) around the app, which is the body. */
export function Frame({ store, wopi, status, ended, actions, children }: FrameProps) {
  if (ended) return <Notice title='Document closed' />;

  const handleOnClose = () => wopi?.uiClose();

  const renderHeader = () => (
    <AdwHeaderBar
      showBackButton={false}
      title={<AdwWindowTitle title={store.breadcrumbName || store.fileName} subtitle={status} />}
      end={
        <>
          {actions}
          <ActionButton label='Close' onPress={handleOnClose} />
        </>
      }
    />
  );

  return (
    <AdwToolbarView topBar={renderHeader()}>
      <View className='flex-1'>{children}</View>
    </AdwToolbarView>
  );
}
