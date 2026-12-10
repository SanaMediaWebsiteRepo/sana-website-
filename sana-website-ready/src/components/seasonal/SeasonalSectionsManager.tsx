import React, { useState } from 'react';
import { 
  Eye, 
  EyeOff, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  Trash2, 
  ArrowUp, 
  ArrowDown, 
  Upload, 
  RotateCcw, 
  Calendar,
  Check,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { 
  SEASONAL_REGISTRY, 
  SEASONAL_SECTION_KEYS, 
  type SeasonalSectionKey, 
  type SeasonalSectionContent, 
  type SeasonalItem 
} from '../../config/seasonalSections';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

interface SeasonalSectionsManagerProps {
  flags: Record<SeasonalSectionKey, boolean>;
  contents: Record<SeasonalSectionKey, SeasonalSectionContent>;
  onSave: (
    updatedFlags: Record<SeasonalSectionKey, boolean>, 
    updatedContents: Record<SeasonalSectionKey, SeasonalSectionContent>
  ) => Promise<void>;
  isSaving: boolean;
  saveMessage: string;
}

export const SeasonalSectionsManager: React.FC<SeasonalSectionsManagerProps> = ({
  flags,
  contents,
  onSave,
  isSaving,
  saveMessage
}) => {
  const [localFlags, setLocalFlags] = useState<Record<SeasonalSectionKey, boolean>>({ ...flags });
  const [localContents, setLocalContents] = useState<Record<SeasonalSectionKey, SeasonalSectionContent>>(() => {
    const copy: Record<SeasonalSectionKey, SeasonalSectionContent> = {} as any;
    SEASONAL_SECTION_KEYS.forEach(key => {
      copy[key] = contents[key] ? JSON.parse(JSON.stringify(contents[key])) : JSON.parse(JSON.stringify(SEASONAL_REGISTRY[key].defaultContent));
    });
    return copy;
  });

  const [expandedSection, setExpandedSection] = useState<SeasonalSectionKey | null>('christmas');
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [uploadingItem, setUploadingItem] = useState<string | null>(null);

  const toggleFlag = (key: SeasonalSectionKey) => {
    setLocalFlags(prev => {
      const next = { ...prev, [key]: !prev[key] };
      setHasUnsaved(true);
      return next;
    });
  };

  const updateContentField = <K extends keyof SeasonalSectionContent>(
    key: SeasonalSectionKey,
    field: K,
    val: SeasonalSectionContent[K]
  ) => {
    setLocalContents(prev => {
      const next = {
        ...prev,
        [key]: {
          ...prev[key],
          [field]: val
        }
      };
      setHasUnsaved(true);
      return next;
    });
  };

  const updateItemField = (
    sectionKey: SeasonalSectionKey,
    itemIndex: number,
    field: keyof SeasonalItem,
    val: any
  ) => {
    setLocalContents(prev => {
      const currentItems = [...(prev[sectionKey]?.items || [])];
      if (!currentItems[itemIndex]) return prev;
      currentItems[itemIndex] = {
        ...currentItems[itemIndex],
        [field]: val
      };
      setHasUnsaved(true);
      return {
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          items: currentItems
        }
      };
    });
  };

  const handleAddItem = (sectionKey: SeasonalSectionKey) => {
    const cfg = SEASONAL_REGISTRY[sectionKey];
    const newItem: SeasonalItem = {
      id: `p-seasonal-${sectionKey}-${Date.now()}`,
      title: `${cfg.label} Item`,
      description: 'Handcrafted seasonal edition tailored for Lusaka.',
      price: cfg.isQuoteBased ? undefined : 'K250',
      image: cfg.defaultContent.items[0]?.image || '/logo.png',
      category: cfg.label,
      badge: cfg.isQuoteBased ? 'Quote Based' : 'Seasonal'
    };

    setLocalContents(prev => {
      const currentItems = [...(prev[sectionKey]?.items || [])];
      setHasUnsaved(true);
      return {
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          items: [...currentItems, newItem]
        }
      };
    });
  };

  const handleRemoveItem = (sectionKey: SeasonalSectionKey, itemIndex: number) => {
    setLocalContents(prev => {
      const currentItems = [...(prev[sectionKey]?.items || [])];
      currentItems.splice(itemIndex, 1);
      setHasUnsaved(true);
      return {
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          items: currentItems
        }
      };
    });
  };

  const handleMoveItem = (sectionKey: SeasonalSectionKey, itemIndex: number, direction: 'up' | 'down') => {
    setLocalContents(prev => {
      const currentItems = [...(prev[sectionKey]?.items || [])];
      const targetIndex = direction === 'up' ? itemIndex - 1 : itemIndex + 1;
      if (targetIndex < 0 || targetIndex >= currentItems.length) return prev;
      const temp = currentItems[itemIndex];
      currentItems[itemIndex] = currentItems[targetIndex];
      currentItems[targetIndex] = temp;
      setHasUnsaved(true);
      return {
        ...prev,
        [sectionKey]: {
          ...prev[sectionKey],
          items: currentItems
        }
      };
    });
  };

  const handleResetSection = (sectionKey: SeasonalSectionKey) => {
    if (confirm(`Reset ${SEASONAL_REGISTRY[sectionKey].label} content and items to original defaults?`)) {
      setLocalContents(prev => {
        const next = {
          ...prev,
          [sectionKey]: JSON.parse(JSON.stringify(SEASONAL_REGISTRY[sectionKey].defaultContent))
        };
        setHasUnsaved(true);
        return next;
      });
    }
  };

  const handleItemImageUpload = async (
    sectionKey: SeasonalSectionKey,
    itemIndex: number,
    file: File
  ) => {
    const uploadId = `${sectionKey}-${itemIndex}`;
    setUploadingItem(uploadId);

    try {
      if (isSupabaseConfigured) {
        try {
          const fileExt = file.name.split('.').pop() || 'jpg';
          const fileName = `seasonal-${sectionKey}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
          
          const { error: uploadError } = await supabase.storage
            .from('products')
            .upload(fileName, file, { upsert: true });

          if (!uploadError) {
            const { data } = supabase.storage.from('products').getPublicUrl(fileName);
            if (data?.publicUrl) {
              updateItemField(sectionKey, itemIndex, 'image', data.publicUrl);
              setUploadingItem(null);
              return;
            }
          }
        } catch (storageErr) {
          console.warn('Storage upload fallback to base64:', storageErr);
        }
      }

      // Base64 fallback
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          updateItemField(sectionKey, itemIndex, 'image', reader.result);
        }
        setUploadingItem(null);
      };
      reader.onerror = () => setUploadingItem(null);
      reader.readAsDataURL(file);
    } catch {
      setUploadingItem(null);
    }
  };

  const handleSaveAll = async () => {
    await onSave(localFlags, localContents);
    setHasUnsaved(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-black/5 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-2xl md:text-3xl font-headline font-black uppercase tracking-tighter">
              Seasonal Sections<span className="text-[#FF5C2F]">.</span>
            </h3>
            <span className="bg-[#FF5C2F]/10 text-[#FF5C2F] text-[10px] font-headline font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
              7 Holiday Drops
            </span>
          </div>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Toggle visibility for seasonal campaigns (all default to hidden). When active, their announcement bar, homepage showcase banner, and catalogue tab go live automatically.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {saveMessage && (
            <span className={`text-[10px] font-headline font-bold uppercase tracking-widest ${saveMessage.includes('Error') ? 'text-red-500' : 'text-green-600'}`}>
              {saveMessage}
            </span>
          )}
          {hasUnsaved && (
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveAll}
            className="px-6 py-2.5 rounded-xl bg-black hover:bg-[#FF5C2F] text-white font-headline font-black text-[10px] uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-4">
        {SEASONAL_SECTION_KEYS.map((key) => {
          const cfg = SEASONAL_REGISTRY[key];
          const isVisible = localFlags[key] || false;
          const content = localContents[key] || cfg.defaultContent;
          const isExpanded = expandedSection === key;
          const items = content.items || [];

          return (
            <div
              key={key}
              className={`bg-white rounded-3xl border transition-all duration-200 overflow-hidden shadow-xs ${
                isExpanded ? 'border-black/20 ring-2 ring-black/5' : 'border-black/10'
              }`}
            >
              {/* Row Header */}
              <div className="p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-surface-low/50">
                <div className="flex items-center gap-3.5">
                  <div 
                    className="w-4 h-4 rounded-full shrink-0 shadow-xs"
                    style={{ backgroundColor: cfg.accent.primary }}
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-headline font-black text-base uppercase text-black">
                        {cfg.label}
                      </h4>
                      {cfg.isQuoteBased && (
                        <span className="text-[9px] font-bold uppercase tracking-wider bg-sky-50 text-sky-700 px-2 py-0.5 rounded-md">
                          Quote-Based
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {items.length} {items.length === 1 ? 'item' : 'items'} · {content.headline}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Preview Link */}
                  <a
                    href={`/mart?preview=${key}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-neutral-100 border border-black/10 text-neutral-700 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
                    title={`Open ?preview=${key} in new tab`}
                  >
                    <span>Preview</span>
                    <ExternalLink size={11} />
                  </a>

                  {/* Visibility Toggle Switch */}
                  <button
                    type="button"
                    onClick={() => toggleFlag(key)}
                    className={`px-3.5 py-1.5 rounded-xl font-headline font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                      isVisible 
                        ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700' 
                        : 'bg-neutral-200 text-neutral-600 hover:bg-neutral-300'
                    }`}
                  >
                    {isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
                    <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                  </button>

                  {/* Expand/Collapse */}
                  <button
                    type="button"
                    onClick={() => setExpandedSection(isExpanded ? null : key)}
                    className="p-1.5 rounded-xl border border-black/10 bg-white hover:bg-neutral-100 text-black transition-colors cursor-pointer"
                    title={isExpanded ? 'Collapse' : 'Edit details & items'}
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {/* Expanded Section Editor */}
              {isExpanded && (
                <div className="p-5 md:p-8 space-y-6 border-t border-black/5 bg-white">
                  {/* Top copy fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                        Showcase Headline
                      </label>
                      <input
                        type="text"
                        value={content.headline}
                        onChange={(e) => updateContentField(key, 'headline', e.target.value)}
                        placeholder={cfg.defaultContent.headline}
                        className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs font-bold outline-none focus:ring-2 ring-primary-accent/20"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                        Announcement Bar Text
                      </label>
                      <input
                        type="text"
                        value={content.announcementBarText}
                        onChange={(e) => updateContentField(key, 'announcementBarText', e.target.value)}
                        placeholder={cfg.defaultContent.announcementBarText}
                        className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 ring-primary-accent/20"
                      />
                    </div>

                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                        Showcase Subtitle / Brief
                      </label>
                      <textarea
                        rows={2}
                        value={content.subtitle}
                        onChange={(e) => updateContentField(key, 'subtitle', e.target.value)}
                        placeholder={cfg.defaultContent.subtitle}
                        className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 ring-primary-accent/20 resize-none leading-relaxed"
                      />
                    </div>

                    {key === 'black_friday' && (
                      <div className="space-y-1.5">
                        <label className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                          Optional Countdown End Date (ISO string or YYYY-MM-DDTHH:mm:ss)
                        </label>
                        <input
                          type="text"
                          value={content.countdownDate || ''}
                          onChange={(e) => updateContentField(key, 'countdownDate', e.target.value)}
                          placeholder="2026-11-27T23:59:59"
                          className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs font-mono outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Items Sub-Section */}
                  <div className="pt-4 border-t border-black/5">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
                      <div>
                        <h5 className="font-headline font-black text-sm uppercase text-black">
                          {cfg.label} Products & Items ({items.length})
                        </h5>
                        <p className="text-[11px] text-muted-foreground">
                          Upload photos from your device, configure pricing, was-price, and titles.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleResetSection(key)}
                          className="px-3 py-1.5 rounded-xl border border-black/10 text-neutral-600 hover:text-black font-bold text-[10px] uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw size={11} />
                          <span>Reset Defaults</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAddItem(key)}
                          className="px-3.5 py-1.5 rounded-xl bg-black hover:bg-[#FF5C2F] text-white font-headline font-black text-[10px] uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <Plus size={12} />
                          <span>Add Item</span>
                        </button>
                      </div>
                    </div>

                    {/* Items Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {items.map((item, idx) => {
                        const isThisUploading = uploadingItem === `${key}-${idx}`;

                        return (
                          <div
                            key={item.id || idx}
                            className="bg-surface-low p-4 rounded-2xl border border-black/5 flex flex-col justify-between space-y-3"
                          >
                            {/* Card Top: Index + Actions */}
                            <div className="flex items-center justify-between pb-2 border-b border-black/5">
                              <span 
                                className="text-[10px] font-black uppercase tracking-wider"
                                style={{ color: cfg.accent.primary }}
                              >
                                Item #{idx + 1}
                              </span>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveItem(key, idx, 'up')}
                                  className="p-1 rounded bg-white hover:bg-neutral-100 border border-black/5 disabled:opacity-30 cursor-pointer"
                                  title="Move Up"
                                >
                                  <ArrowUp size={11} />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === items.length - 1}
                                  onClick={() => handleMoveItem(key, idx, 'down')}
                                  className="p-1 rounded bg-white hover:bg-neutral-100 border border-black/5 disabled:opacity-30 cursor-pointer"
                                  title="Move Down"
                                >
                                  <ArrowDown size={11} />
                                </button>
                                {items.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(key, idx)}
                                    className="p-1 rounded hover:bg-red-50 text-red-500 cursor-pointer ml-1"
                                    title="Remove Item"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Image Preview & Upload */}
                            <div className="space-y-2">
                              <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-neutral-900 border border-black/10 group">
                                <img
                                  src={(item.image && item.image.trim()) ? item.image.trim() : '/logo.png'}
                                  alt={item.title}
                                  className="w-full h-full object-cover"
                                />
                                <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center cursor-pointer text-white text-center p-3">
                                  <Upload size={20} className="mb-1 text-[#FF5C2F]" />
                                  <span className="text-[10px] font-headline font-bold uppercase tracking-wider">
                                    {isThisUploading ? 'Uploading...' : 'Choose or Drop Photo'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    disabled={isThisUploading}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) handleItemImageUpload(key, idx, file);
                                    }}
                                  />
                                </label>
                              </div>

                              <label className="flex items-center justify-center gap-1.5 w-full py-1.5 bg-white hover:bg-neutral-50 border border-black/10 rounded-xl text-[10px] font-bold uppercase tracking-wider text-black cursor-pointer transition-colors">
                                <Upload size={11} />
                                <span>{isThisUploading ? 'Uploading...' : 'Upload from Device'}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  disabled={isThisUploading}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) handleItemImageUpload(key, idx, file);
                                  }}
                                />
                              </label>
                            </div>

                            {/* Fields */}
                            <div className="space-y-2.5">
                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                  Title
                                </label>
                                <input
                                  type="text"
                                  value={item.title}
                                  onChange={(e) => updateItemField(key, idx, 'title', e.target.value)}
                                  className="w-full bg-white border border-black/10 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                    {cfg.isQuoteBased ? 'Price (Optional)' : 'Price'}
                                  </label>
                                  <input
                                    type="text"
                                    value={item.price || ''}
                                    onChange={(e) => updateItemField(key, idx, 'price', e.target.value)}
                                    placeholder={cfg.isQuoteBased ? 'Quote' : 'K250'}
                                    className="w-full bg-white border border-black/10 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                    Was Price (Sale)
                                  </label>
                                  <input
                                    type="text"
                                    value={item.wasPrice || ''}
                                    onChange={(e) => updateItemField(key, idx, 'wasPrice', e.target.value)}
                                    placeholder="e.g. K400"
                                    className="w-full bg-white border border-black/10 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                  Badge / Tag
                                </label>
                                <input
                                  type="text"
                                  value={item.badge || ''}
                                  onChange={(e) => updateItemField(key, idx, 'badge', e.target.value)}
                                  placeholder="e.g. 50% OFF, Festive"
                                  className="w-full bg-white border border-black/10 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                                  Description
                                </label>
                                <textarea
                                  rows={2}
                                  value={item.description}
                                  onChange={(e) => updateItemField(key, idx, 'description', e.target.value)}
                                  className="w-full bg-white border border-black/10 rounded-xl px-2.5 py-1.5 text-xs outline-none resize-none leading-relaxed"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Save bar */}
      <div className="flex justify-end pt-4 border-t border-black/5">
        <button
          type="button"
          disabled={isSaving}
          onClick={handleSaveAll}
          className="px-8 py-3 rounded-2xl bg-black hover:bg-[#FF5C2F] text-white font-headline font-black text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-50"
        >
          {isSaving ? 'Saving Changes...' : 'Save All Seasonal Sections'}
        </button>
      </div>
    </div>
  );
};
