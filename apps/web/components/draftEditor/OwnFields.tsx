import { useDashboard } from "../DashboardContext";
import { OwnErrorMessage } from "./OwnErrorMessage";
import { PhotoField } from "./PhotoField";
import { PlaceField } from "./PlaceField";
import type { OwnPhoto } from "./useOwnPhoto";
import type { OwnSave } from "./useOwnSave";

type Props = { api: OwnSave; photo: OwnPhoto; place: string; setPlace: (place: string) => void; disabled: boolean };

/**
 * What an API campaign can need before the buttons: the error of the last save or send, the place select when the shelter
 * has no place, and the photo field when the campaign has no photo (#2215, B-66).
 */
export function OwnFields({ api, photo, place, setPlace, disabled }: Props) {
  const { shelter } = useDashboard();
  return (
    <>
      {api.error && <OwnErrorMessage error={api.error} missing={api.missing} />}
      {!shelter.location && !api.placed && <PlaceField value={place} onChange={setPlace} disabled={disabled} />}
      {!photo.path && api.id && <PhotoField photo={photo} campaignId={api.id} disabled={disabled} />}
    </>
  );
}
