/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <EntnahmeErfassenQr recordId={<id of the lagerartikel record>} size="34vh" />   → #/public/entnahme-erfassen?…=<that record>
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „entnahme-erfassen“ for ONE lagerartikel record — Servicemitarbeiter scannen den QR-Code am Lagerort. Die Seite öffnet sofort die Entnahmemaske für genau diesen Artikel. Sie geben die Menge ein, wählen ihren Na */
export function EntnahmeErfassenQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="lagerartikel" recordId={recordId} page="entnahme-erfassen" {...qr} />;
}
export function useEntnahmeErfassenLink(recordId: string | null | undefined) {
  return usePublicPageLink('lagerartikel', recordId, 'entnahme-erfassen');
}
