import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MessageCircle, FileText, Building2, Layers } from 'lucide-react';

export interface CalendarQuoteItem {
  id?: string;
  title: string;
  category?: string;
  image?: string;
  description?: string;
}

interface CalendarQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: CalendarQuoteItem | null;
  whatsappNumber?: string;
}

export const CalendarQuoteModal: React.FC<CalendarQuoteModalProps> = ({
  isOpen,
  onClose,
  item,
  whatsappNumber = '260762743458'
}) => {
  const [entityName, setEntityName] = useState('');
  const [quantity, setQuantity] = useState('50');
  const [brandingNotes, setBrandingNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setEntityName('');
      setQuantity('50');
      setBrandingNotes('');
    }
  }, [isOpen]);

  if (!item) return null;

  const isSchool = item.category?.toLowerCase().includes('school') || item.title?.toLowerCase().includes('school');
  const typeLabel = isSchool ? 'School' : 'Company';

  const handleSendQuote = (e: React.FormEvent) => {
    e.preventDefault();

    let message = `Hi Sana Mart, I'd like a quote for ${item.title} (${typeLabel} Calendar).`;

    const details: string[] = [];
    if (entityName.trim()) {
      details.push(`${typeLabel} Name: ${entityName.trim()}`);
    }
    if (quantity.trim()) {
      details.push(`Estimated Quantity: ${quantity.trim()}`);
    }
    if (brandingNotes.trim()) {
      details.push(`Branding / Specifications: ${brandingNotes.trim()}`);
    }

    if (details.length > 0) {
      message += `\n\nDetails:\n` + details.join('\n');
    }

    message += `\n\nPlease let me know pricing and lead times. Thank you!`;

    const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-[10005] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] p-6 sm:p-8 shadow-2xl relative overflow-hidden border border-black/5 max-h-[92vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-black/5">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-neutral-900 border border-black/10 shrink-0 flex items-center justify-center">
                  {item.image && item.image.trim() !== '' ? (
                    <img src={item.image.trim()} alt={item.title} className="w-full h-full object-cover" />
                  ) : (
                    <FileText className="text-[#FF5C2F]" size={24} />
                  )}
                </div>
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-[#FF5C2F] bg-[#FF5C2F]/10 px-2.5 py-0.5 rounded-full inline-block mb-1">
                    Custom Quote · {typeLabel} Calendar
                  </span>
                  <h4 className="font-headline font-black text-sm uppercase text-black line-clamp-1">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-neutral-500 line-clamp-1">
                    {item.description || 'Custom print specifications & bulk orders'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X size={15} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSendQuote} className="py-5 space-y-4">
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-neutral-600">
                  <Building2 size={13} className="text-[#FF5C2F]" />
                  <span>{typeLabel} Name (Optional)</span>
                </label>
                <input
                  type="text"
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder={isSchool ? "e.g. Lusaka International School" : "e.g. Apex Holdings Zambia"}
                  className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 ring-[#FF5C2F]/20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-neutral-600">
                  <Layers size={13} className="text-[#FF5C2F]" />
                  <span>Estimated Quantity</span>
                </label>
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g. 50, 100, 250, 1000"
                  className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 ring-[#FF5C2F]/20"
                />
                <span className="text-[9px] text-muted-foreground block">
                  Bulk order volume tiers receive tailored wholesale pricing.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-neutral-600">
                  <FileText size={13} className="text-[#FF5C2F]" />
                  <span>Branding Notes & Custom Requirements</span>
                </label>
                <textarea
                  rows={3}
                  value={brandingNotes}
                  onChange={(e) => setBrandingNotes(e.target.value)}
                  placeholder="e.g. Include school crest, 14-page spiral bound, term dates highlight, glossy finish..."
                  className="w-full bg-surface-low border border-black/10 rounded-xl px-3.5 py-2.5 text-xs outline-none focus:ring-2 ring-[#FF5C2F]/20 resize-none leading-relaxed"
                />
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  className="w-full py-4 rounded-2xl bg-[#FF5C2F] hover:bg-[#e04f26] text-white font-headline font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  <MessageCircle size={16} />
                  <span>Request Quote via WhatsApp</span>
                </button>
                <p className="text-[10px] text-neutral-400 text-center">
                  Direct connection to Sana Mart corporate printing concierge.
                </p>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
