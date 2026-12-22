import type {User} from '@plaatfm/core/client/rest/types';
import AdwActionRow from '@plaatfm/ui/AdwActionRow';
import AdwAvatar from '@plaatfm/ui/AdwAvatar';
import {getUserPhotoSource} from '@plaatfm/core/client/useWebdavSource';
import {useServerUrl} from '@plaatfm/core/context/server';

/** Groups/SideBar/MembersRoleSection.vue: one AdwActionRow per member. */
export default function MembersRoleSection({members}: {members: User[]}) {
    const serverUrl = useServerUrl();
    const photo = (userId: string) => getUserPhotoSource(serverUrl, userId);
    return (
        <>
            {members.map((member) => (
                <AdwActionRow
                    key={member.id}
                    testID={member.displayName}
                    title={member.displayName}
                    subtitle={member.mail}
                    prefix={
                        <AdwAvatar
                            name={member.displayName}
                            size={30}
                            source={member.id ? photo(member.id) : undefined}
                        />
                    }
                />
            ))}
        </>
    );
}
