import type { Entnahmen, Lagerartikel, Personal } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface EntnahmenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Entnahmen;
  /** N:1-Ziel „Lagerartikel": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  lagerartikelList: Lagerartikel[];
  /** Klick auf die Lagerartikel-Relation → overlay.push auf dessen Detail. */
  onOpenLagerartikel?: (record: Lagerartikel) => void;
  /** N:1-Ziel „Personal": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  personalList: Personal[];
  /** Klick auf die Personal-Relation → overlay.push auf dessen Detail. */
  onOpenPersonal?: (record: Personal) => void;
}

export function EntnahmenDetails({
  record,
  lagerartikelList,
  onOpenLagerartikel,
  personalList,
  onOpenPersonal,
}: EntnahmenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const artikelTarget = lagerartikelList.find(r => r.record_id === extractRecordId(record.fields.artikel));
  const personTarget = personalList.find(r => r.record_id === extractRecordId(record.fields.person));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('entnahmen', 'menge')} value={record.fields.menge} format="text" />
        <RecordField label={fieldLabel('entnahmen', 'entnahmezeitpunkt')} value={record.fields.entnahmezeitpunkt} format="datetime" />
        <RecordField label={fieldLabel('entnahmen', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('entnahmen', 'artikel')}
          name={artikelTarget ? (displayNameOf('lagerartikel', artikelTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[artikelTarget?.fields.artikelnummer, artikelTarget?.fields.lagerort].filter(Boolean).join(' · ') || undefined}
          onClick={artikelTarget && onOpenLagerartikel ? () => onOpenLagerartikel!(artikelTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('entnahmen', 'person')}
          name={personTarget ? (displayNameOf('personal', personTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[personTarget?.fields.email, personTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={personTarget && onOpenPersonal ? () => onOpenPersonal!(personTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ENTNAHMEN} recordId={record.record_id} readOnly={!perms.canWrite('entnahmen')} />
    </>
  );
}
