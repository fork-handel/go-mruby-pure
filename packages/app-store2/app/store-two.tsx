import AdwStatusPage from "@plaatfm/ui/AdwStatusPage";

import { Launch } from "@/lib/wopi";

export default function StoreTwo() {
  return (
    <Launch>
      {() => (
        <AdwStatusPage
          title="StoreTwo"
          description="A regular app (store-two)."
        />
      )}
    </Launch>
  );
}
