// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

// Ported from mattermost-mobile's `types/screens/navigation.ts`: the id union
// is derived from the registry, so a screen that is not declared in
// `src/constants/screens.ts` cannot be passed to the navigation adapter.
import type Screens from '@plaatfm/core/constants/screens';

type ScreenKeys = keyof typeof Screens;
export type AvailableScreens = (typeof Screens)[ScreenKeys];
