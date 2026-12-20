import type { User } from "@/api/rest/types";
import AdwAvatar from "@/components/adw/AdwAvatar";
import GtkBox from "@/components/adw/GtkBox";
import GtkLabel from "@/components/adw/GtkLabel";

/** UserInfoBox.vue. */
export default function UserInfoBox({ user }: { user: User }) {
  return (
    <GtkBox className="mb-6 items-center">
      <AdwAvatar name={user.displayName} size={80} />
      <GtkLabel className="mt-4">{user.onPremisesSamAccountName}</GtkLabel>
      <GtkLabel className="">{user.displayName}</GtkLabel>
    </GtkBox>
  );
}
