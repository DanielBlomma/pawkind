import { useDashboard } from "../DashboardContext";
import { OwnErrorMessage } from "./OwnErrorMessage";
import { PhotoField } from "./PhotoField";
import { PlaceField } from "./PlaceField";
import type { OwnPhoto } from "./useOwnPhoto";
import type { OwnSend } from "./useOwnSend";

/** id: the campaign in the API, or none for a draft of the tab. */
type Props = { id?: string; send: OwnSend; photo: OwnPhoto; place: string; setPlace: (place: string) => void; disabled: boolean };

/**
 * What an API campaign can need before the buttons: the error of the last send, the place select when the shelter
 * has no place, and the photo field when the campaign has no photo (#2215, B-66).
 */
export function OwnFields({ id, send, photo, place, setPlace, disabled }: Props) {
  const { shelter } = useDashboard();
  return (
    <>
      {send.error && <OwnErrorMessage error={send.error} missing={send.missing} />}
      {!shelter.location && !send.placed && <PlaceField value={place} onChange={setPlace} disabled={disabled} />}
      {!photo.path && (!photo.shown || photo.error) && id && <PhotoField photo={photo} campaignId={id} disabled={disabled} />}
    </>
  );
}
