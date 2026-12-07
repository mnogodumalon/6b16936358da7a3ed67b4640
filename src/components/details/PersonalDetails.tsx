import type { Personal, Entnahmen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface PersonalDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Personal;
  /** 1:N „Entnahmen" (person): VOLLE Liste — der Block filtert auf diesen Record. */
  entnahmenList: Entnahmen[];
  /** Zeilen-Klick → overlay.push auf das Entnahmen-Detail (nie der Edit-Dialog). */
  onOpenEntnahmen: (record: Entnahmen) => void;
  /** Kontextuelles „+": öffnet den Entnahmen-Dialog mit diesem Record vorgesetzt. */
  onAddEntnahmen?: () => void;
}

export function PersonalDetails({
  record,
  entnahmenList,
  onOpenEntnahmen,
  onAddEntnahmen,
}: PersonalDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('personal', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('personal', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('personal', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('personal', 'berufsgruppe')} value={record.fields.berufsgruppe} format="pill" />
        <RecordField label={fieldLabel('personal', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('personal', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('personal', 'aktiv')} value={record.fields.aktiv} format="bool" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('entnahmen')}
        items={entnahmenList.filter(r => extractRecordId(r.fields.person) === record.record_id)}
        map={r => ({ name: displayNameOf('entnahmen', r.fields as Record<string, unknown>) || appLabel('entnahmen'), meta: displayPart(r.fields.entnahmezeitpunkt) })}
        onOpen={onOpenEntnahmen}
        onAdd={onAddEntnahmen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.PERSONAL} recordId={record.record_id} readOnly={!perms.canWrite('personal')} />
    </>
  );
}
