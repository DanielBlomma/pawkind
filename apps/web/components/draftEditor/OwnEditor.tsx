import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { EditorProps } from "./CampaignEditor";
import { EditNotes } from "./EditNotes";
import { EditorActions } from "./EditorActions";
import { EditorForm } from "./EditorForm";
import { OwnFields } from "./OwnFields";
import { useOwnEditor } from "./useOwnEditor";

/**
 * The editor of an approved own shelter: Save and Send keep the text in the API (B-22, B-66). The language hint gives the
 * saved language of the campaign, or the page language, which the first save keeps.
 */
export function OwnEditor(props: EditorProps) {
  const { campaign, errors, showErrors, onBack } = props;
  const page = useLocale() as Locale;
  const { text, source, disabled, save, fields } = useOwnEditor(props);
  const { api, photo, place } = fields;
  const shown = { ...campaign, photo: photo.path };
  return (
    <>
      <EditNotes source={source} campaign={campaign} />
      <EditorForm campaign={shown} text={text} errors={errors} disabled={disabled} language={campaign.locale ?? page} place={place}>
        <OwnFields {...fields} />
        <EditorActions
          parts={text.parts}
          showErrors={showErrors}
          onSend={api.send}
          onSave={save}
          // The facts of a campaign in the API cannot change, and a second one would be a double (B-179).
          onBack={api.id ? undefined : onBack}
          disabled={disabled}
        />
      </EditorForm>
    </>
  );
}
