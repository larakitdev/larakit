import { useId, useState, type KeyboardEvent } from 'react';
import type { RelationResource, Resource } from './api';
import { useI18n, useT } from './i18n';
import { Icon } from './icons';
import { Table } from './table';

/** Builds the scoped API prefix for a parent record's relation manager. */
export function relationPrefix(
  parentResource: Pick<Resource, 'name'>,
  parentId: string,
  relation: Pick<RelationResource, 'name'>,
): string {
  return `/${parentResource.name}/${encodeURIComponent(parentId)}/relations/${encodeURIComponent(relation.name)}`;
}

/** Builds a scoped virtual Resource object for an embedded relation table. */
export function scopeRelationResource(
  rel: RelationResource,
  parentResource: Pick<Resource, 'name'>,
  parentId: string,
): RelationResource {
  return {
    ...rel,
    parentResource: rel.parentResource ?? parentResource.name,
    relation: rel.relation ?? rel.name,
    // Embedded relation managers always keep modals/drawers in-place without hash routing.
    pages: undefined,
    globalSearch: false,
    badge: false,
  };
}

/** Renders embedded relation manager panels/tabs below a record's infolist or form. */
export function RelationManagers({
  parentResource,
  parentId,
}: {
  parentResource: Resource;
  parentId: string;
}) {
  const t = useT();
  const { dir } = useI18n();
  const baseId = useId();
  const relations = parentResource.relations ?? [];
  const [activeIndex, setActiveIndex] = useState(0);

  if (!relations.length) return null;

  const currentIndex = Math.min(activeIndex, relations.length - 1);

  if (relations.length === 1) {
    const rel = relations[0];
    const prefix = relationPrefix(parentResource, parentId, rel);
    const scoped = scopeRelationResource(rel, parentResource, parentId);
    return (
      <section data-lk="relations" aria-label={rel.label || t('relations.title')} className="mt-8">
        <div data-lk="relation-panel" data-name={rel.name} className="surface overflow-hidden border shadow-sm">
          <Table
            key={prefix}
            resource={scoped}
            baseUrl={prefix}
            form="dialog"
            embedded
            flat
            title={rel.label}
            icon={rel.icon}
          />
        </div>
      </section>
    );
  }

  const moveTab = (e: KeyboardEvent, index: number) => {
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    const backward = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    const next =
      e.key === forward
        ? (index + 1) % relations.length
        : e.key === backward
          ? (index - 1 + relations.length) % relations.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? relations.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    setActiveIndex(next);
    document.getElementById(`${baseId}-rel-tab-${next}`)?.focus();
  };

  const activeRel = relations[currentIndex];
  const activePrefix = relationPrefix(parentResource, parentId, activeRel);
  const activeScoped = scopeRelationResource(activeRel, parentResource, parentId);

  return (
    <section data-lk="relations" aria-label={t('relations.title')} className="mt-8 space-y-4">
      <div
        data-lk="relations-tabs"
        role="tablist"
        aria-label={t('relations.tabs')}
        className="tabs flex gap-1 overflow-x-auto border-b"
      >
        {relations.map((rel, i) => {
          const selected = i === currentIndex;
          return (
            <button
              key={rel.name}
              id={`${baseId}-rel-tab-${i}`}
              type="button"
              role="tab"
              data-lk="relations-tab"
              data-name={rel.name}
              aria-selected={selected}
              aria-controls={`${baseId}-rel-panel-${i}`}
              tabIndex={selected ? 0 : -1}
              className="tab -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap"
              onClick={() => setActiveIndex(i)}
              onKeyDown={(e) => moveTab(e, i)}
            >
              {rel.icon && <Icon name={rel.icon} className="size-4 shrink-0" />}
              <span>{rel.label}</span>
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-rel-panel-${currentIndex}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-rel-tab-${currentIndex}`}
        data-lk="relation-panel"
        data-name={activeRel.name}
      >
        <Table
          key={activePrefix}
          resource={activeScoped}
          baseUrl={activePrefix}
          form="dialog"
          embedded
          hideTitle
        />
      </div>
    </section>
  );
}
