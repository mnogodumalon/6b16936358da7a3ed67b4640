import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconQrcode, IconPackage, IconPackageExport } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { Lagerartikel } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useClock, gruss, namen } from '@/lib/polish';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { countOf } from '@/config/plan';
import { Button } from '@/components/ui/button';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { RecordDoorLink } from '@/components/widgets/RecordDoorLink';
import { ChartWidget, type ChartRow } from '@/components/widgets/ChartWidget';

type StockState = 'unter' | 'knapp' | 'ok';
type Filter = 'all' | 'unter' | 'knapp';

function stockState(a: Lagerartikel): StockState {
  const min = a.fields.mindestbestand;
  const cur = a.fields.aktueller_bestand ?? 0;
  if (min == null || min <= 0) return 'ok';
  if (cur <= min) return 'unter';
  if (cur <= min * 1.25) return 'knapp';
  return 'ok';
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { personal, lagerartikel } = data;
  const crud = useEntityCrud(data);
  const enrichedEntnahmen = crud.enriched.entnahmen;
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');
  const [qrId, setQrId] = useState<string | null>(null);

  const rank = (s: StockState) => (s === 'unter' ? 0 : s === 'knapp' ? 1 : 2);
  const sorted = useMemo(
    () =>
      [...lagerartikel].sort(
        (a, b) =>
          rank(stockState(a)) - rank(stockState(b)) ||
          (a.fields.bezeichnung ?? '').localeCompare(b.fields.bezeichnung ?? ''),
      ),
    [lagerartikel],
  );
  const unter = sorted.filter(a => stockState(a) === 'unter');
  const knapp = sorted.filter(a => stockState(a) === 'knapp');
  const visible = filter === 'all' ? sorted : filter === 'unter' ? unter : knapp;

  const todayKey = format(clock, 'yyyy-MM-dd');
  const recent = useMemo(
    () =>
      [...enrichedEntnahmen].sort((a, b) =>
        (b.fields.entnahmezeitpunkt ?? b.createdat).localeCompare(a.fields.entnahmezeitpunkt ?? a.createdat),
      ),
    [enrichedEntnahmen],
  );
  const todayCount = recent.filter(e => (e.fields.entnahmezeitpunkt ?? '').slice(0, 10) === todayKey).length;

  const personSorted = useMemo(
    () =>
      [...personal].sort(
        (a, b) =>
          Number(b.fields.aktiv !== false) - Number(a.fields.aktiv !== false) ||
          (a.fields.nachname ?? '').localeCompare(b.fields.nachname ?? ''),
      ),
    [personal],
  );
  const aktiveCount = personal.filter(p => p.fields.aktiv !== false).length;

  const qrArticle = lagerartikel.find(a => a.record_id === qrId) ?? sorted[0];
  const unit = (a: Lagerartikel) => a.fields.einheit?.label ?? '';

  const chartRows = useMemo<ChartRow<Lagerartikel>[]>(
    () => lagerartikel.map(a => ({ id: `lagerartikel:${a.record_id}`, data: a })),
    [lagerartikel],
  );

  let context: string;
  if (unter.length > 0) {
    context = tx`Zum Nachbestellen: ${namen(unter.map(a => a.fields.bezeichnung ?? ''), 3)} — der Mindestbestand ist erreicht.`;
  } else if (knapp.length > 0) {
    context = tx`Bald knapp: ${namen(knapp.map(a => a.fields.bezeichnung ?? ''), 3)}.`;
  } else if (recent.length > 0) {
    context = tx`Alle Bestände sind ausreichend — zuletzt hat ${recent[0].personName} ${recent[0].artikelName} entnommen.`;
  } else {
    context = tx`Alle Bestände sind ausreichend — es gibt noch keine Entnahmen.`;
  }

  const card = 'rounded-[27px] bg-card px-6 py-5 shadow-lg overflow-hidden';
  const stateWord = (s: StockState) =>
    s === 'unter' ? (
      <span className="font-medium text-destructive">{tx('Unter Mindestbestand')}</span>
    ) : s === 'knapp' ? (
      <span className="font-medium text-amber-600">{tx('Wird knapp')}</span>
    ) : (
      <span className="text-muted-foreground">{tx('Ausreichend')}</span>
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold">{gruss(clock)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {crud.entnahmen.canWrite && (
            <Button variant="outline" onClick={() => crud.entnahmen.openCreate({ entnahmezeitpunkt: format(clock, "yyyy-MM-dd'T'HH:mm") })}>
              <IconPackageExport size={16} className="shrink-0" />
              {tx('Entnahme erfassen')}
            </Button>
          )}
          {crud.lagerartikel.canWrite && (
            <Button onClick={() => crud.lagerartikel.openCreate({})}>
              <IconPlus size={16} className="shrink-0" />
              {tx('Neuer Artikel')}
            </Button>
          )}
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Unter Mindestbestand')}
              value={unter.length}
              icon={<IconAlertTriangle size={18} className="text-muted-foreground" />}
              tone={unter.length > 0 ? 'destructive' : 'default'}
              onClick={() => setFilter(f => (f === 'unter' ? 'all' : 'unter'))}
              active={filter === 'unter'}
            />
            <StatStripItem
              title={tx('Wird knapp')}
              value={knapp.length}
              icon={<IconPackage size={18} className="text-muted-foreground" />}
              tone={knapp.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'knapp' ? 'all' : 'knapp'))}
              active={filter === 'knapp'}
            />
            <StatStripItem
              title={tx('Entnahmen heute')}
              value={todayCount}
              icon={<IconPackageExport size={18} className="text-muted-foreground" />}
            />
          </StatStrip>
        }
        primary={
          <div className={card}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {filter === 'unter' ? tx('Artikel unter Mindestbestand') : filter === 'knapp' ? tx('Artikel, die knapp werden') : tx('Bestand je Artikel')}
              </h2>
              <span className="text-xs text-muted-foreground">{countOf('lagerartikel', visible.length, appLabel('lagerartikel'))}</span>
            </div>
            {visible.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">{tx('Keine Artikel in dieser Ansicht.')}</p>
            ) : (
              <ul className="max-h-[560px] divide-y divide-border overflow-y-auto">
                {visible.map(a => {
                  const s = stockState(a);
                  const cur = a.fields.aktueller_bestand ?? 0;
                  const min = a.fields.mindestbestand ?? 0;
                  const pct = min > 0 ? Math.min(100, Math.round((cur / (min * 2)) * 100)) : 100;
                  return (
                    <li key={a.record_id} className="flex items-center gap-3 py-3">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => crud.lagerartikel.openDetail(a)}
                        onKeyDown={e => { if (e.key === 'Enter') crud.lagerartikel.openDetail(a); }}
                        className="min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                          <span className="min-w-0 truncate font-medium">{a.fields.bezeichnung}</span>
                          <span className="shrink-0 text-sm tabular-nums">
                            {cur} {unit(a)}
                            {min > 0 && <span className="text-muted-foreground"> / {tx('min.')} {min}</span>}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={s === 'unter' ? 'h-full bg-destructive' : s === 'knapp' ? 'h-full bg-amber-500' : 'h-full bg-emerald-500'}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-1 truncate text-xs">
                          {stateWord(s)}
                          <span className="text-muted-foreground"> · {a.fields.artikelnummer} · {a.fields.lagerort}</span>
                        </div>
                      </div>
                      <Button
                        variant={qrArticle?.record_id === a.record_id ? 'default' : 'outline'}
                        size="sm"
                        className="shrink-0"
                        onClick={() => setQrId(a.record_id)}
                        aria-label={tx('QR-Code anzeigen')}
                      >
                        <IconQrcode size={16} className="shrink-0" />
                        <span className="hidden sm:inline">{tx('QR')}</span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        }
        aside={
          <>
            <WorkList
              title={tx('Letzte Entnahmen')}
              icon={<IconPackageExport size={16} />}
              items={recent.slice(0, 8).map(e => {
                const art = lagerartikel.find(a => a.record_id === extractRecordId(e.fields.artikel));
                return {
                  id: e.record_id,
                  title: e.artikelName,
                  secondLine: (
                    <>
                      <span className="font-medium text-foreground">{e.fields.menge} {art ? unit(art) : ''}</span>
                      <span className="text-muted-foreground"> · {e.personName}{e.fields.entnahmezeitpunkt ? ` · ${formatDate(e.fields.entnahmezeitpunkt)}` : ''}</span>
                    </>
                  ),
                };
              })}
              onItemClick={id => { const r = recent.find(x => x.record_id === id); if (r) crud.entnahmen.openDetail(r); }}
              empty={{ text: tx('Noch keine Entnahmen — sie erscheinen, sobald jemand einen QR-Code scannt.') }}
              max={8}
            />
            <ChartWidget<Lagerartikel>
              title={tx('Artikel je Kategorie')}
              rows={chartRows}
              dimension={{ kind: 'category', accessor: r => r.data.fields.kategorie, label: tx('Kategorie') }}
            />
            <div className={card}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{tx('QR-Code zum Ausdrucken')}</h2>
              {qrArticle ? (
                <div className="space-y-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{qrArticle.fields.bezeichnung}</div>
                    <div className="truncate text-xs text-muted-foreground">{tx('Lagerort')}: {qrArticle.fields.lagerort}</div>
                  </div>
                  <RecordDoorLink page="entnahme-erfassen" recordId={qrArticle.record_id} qr />
                  <p className="text-xs text-muted-foreground">{tx('Wer den Code scannt, öffnet die Entnahmemaske genau für diesen Artikel.')}</p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{tx('Lege zuerst einen Artikel an.')}</p>
              )}
            </div>
            <WorkList
              title={appLabel('personal')}
              items={personSorted.map(p => ({
                id: p.record_id,
                title: `${p.fields.vorname ?? ''} ${p.fields.nachname ?? ''}`.trim(),
                secondLine: (
                  <>
                    <span className="text-muted-foreground">{p.fields.berufsgruppe?.label}</span>
                    {p.fields.aktiv === false && <span className="text-muted-foreground"> · {tx('inaktiv')}</span>}
                  </>
                ),
              }))}
              onItemClick={id => { const r = personal.find(x => x.record_id === id); if (r) crud.personal.openDetail(r); }}
              empty={{
                text: tx('Noch kein Personal angelegt.'),
                action: crud.personal.canWrite ? { label: tx('Person anlegen'), onClick: () => crud.personal.openCreate({ aktiv: true }) } : undefined,
              }}
              max={6}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
