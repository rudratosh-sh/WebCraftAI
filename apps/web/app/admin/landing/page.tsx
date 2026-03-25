'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useToast } from '@/hooks/use-toast';

// ─── TYPES ────────────────────────────────────────────────────────────────────

interface LandingContent {
  id: number;
  locale: string;
  field: string;
  value: string;
}

interface LandingItem {
  id: number;
  locale: string;
  itemKey: string;
  sortOrder: number;
  isEnabled: boolean;
  data: Record<string, any>;
}

interface LandingSection {
  id: number;
  type: string;
  sortOrder: number;
  isEnabled: boolean;
  contents: LandingContent[];
  items: LandingItem[];
}

// ─── SECTION CONFIG ───────────────────────────────────────────────────────────

type FieldType = 'input' | 'textarea' | 'features-list';

interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  wide?: boolean; // spans full width in 2-col grid
}

interface SectionDef {
  label: string;
  icon: string;
  contentFields: FieldDef[];
  hasItems: boolean;
  itemLabel: string;
  itemFields: FieldDef[];
  itemDefaults: Record<string, any>;
}

const SECTION_CONFIG: Record<string, SectionDef> = {
  hero: {
    label: 'Hero Section',
    icon: 'view_headline',
    contentFields: [
      { key: 'headline', label: 'Hero Headline', type: 'input', placeholder: 'Build the future of the web with AI', wide: true },
      { key: 'subheadline', label: 'Sub-headline Description', type: 'textarea', placeholder: 'Describe your product...', wide: true },
      { key: 'primary_cta_label', label: 'Primary CTA Label', type: 'input', placeholder: 'Get Started Free' },
      { key: 'cta_link', label: 'CTA Link Destination', type: 'input', placeholder: '/register' },
    ],
    hasItems: false,
    itemLabel: '',
    itemFields: [],
    itemDefaults: {},
  },
  features: {
    label: 'Features',
    icon: 'apps',
    contentFields: [
      { key: 'headline', label: 'Section Headline', type: 'input', placeholder: 'Everything you need', wide: true },
      { key: 'subheadline', label: 'Section Subheadline', type: 'textarea', placeholder: 'Powerful features for modern teams...', wide: true },
    ],
    hasItems: true,
    itemLabel: 'Feature',
    itemFields: [
      { key: 'icon', label: 'Icon Name', type: 'input', placeholder: 'Zap' },
      { key: 'title', label: 'Title', type: 'input', placeholder: 'Lightning Fast' },
      { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe this feature...', wide: true },
    ],
    itemDefaults: { icon: '', title: '', description: '' },
  },
  pricing: {
    label: 'Pricing',
    icon: 'payments',
    contentFields: [
      { key: 'headline', label: 'Section Headline', type: 'input', placeholder: 'Simple, transparent pricing', wide: true },
      { key: 'subheadline', label: 'Section Subheadline', type: 'textarea', placeholder: 'No hidden fees...', wide: true },
    ],
    hasItems: true,
    itemLabel: 'Plan',
    itemFields: [
      { key: 'plan_name', label: 'Plan Name', type: 'input', placeholder: 'Pro' },
      { key: 'price', label: 'Price', type: 'input', placeholder: '29' },
      { key: 'period', label: 'Period', type: 'input', placeholder: '/month' },
      { key: 'cta_button_text', label: 'CTA Button Text', type: 'input', placeholder: 'Get started' },
      { key: 'features', label: 'Features (one per line)', type: 'features-list', placeholder: 'Unlimited projects', wide: true },
    ],
    itemDefaults: { plan_name: '', price: '', period: '/month', cta_button_text: 'Get started', features: [] },
  },
  testimonials: {
    label: 'Testimonials',
    icon: 'forum',
    contentFields: [
      { key: 'headline', label: 'Section Headline', type: 'input', placeholder: 'Loved by thousands', wide: true },
    ],
    hasItems: true,
    itemLabel: 'Testimonial',
    itemFields: [
      { key: 'reviewer_name', label: 'Reviewer Name', type: 'input', placeholder: 'Jane Smith' },
      { key: 'role', label: 'Role / Title', type: 'input', placeholder: 'CEO at Acme Inc.' },
      { key: 'reviewer_image_url', label: 'Image URL', type: 'input', placeholder: 'https://...', wide: true },
      { key: 'review_text', label: 'Review Text', type: 'textarea', placeholder: 'This product changed everything...', wide: true },
    ],
    itemDefaults: { reviewer_name: '', role: '', reviewer_image_url: '', review_text: '' },
  },
  faq: {
    label: 'FAQ',
    icon: 'quiz',
    contentFields: [
      { key: 'headline', label: 'Headline', type: 'input', placeholder: 'Frequently asked questions', wide: true },
    ],
    hasItems: true,
    itemLabel: 'FAQ Item',
    itemFields: [
      { key: 'question', label: 'Question', type: 'input', placeholder: 'How does billing work?', wide: true },
      { key: 'answer', label: 'Answer', type: 'textarea', placeholder: 'You are billed monthly...', wide: true },
    ],
    itemDefaults: { question: '', answer: '' },
  },
  cta: {
    label: 'CTA',
    icon: 'call_to_action',
    contentFields: [
      { key: 'headline', label: 'Headline', type: 'input', placeholder: 'Ready to get started?', wide: true },
      { key: 'subheadline', label: 'Subheadline', type: 'textarea', placeholder: 'Join thousands of teams...', wide: true },
      { key: 'cta_button_text', label: 'CTA Button Text', type: 'input', placeholder: 'Start for free' },
      { key: 'cta_link', label: 'CTA Link', type: 'input', placeholder: '/register' },
    ],
    hasItems: false,
    itemLabel: '',
    itemFields: [],
    itemDefaults: {},
  },
  stats: {
    label: 'Stats',
    icon: 'query_stats',
    contentFields: [
      { key: 'headline', label: 'Headline', type: 'input', placeholder: 'Trusted by the numbers', wide: true },
    ],
    hasItems: true,
    itemLabel: 'Stat',
    itemFields: [
      { key: 'value', label: 'Value', type: 'input', placeholder: '10,000+' },
      { key: 'label', label: 'Label', type: 'input', placeholder: 'Active Users' },
    ],
    itemDefaults: { value: '', label: '' },
  },
};

// ─── SHARED UI PRIMITIVES ─────────────────────────────────────────────────────

function SprintBadge({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-violet-100 text-violet-600">
      {label}
    </span>
  );
}

// Stitch-accurate: borderless input on surface-container-low bg
function StitchInput(props: React.InputHTMLAttributes<HTMLInputElement> & { large?: boolean }) {
  const { large, className = '', ...rest } = props;
  return (
    <input
      {...rest}
      className={`w-full ${large ? 'text-xl font-bold' : 'font-semibold'} p-4 bg-[var(--bg-surface-raised)] border-none rounded-xl focus:ring-4 focus:ring-violet-500/10 focus:bg-white transition-all outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] ${className}`}
    />
  );
}

function StitchTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      rows={props.rows ?? 4}
      className="w-full text-[var(--text-secondary)] leading-relaxed p-4 bg-[var(--bg-surface-raised)] border-none rounded-xl focus:ring-4 focus:ring-violet-500/10 focus:bg-white transition-all resize-none outline-none placeholder:text-[var(--text-tertiary)]"
    />
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-[11px] font-mono uppercase tracking-widest text-[var(--text-secondary)] mb-3 group-focus-within:text-violet-600 transition-colors">
      {children}
    </label>
  );
}

// ─── FEATURES-LIST EDITOR ─────────────────────────────────────────────────────

function FeaturesListEditor({ value, onChange, placeholder }: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const items = value.length > 0 ? value : [''];

  const update = (i: number, v: string) => {
    const next = [...items];
    next[i] = v;
    onChange(next);
  };

  const add = () => onChange([...items, '']);

  const remove = (i: number) => {
    const next = items.filter((_, idx) => idx !== i);
    onChange(next.length > 0 ? next : ['']);
  };

  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <StitchInput
            value={item}
            onChange={e => update(i, e.target.value)}
            placeholder={placeholder || 'Feature...'}
          />
          <button
            type="button"
            onClick={() => remove(i)}
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-tertiary)] hover:text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:text-violet-700 transition-colors mt-1 uppercase tracking-tight"
      >
        <span className="material-symbols-outlined text-sm">add_circle</span>
        Add feature
      </button>
    </div>
  );
}

// ─── ITEM EDITOR ──────────────────────────────────────────────────────────────

function ItemEditor({ item, fields, isSaving, onSave, onDelete }: {
  item: LandingItem;
  fields: FieldDef[];
  isSaving: boolean;
  onSave: (data: Record<string, any>) => void;
  onDelete: () => void;
}) {
  const [localData, setLocalData] = useState<Record<string, any>>({ ...item.data });
  const [dirty, setDirty] = useState(false);

  const set = (key: string, value: any) => {
    setLocalData(prev => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  return (
    <div className="p-6 bg-[var(--bg-surface-raised)] rounded-2xl border border-[var(--border-default)] space-y-4">
      <div className="flex justify-between items-start">
        <span className="text-[10px] font-mono text-[var(--text-tertiary)] uppercase tracking-widest">Item #{item.sortOrder + 1}</span>
        <button type="button" onClick={onDelete} className="text-[var(--text-tertiary)] hover:text-rose-500 transition-colors">
          <span className="material-symbols-outlined text-sm">delete</span>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4">
        {fields.map(field => (
          <div key={field.key} className={`group ${field.wide ? 'col-span-2' : ''}`}>
            <FieldLabel>{field.label}</FieldLabel>
            {field.type === 'features-list' ? (
              <FeaturesListEditor
                value={Array.isArray(localData[field.key]) ? localData[field.key] : []}
                onChange={v => set(field.key, v)}
                placeholder={field.placeholder}
              />
            ) : field.type === 'textarea' ? (
              <StitchTextarea
                value={localData[field.key] || ''}
                onChange={e => set(field.key, e.target.value)}
                placeholder={field.placeholder}
                rows={2}
              />
            ) : (
              <StitchInput
                value={localData[field.key] || ''}
                onChange={e => set(field.key, e.target.value)}
                placeholder={field.placeholder}
              />
            )}
          </div>
        ))}
      </div>
      {dirty && (
        <div className="flex justify-end pt-2 border-t border-[var(--border-default)]">
          <button
            type="button"
            onClick={() => { onSave(localData); setDirty(false); }}
            disabled={isSaving}
            className="px-4 py-1.5 bg-violet-600 text-white text-xs font-bold rounded-lg hover:bg-violet-700 disabled:opacity-60 flex items-center gap-1.5 transition-all"
          >
            {isSaving && <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Save
          </button>
        </div>
      )}
    </div>
  );
}

// ─── SECTION EDITOR (col-span-9 main area) ───────────────────────────────────

// ─── COLLAPSIBLE PANEL (right sidebar) ───────────────────────────────────────

function CollapsiblePanel({ title, badge, children, defaultOpen = true }: {
  title: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden opacity-60 pointer-events-none select-none">
      <button
        type="button"
        className="pointer-events-auto w-full flex items-center justify-between px-6 py-4 border-b border-slate-100"
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-mono uppercase tracking-widest text-[var(--text-tertiary)]">{title}</h3>
          {badge}
        </div>
        <span className={`material-symbols-outlined text-slate-400 text-base transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
          expand_more
        </span>
      </button>
      {open && <div className="p-6 space-y-4">{children}</div>}
    </div>
  );
}

// ─── SECTION EDITOR ───────────────────────────────────────────────────────────

function SectionEditor({ section, def, token, apiBase, onRefresh }: {
  section: LandingSection;
  def: SectionDef;
  token: string;
  apiBase: string;
  onRefresh: () => void;
}) {
  const { toast } = useToast();

  const buildContentState = useCallback(() => {
    const state: Record<string, string> = {};
    for (const field of def.contentFields) {
      const found = section.contents.find(c => c.locale === 'en' && c.field === field.key);
      state[field.key] = found?.value || '';
    }
    return state;
  }, [section.contents, def.contentFields]);

  const [content, setContent] = useState<Record<string, string>>(buildContentState);
  const [dirty, setDirty] = useState(false);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [isSavingItem, setIsSavingItem] = useState<Record<string, boolean>>({});
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItemData, setNewItemData] = useState<Record<string, any>>({ ...def.itemDefaults });

  useEffect(() => {
    setContent(buildContentState());
    setDirty(false);
  }, [buildContentState]);

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const setField = (key: string, value: string) => {
    setContent(prev => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const saveContent = async () => {
    setIsSavingContent(true);
    try {
      for (const [field, value] of Object.entries(content)) {
        const res = await fetch(`${apiBase}/api/v1/admin/landing/sections/${section.id}/content`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ locale: 'en', field, value }),
        });
        if (!res.ok) throw new Error(`Failed to save field: ${field}`);
      }
      toast({ title: 'Saved', description: `${def.label} content updated.` });
      setDirty(false);
      onRefresh();
    } catch (err) {
      toast({ title: 'Save failed', description: err instanceof Error ? err.message : 'Could not save content.' });
    } finally {
      setIsSavingContent(false);
    }
  };

  const discardContent = () => {
    setContent(buildContentState());
    setDirty(false);
  };

  const saveItem = async (itemKey: string, data: Record<string, any>) => {
    setIsSavingItem(prev => ({ ...prev, [itemKey]: true }));
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/landing/sections/${section.id}/items/${itemKey}`, {
        method: 'PUT', headers, body: JSON.stringify({ data }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Could not save item.');
      }
      toast({ title: 'Item saved' });
      onRefresh();
    } catch (err) {
      toast({ title: 'Failed', description: err instanceof Error ? err.message : 'Could not save item.' });
    } finally {
      setIsSavingItem(prev => ({ ...prev, [itemKey]: false }));
    }
  };

  const deleteItem = async (itemKey: string) => {
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/landing/sections/${section.id}/items/${itemKey}`, {
        method: 'DELETE', headers,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Could not delete item.');
      }
      toast({ title: 'Item deleted' });
      onRefresh();
    } catch (err) {
      toast({ title: 'Failed', description: err instanceof Error ? err.message : 'Could not delete item.' });
    }
  };

  const addItem = async () => {
    const itemKey = crypto.randomUUID();
    try {
      await fetch(`${apiBase}/api/v1/admin/landing/sections/${section.id}/items`, {
        method: 'POST', headers,
        body: JSON.stringify({ locale: 'en', itemKey, data: newItemData, sortOrder: section.items.length }),
      });
      toast({ title: `${def.itemLabel} added` });
      setNewItemData({ ...def.itemDefaults });
      setShowAddItem(false);
      onRefresh();
    } catch {
      toast({ title: 'Failed', description: `Could not add ${def.itemLabel.toLowerCase()}.` });
    }
  };

  return (
    <div className="space-y-6">
      {/* Editor header — stitch pattern */}
      <div className="flex items-end justify-between mb-2">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-violet-600 mb-1 block">Editor Mode</span>
          <h1 className="text-3xl font-black tracking-tight text-[var(--text-primary)]">{def.label}</h1>
        </div>
        <div className="flex gap-3">
          {dirty && (
            <button
              type="button"
              onClick={discardContent}
              className="px-5 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)] rounded-xl transition-all"
            >
              Discard Changes
            </button>
          )}
          <button
            type="button"
            onClick={saveContent}
            disabled={isSavingContent}
            className="px-5 py-2 text-sm font-bold bg-violet-600 text-white rounded-xl shadow-lg shadow-violet-600/20 hover:shadow-violet-600/40 active:scale-95 transition-all disabled:opacity-60 flex items-center gap-2"
          >
            {isSavingContent && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            Save Section
          </button>
        </div>
      </div>

      {/* col-span-8 content + col-span-4 right sidebar */}
      <div className="grid grid-cols-12 gap-6">

        {/* col-span-8: Marketing Content card */}
        <div className="col-span-8">
          {def.contentFields.length > 0 && (
            <div className="bg-white rounded-2xl p-8 shadow-sm">
              <h3 className="text-sm font-mono uppercase tracking-widest text-[var(--text-tertiary)] mb-8 border-b border-slate-100 pb-4">
                Marketing Content
              </h3>
              <div className="grid grid-cols-2 gap-6">
                {def.contentFields.map(field => (
                  <div key={field.key} className={`group ${field.wide ? 'col-span-2' : ''}`}>
                    <FieldLabel>{field.label}</FieldLabel>
                    {field.type === 'textarea' ? (
                      <StitchTextarea
                        value={content[field.key] || ''}
                        onChange={e => setField(field.key, e.target.value)}
                        placeholder={field.placeholder}
                      />
                    ) : (
                      <StitchInput
                        large={field.key === 'headline'}
                        value={content[field.key] || ''}
                        onChange={e => setField(field.key, e.target.value)}
                        placeholder={field.placeholder}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* col-span-4: Right sidebar — Sprint 5 panels (disabled) */}
        <div className="col-span-4 space-y-4">

          {/* Media Assets */}
          <CollapsiblePanel title="Media Assets" badge={<SprintBadge label="Sprint 5" />}>
            <div className="relative aspect-video bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center">
              <div className="flex flex-col items-center gap-1 text-slate-400">
                <span className="material-symbols-outlined text-2xl">cloud_upload</span>
                <span className="text-xs font-bold uppercase tracking-widest">Upload Image</span>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-slate-400 text-sm">image</span>
                <span className="text-xs font-medium text-slate-500">hero_visual.png</span>
              </div>
              <span className="material-symbols-outlined text-slate-300 text-sm">delete</span>
            </div>
            <div className="space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Image Alignment</label>
              <div className="grid grid-cols-3 gap-2">
                {['format_align_left', 'format_align_center', 'format_align_right'].map(icon => (
                  <div key={icon} className="p-2 border-2 border-slate-100 rounded-lg flex justify-center">
                    <span className="material-symbols-outlined text-slate-300 text-sm">{icon}</span>
                  </div>
                ))}
              </div>
            </div>
          </CollapsiblePanel>

          {/* Typography */}
          <CollapsiblePanel title="Typography" badge={<SprintBadge label="Sprint 5" />} defaultOpen={false}>
            <div className="grid grid-cols-2 gap-3">
              {[['Font Size', '64px'], ['Line Height', '1.2']].map(([lbl, val]) => (
                <div key={lbl} className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 uppercase font-medium">{lbl}</label>
                  <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">{val}</div>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 uppercase font-medium">Letter Spacing</label>
              <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">-0.01em</div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 uppercase font-medium">Font Weight</label>
              <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">Bold</div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 uppercase font-medium">Text Align</label>
              <div className="grid grid-cols-3 gap-2">
                {['format_align_left', 'format_align_center', 'format_align_right'].map(icon => (
                  <div key={icon} className="p-2 border-2 border-slate-100 rounded-lg flex justify-center">
                    <span className="material-symbols-outlined text-slate-300 text-sm">{icon}</span>
                  </div>
                ))}
              </div>
            </div>
          </CollapsiblePanel>

          {/* Background Settings */}
          <CollapsiblePanel title="Background Settings" badge={<SprintBadge label="Sprint 5" />} defaultOpen={false}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Overlay Opacity</span>
              <span className="font-mono text-xs text-slate-400">20%</span>
            </div>
            <div className="w-full h-1 bg-slate-100 rounded-full" />
            <div className="space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Theme Color</label>
              <div className="flex gap-2">
                {['bg-violet-600', 'bg-emerald-500', 'bg-rose-500', 'bg-slate-800', 'bg-amber-500'].map(c => (
                  <div key={c} className={`w-7 h-7 rounded-full ${c} opacity-50`} />
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Extended Colors</label>
              {['Text Color', 'Background', 'Accent'].map(lbl => (
                <div key={lbl} className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-slate-200" />
                  <div className="flex-1 text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">{lbl}</div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Spacing</label>
              <div className="grid grid-cols-2 gap-3">
                {['Padding Top', 'Padding Bottom', 'Margin Top', 'Margin Bottom'].map(lbl => (
                  <div key={lbl} className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase font-medium">{lbl}</label>
                    <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">0px</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Borders &amp; Effects</label>
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 uppercase font-medium">Border Radius</label>
                <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">24px</div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-400 uppercase font-medium">Shadow</label>
                <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">Medium</div>
              </div>
            </div>
          </CollapsiblePanel>

          {/* Button Settings */}
          <CollapsiblePanel title="Button Settings" badge={<SprintBadge label="Sprint 5" />} defaultOpen={false}>
            <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400">Button Colors</label>
            <div className="grid grid-cols-2 gap-3">
              {['Background', 'Text Color'].map(lbl => (
                <div key={lbl} className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 uppercase font-medium">{lbl}</label>
                  <div className="w-full h-10 rounded-lg bg-slate-100" />
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-slate-400 uppercase font-medium">Border Radius</label>
              <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">12px</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {['Padding H', 'Padding V'].map(lbl => (
                <div key={lbl} className="space-y-1.5">
                  <label className="text-[10px] text-slate-400 uppercase font-medium">{lbl}</label>
                  <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">24px</div>
                </div>
              ))}
            </div>
          </CollapsiblePanel>

          {/* Animation Effects */}
          <CollapsiblePanel title="Animation Effects" badge={<SprintBadge label="Sprint 5" />} defaultOpen={false}>
            {['Text Animation', 'Image Animation', 'Section Animation'].map(lbl => (
              <div key={lbl} className="space-y-1.5">
                <label className="text-[10px] text-slate-400 uppercase font-medium">{lbl}</label>
                <div className="w-full text-xs p-2.5 bg-slate-50 rounded-lg text-slate-400">None</div>
              </div>
            ))}
          </CollapsiblePanel>

        </div>
      </div>

      {/* Items management */}
      {def.hasItems && (
        <div className="bg-white rounded-2xl p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8 border-b border-slate-100 pb-4">
            <h3 className="text-sm font-mono uppercase tracking-widest text-[var(--text-tertiary)]">
              {def.itemLabel}s
              <span className="ml-2 text-[var(--text-tertiary)] normal-case font-sans font-normal">({section.items.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddItem(v => !v)}
              className="flex items-center gap-1.5 text-violet-600 hover:text-violet-700 font-bold text-sm transition-colors"
            >
              <span className="material-symbols-outlined text-xl">add_circle</span>
              Add {def.itemLabel}
            </button>
          </div>

          {/* Add item form */}
          {showAddItem && (
            <div className="mb-6 p-6 border-2 border-dashed border-violet-300 rounded-2xl bg-violet-50/30 space-y-4">
              <p className="text-[10px] font-mono text-violet-600 uppercase tracking-widest">New {def.itemLabel}</p>
              <div className="grid grid-cols-2 gap-4">
                {def.itemFields.map(field => (
                  <div key={field.key} className={`group ${field.wide ? 'col-span-2' : ''}`}>
                    <FieldLabel>{field.label}</FieldLabel>
                    {field.type === 'features-list' ? (
                      <FeaturesListEditor
                        value={Array.isArray(newItemData[field.key]) ? newItemData[field.key] : []}
                        onChange={v => setNewItemData(prev => ({ ...prev, [field.key]: v }))}
                        placeholder={field.placeholder}
                      />
                    ) : field.type === 'textarea' ? (
                      <StitchTextarea
                        value={newItemData[field.key] || ''}
                        onChange={e => setNewItemData(prev => ({ ...prev, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                        rows={2}
                      />
                    ) : (
                      <StitchInput
                        value={newItemData[field.key] || ''}
                        onChange={e => setNewItemData(prev => ({ ...prev, [field.key]: e.target.value }))}
                        placeholder={field.placeholder}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAddItem(false); setNewItemData({ ...def.itemDefaults }); }}
                  className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={addItem}
                  className="px-5 py-2 bg-violet-600 text-white text-sm font-bold rounded-xl hover:bg-violet-700 transition-all"
                >
                  Add {def.itemLabel}
                </button>
              </div>
            </div>
          )}

          {section.items.length === 0 && !showAddItem ? (
            <button
              type="button"
              onClick={() => setShowAddItem(true)}
              className="w-full py-8 border-2 border-dashed border-slate-200 rounded-2xl text-[var(--text-tertiary)] hover:border-violet-400 hover:text-violet-600 transition-all flex items-center justify-center gap-2 group"
            >
              <span className="material-symbols-outlined text-xl group-hover:scale-110 transition-transform">add_circle</span>
              <span className="font-bold text-sm uppercase tracking-tight">Add {def.itemLabel}</span>
            </button>
          ) : (
            <div className="space-y-4">
              {section.items
                .slice()
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map(item => (
                  <ItemEditor
                    key={item.itemKey}
                    item={item}
                    fields={def.itemFields}
                    isSaving={!!isSavingItem[item.itemKey]}
                    onSave={data => saveItem(item.itemKey, data)}
                    onDelete={() => deleteItem(item.itemKey)}
                  />
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── BLUEPRINT CONFIG ─────────────────────────────────────────────────────────

const BLUEPRINTS = [
  { type: 'hero',         icon: 'rocket_launch',  category: 'Modern Display',   name: 'Hero',         description: 'High-impact introductory section with primary CTA and visual focus.',          variants: 4 },
  { type: 'features',     icon: 'grid_view',       category: 'Grid Layout',      name: 'Features',     description: 'Highlight your key value propositions in an organised bento grid.',             variants: 6 },
  { type: 'pricing',      icon: 'credit_card',     category: 'Conversion Tool',  name: 'Pricing',      description: 'Tiered subscription plans with feature comparisons and monthly/yearly toggles.', variants: 3 },
  { type: 'testimonials', icon: 'forum',           category: 'Social Proof',     name: 'Testimonials', description: 'Customer success stories and brand endorsements with avatars and star ratings.',  variants: 5 },
  { type: 'faq',          icon: 'quiz',            category: 'Utility',          name: 'FAQ',          description: 'Clean collapsible accordion components to answer frequent user questions.',      variants: 2 },
  { type: 'stats',        icon: 'analytics',       category: 'Metrics',          name: 'Stats',        description: 'Showcase numerical growth, active user count, or high-performance metrics.',    variants: 4 },
];

// ─── ADD SECTION MODAL ────────────────────────────────────────────────────────

function AddSectionModal({ onClose, onAdd, existingTypes }: {
  onClose: () => void;
  onAdd: (type: string) => Promise<void>;
  existingTypes: string[];
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [visible, setVisible] = useState(false);

  // Trigger enter animation on mount
  useEffect(() => {
    const t = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(t);
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 280);
  };

  const handleAdd = async () => {
    if (!selected) return;
    setIsAdding(true);
    await onAdd(selected);
    setIsAdding(false);
  };

  return (
    <>
      <style>{`
        @keyframes flux {
          0%   { background-position: 100% 0%; }
          100% { background-position: -100% 0%; }
        }
        .ai-flux-bar {
          height: 2px;
          background: linear-gradient(90deg, #630ed4 0%, #d2bbff 50%, #630ed4 100%);
          background-size: 200% 100%;
          animation: flux 3s infinite linear;
        }
      `}</style>

      {/* Overlay */}
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center p-6"
        style={{
          backgroundColor: visible ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0)',
          backdropFilter: visible ? 'blur(4px)' : 'blur(0px)',
          transition: 'background-color 280ms ease, backdrop-filter 280ms ease',
        }}
        onClick={e => { if (e.target === e.currentTarget) handleClose(); }}
      >
        <div
          className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'scale(1) translateY(0)' : 'scale(0.95) translateY(16px)',
            transition: 'opacity 280ms ease, transform 280ms ease',
          }}
        >

          {/* Header */}
          <div className="px-10 py-7 border-b border-slate-100 flex items-center justify-between bg-white">
            <div>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">Add Section</h2>
              <p className="text-sm text-[var(--text-secondary)] font-mono uppercase tracking-widest mt-1">Select a blueprint to begin</p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="material-symbols-outlined p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
            >
              close
            </button>
          </div>

          {/* AI flux bar */}
          <div className="ai-flux-bar w-full" />

          {/* Blueprint grid */}
          <div className="flex-1 overflow-y-auto p-10 bg-slate-50/30">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {BLUEPRINTS.map(bp => {
                const isSelected = selected === bp.type;
                const alreadyExists = existingTypes.includes(bp.type);
                return (
                  <button
                    key={bp.type}
                    type="button"
                    onClick={() => !alreadyExists && setSelected(bp.type)}
                    disabled={alreadyExists}
                    className={`group relative flex flex-col text-left bg-white rounded-xl p-6 shadow-sm transition-all duration-300 border ${
                      alreadyExists
                        ? 'opacity-40 cursor-not-allowed border-slate-100'
                        : isSelected
                        ? 'border-violet-500 ring-2 ring-violet-500/20 hover:shadow-2xl hover:shadow-violet-500/10 hover:-translate-y-1.5'
                        : 'border-slate-100 hover:border-violet-200 hover:shadow-2xl hover:shadow-violet-500/10 hover:-translate-y-1.5'
                    }`}
                  >
                    <div className="w-full aspect-[4/3] rounded-lg bg-violet-50 mb-5 overflow-hidden flex items-center justify-center relative">
                      <span
                        className={`material-symbols-outlined transition-all duration-500 ${
                          isSelected ? 'text-violet-600 scale-110' : 'text-violet-300 group-hover:scale-110 group-hover:text-violet-600'
                        }`}
                        style={{ fontVariationSettings: "'FILL' 1", fontSize: '64px', lineHeight: 1 }}
                      >
                        {bp.icon}
                      </span>
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-5 h-5 bg-violet-600 rounded-full flex items-center justify-center">
                          <span className="material-symbols-outlined text-white text-xs">check</span>
                        </div>
                      )}
                      {alreadyExists && (
                        <div className="absolute top-2 right-2 px-2 py-0.5 bg-slate-200 rounded-full">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Added</span>
                        </div>
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-violet-600 font-bold uppercase tracking-widest mb-1.5">{bp.category}</span>
                    <h4 className="text-lg font-bold text-[var(--text-primary)] mb-2">{bp.name}</h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{bp.description}</p>
                    <div className="mt-auto pt-5 flex items-center justify-between">
                      <span className="text-[10px] font-mono text-slate-400 uppercase">{bp.variants} Variants</span>
                      {!alreadyExists && (
                        <span className={`material-symbols-outlined text-violet-600 transition-all ${
                          isSelected ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4 group-hover:opacity-100 group-hover:translate-x-0'
                        }`}>add_circle</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="px-10 py-6 bg-white border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-violet-600 text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">AI suggesting based on product niche</span>
            </div>
            <div className="flex gap-4">
              <button
                type="button"
                onClick={handleClose}
                className="px-8 py-2.5 text-[var(--text-secondary)] font-semibold hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAdd}
                disabled={!selected || isAdding}
                className="px-10 py-2.5 bg-violet-600 text-white font-bold rounded-xl shadow-lg shadow-violet-600/20 hover:bg-violet-700 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center gap-2"
              >
                {isAdding && <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Select Layout
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────

export default function AdminLandingPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const [sections, setSections] = useState<LandingSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const token = (session as any)?.user?.accessToken;
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '';

  const fetchSections = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/landing/sections`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      const list: LandingSection[] = data.data ?? [];
      setSections(list);
      if (list.length > 0 && !activeType) {
        const first = list.find(s => SECTION_CONFIG[s.type]) || list[0];
        setActiveType(first.type);
      }
    } catch {
      toast({ title: 'Failed to load sections', description: 'Could not fetch landing page data.' });
    } finally {
      setLoading(false);
    }
  }, [token, apiBase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (token) fetchSections();
  }, [token, fetchSections]);

  const addSection = async (type: string) => {
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/landing/sections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ type, sortOrder: sections.length }),
      });
      if (!res.ok) throw new Error();
      toast({ title: 'Section added', description: `${SECTION_CONFIG[type]?.label || type} section created.` });
      setShowAddModal(false);
      await fetchSections();
      setActiveType(type);
    } catch {
      toast({ title: 'Failed', description: 'Could not add section.' });
    }
  };

  const toggleSection = async (section: LandingSection) => {
    try {
      const res = await fetch(`${apiBase}/api/v1/admin/landing/sections/${section.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isEnabled: !section.isEnabled }),
      });
      if (!res.ok) throw new Error();
      fetchSections();
    } catch {
      toast({ title: 'Failed', description: 'Could not update section visibility.' });
    }
  };

  // Ordered: known types first in SECTION_CONFIG order, then unknowns
  const orderedSections = [
    ...Object.keys(SECTION_CONFIG)
      .map(type => sections.find(s => s.type === type))
      .filter(Boolean) as LandingSection[],
    ...sections.filter(s => !SECTION_CONFIG[s.type]),
  ];

  const filteredSections = searchQuery.trim()
    ? orderedSections.filter(s => {
        const label = SECTION_CONFIG[s.type]?.label || s.type;
        return label.toLowerCase().includes(searchQuery.toLowerCase());
      })
    : orderedSections;

  const activeSection = orderedSections.find(s => s.type === activeType);
  const activeDef = activeType ? SECTION_CONFIG[activeType] : null;

  // ── Loading skeleton ──
  if (loading) {
    return (
      <div className="flex min-h-screen">
        <div className="w-72 shrink-0 p-6 space-y-3">
          <div className="h-4 w-32 bg-[var(--bg-surface-raised)] rounded animate-pulse mb-6" />
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-14 bg-[var(--bg-surface-raised)] rounded-2xl animate-pulse" />
          ))}
        </div>
        <div className="flex-1 p-8 space-y-6">
          <div className="h-10 w-64 bg-[var(--bg-surface-raised)] rounded-lg animate-pulse" />
          <div className="h-64 bg-[var(--bg-surface-raised)] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">

      {/* ── LEFT SIDEBAR: Layout Sections (col-span-3 equivalent) ── */}
      <div className="w-72 shrink-0 p-6 space-y-4 border-r border-[var(--border-default)]">

        {/* Search */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search components..."
            className="w-full pl-9 pr-4 py-2 bg-slate-100 border-none rounded-lg text-sm focus:ring-2 focus:ring-violet-500/20 focus:bg-white transition-all outline-none"
          />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono uppercase tracking-widest text-[var(--text-tertiary)]">Layout Sections</h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="text-violet-600 hover:bg-violet-50 p-1 rounded-md transition-colors"
          >
            <span className="material-symbols-outlined text-xl">add_circle</span>
          </button>
        </div>

        <div className="space-y-2">
          {filteredSections.map(section => {
            const def = SECTION_CONFIG[section.type];
            const label = def?.label || section.type;
            const icon = def?.icon || 'web';
            const isActive = activeType === section.type;

            return (
              <div
                key={section.type}
                onClick={() => setActiveType(section.type)}
                className={`group flex items-center justify-between p-4 rounded-2xl cursor-pointer transition-all duration-200 ${
                  isActive
                    ? 'bg-white shadow-sm'
                    : 'bg-slate-50 hover:bg-white hover:shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`material-symbols-outlined text-xl ${isActive ? 'text-violet-600' : 'text-slate-400'}`}>
                    {icon}
                  </span>
                  <span className={`text-sm ${isActive ? 'font-semibold text-[var(--text-primary)]' : 'text-slate-600'}`}>
                    {label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {!section.isEnabled && (
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-300" title="Hidden" />
                  )}
                  <span
                    className="material-symbols-outlined text-slate-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={e => { e.stopPropagation(); toggleSection(section); }}
                    title={section.isEnabled ? 'Hide section' : 'Show section'}
                  >
                    {section.isEnabled ? 'visibility' : 'visibility_off'}
                  </span>
                  <span className="material-symbols-outlined text-slate-300 text-sm opacity-0 group-hover:opacity-100 transition-opacity cursor-grab">
                    drag_indicator
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* AI Generator card — stitch design */}
        <div className="mt-8 p-5 bg-gradient-to-br from-violet-600 to-violet-500 rounded-2xl text-white shadow-xl shadow-violet-600/30 relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
          <span className="font-mono text-[10px] uppercase tracking-widest opacity-80 mb-2 block">AI Generator</span>
          <p className="text-sm font-medium leading-relaxed">Let AI suggest copy based on your product niche.</p>
          <div className="mt-4 w-full py-2 bg-white/20 backdrop-blur-sm rounded-lg text-xs font-bold text-center border border-white/10 uppercase tracking-tight flex items-center justify-center gap-1.5 opacity-60 cursor-not-allowed">
            Generate Copy
            <SprintBadge label="R&D" />
          </div>
        </div>
      </div>

      {/* ── MAIN EDITOR AREA (col-span-9 equivalent) ── */}
      <div className="flex-1 p-8 overflow-y-auto">
        {sections.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-24 text-center">
            <span className="material-symbols-outlined text-6xl text-[var(--text-tertiary)] mb-4">web</span>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2">No sections found</h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-sm">
              Run the database seeder to create default landing page sections.
            </p>
          </div>
        ) : activeSection && activeDef ? (
          <SectionEditor
            key={activeSection.id}
            section={activeSection}
            def={activeDef}
            token={token}
            apiBase={apiBase}
            onRefresh={fetchSections}
          />
        ) : activeSection ? (
          <div className="bg-white rounded-2xl p-8 shadow-sm">
            <p className="text-sm text-[var(--text-secondary)]">
              Unknown section type: <code className="font-mono text-xs bg-[var(--bg-surface-raised)] px-1.5 py-0.5 rounded">{activeSection.type}</code>
            </p>
          </div>
        ) : null}
      </div>

      {/* Add Section Modal */}
      {showAddModal && (
        <AddSectionModal
          onClose={() => setShowAddModal(false)}
          onAdd={addSection}
          existingTypes={sections.map(s => s.type)}
        />
      )}
    </div>
  );
}
