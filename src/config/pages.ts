/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "entnahme-erfassen": {
    "slug": "entnahme-erfassen",
    "shape": "entry",
    "frame": {
      "link": {
        "name": "artikel",
        "entity": "lagerartikel",
        "labelField": "bezeichnung"
      }
    },
    "sources": [
      {
        "role": "subject",
        "entity": "personal",
        "parentRef": null,
        "mode": "all",
        "conditions": [
          {
            "field": "aktiv",
            "value": true
          }
        ],
        "maxRecords": null,
        "title": "nachname",
        "body": [
          "vorname",
          "berufsgruppe"
        ],
        "scopedByDoor": false
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "entnahmen",
        "fields": [
          {
            "key": "menge",
            "required": true
          },
          {
            "key": "bemerkung",
            "required": false
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": {
          "field": "artikel",
          "preset": true
        },
        "shownRef": "person"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "person",
        "source": "personal"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "personal": [
        "aktiv"
      ]
    },
    "choices": []
  }
};
