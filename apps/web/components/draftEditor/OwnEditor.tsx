import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { EditorProps } from "./CampaignEditor";
import { EditNotes } from "./EditNotes";
import { EditorActions } from "./EditorActions";
import { EditorForm } from "./EditorForm";
import { OwnFields } from "./OwnFields";
import { useOwnEditor } from "./useOwnEditor";

/**
 * The editor of an approved own shelter: the automatic save and Send keep the text in the API (B-22, B-66). The language
 * hint gives the saved language of the campaign, or the page language, which the first save keeps.
 */
export function OwnEditor(props: EditorProps) {
  const { campaign, errors, showErrors } = props;
  const page = useLocale() as Locale;
  const { text, auto, ai, locked, send, fields } = useOwnEditor(props);
  const shown = { ...campaign, photo: fields.photo.shown ?? (fields.id ? undefined : campaign.photo) };
  const form = { text, ai, errors, status: auto.status, disabled: locked, language: campaign.locale ?? page, place: fields.place };
  return (
    <>
      <EditNotes source={ai.source} campaign={campaign} />
      <EditorForm campaign={shown} {...form}>
        <OwnFields {...fields} />
        <EditorActions parts={text.parts} showErrors={showErrors} auto={auto} onSend={send.send} disabled={fields.disabled} />
      </EditorForm>
    </>
  );
}
