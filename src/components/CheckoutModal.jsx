import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Smartphone, CreditCard, Banknote, ShieldCheck, MapPin, User, Phone } from 'lucide-react';
import { formatAmountLabel } from '../utils/nutrition';

const PAYMENT_METHODS = [
  {
    id: 'UPI',
    label: 'UPI Instant Pay',
    sublabel: 'GPay, PhonePe, Paytm, BHIM',
    icon: Smartphone,
  },
  {
    id: 'Card',
    label: 'Credit / Debit Card',
    sublabel: 'Visa, Mastercard, RuPay',
    icon: CreditCard,
  },
  {
    id: 'Cash on Delivery',
    label: 'Cash on Delivery',
    sublabel: 'Pay by cash or QR at doorstep',
    icon: Banknote,
  },
];

export function CheckoutModal({ isOpen, onClose, totals, activeItems, onSubmitOrder }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const trimmedAddress = address.trim();

    if (trimmedName.length < 2) {
      setError('Please enter your customer name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (trimmedAddress.length < 8) {
      setError('Please enter a complete delivery address.');
      return;
    }

    setError('');
    onSubmitOrder({
      customerName: trimmedName,
      phone: cleanPhone,
      address: trimmedAddress,
      paymentMethod,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-drawer-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#1C1714]/95 text-[#F6EDE0] shadow-2xl border-l border-[#E5CEB2]/25 backdrop-blur-xl overflow-y-auto"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5CEB2]/20 bg-[#1C1714]/95 px-6 py-4 backdrop-blur-xl">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#D99B4E]">
                  Sumi-e Kitchen Dispatch
                </p>
                <h2
                  id="checkout-drawer-title"
                  className="font-serif-display text-xl font-bold text-[#F6EDE0]"
                >
                  Complete Your Order
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout drawer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 p-6 space-y-5">
              <div className="rounded-2xl border border-[#E5CEB2]/20 bg-[#261F1B]/80 p-4 shadow-sm backdrop-blur-md">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E5CEB2]/15">
                  <div>
                    <p className="text-xs font-bold text-[#F6EDE0]">
                      Custom Bowl Mix ({activeItems.length} items)
                    </p>
                    <p className="text-[11px] text-[#D6C5B2] tabular-nums">
                      {totals.calories} kcal · {totals.protein}g Protein · {totals.carbs}g Carbs
                    </p>
                  </div>
                  <span className="font-serif-display text-xl font-extrabold text-[#D99B4E] tabular-nums">
                    ₹{totals.price}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {activeItems.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-200 ring-1 ring-white/10"
                    >
                      {item.name} · {formatAmountLabel(item, item.amount)}
                    </span>
                  ))}
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-500/15 px-3.5 py-2.5 text-xs font-semibold text-rose-200 ring-1 ring-rose-400/30">
                  {error}
                </div>
              )}

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="customer-name" className="block text-xs font-semibold text-zinc-300 mb-1">
                    Customer Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="customer-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Kabir Malhotra"
                      className="w-full rounded-xl border border-[#E5CEB2]/20 bg-[#120F0D]/80 py-2.5 pl-9 pr-3 text-sm text-[#F6EDE0] placeholder:text-[#D6C5B2]/50 focus:border-[#D99B4E] focus:bg-[#120F0D] focus:outline-none focus:ring-2 focus:ring-[#D99B4E]/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="customer-phone" className="block text-xs font-semibold text-zinc-300 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                    <input
                      id="customer-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g., 9876543210"
                      className="w-full rounded-xl border border-[#E5CEB2]/20 bg-[#120F0D]/80 py-2.5 pl-9 pr-3 text-sm text-[#F6EDE0] placeholder:text-[#D6C5B2]/50 focus:border-[#D99B4E] focus:bg-[#120F0D] focus:outline-none focus:ring-2 focus:ring-[#D99B4E]/25"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="customer-address" className="block text-xs font-semibold text-zinc-300 mb-1">
                    Delivery Address
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                    <textarea
                      id="customer-address"
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Apartment, Street, Area, Landmark"
                      className="w-full rounded-xl border border-[#E5CEB2]/20 bg-[#120F0D]/80 py-2.5 pl-9 pr-3 text-sm text-[#F6EDE0] placeholder:text-[#D6C5B2]/50 focus:border-[#D99B4E] focus:bg-[#120F0D] focus:outline-none focus:ring-2 focus:ring-[#D99B4E]/25 resize-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-zinc-300 mb-2">
                  Payment Method
                </span>
                <div className="space-y-2">
                  {PAYMENT_METHODS.map((method) => {
                    const Icon = method.icon;
                    const selected = paymentMethod === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                          selected
                            ? 'border-[#C84B43]/70 bg-[#291E1B]/90 ring-1 ring-[#C84B43]/40'
                            : 'border-[#E5CEB2]/20 bg-[#E5CEB2]/8 hover:bg-[#E5CEB2]/12'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              selected ? 'bg-[#C84B43] text-[#F6EDE0]' : 'bg-[#E5CEB2]/10 text-[#D6C5B2]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#F6EDE0]">{method.label}</p>
                            <p className="text-[11px] text-[#D6C5B2]">{method.sublabel}</p>
                          </div>
                        </div>
                        <span
                          className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                            selected ? 'border-[#D99B4E]' : 'border-[#D6C5B2]/45'
                          }`}
                        >
                          {selected && <span className="h-2 w-2 rounded-full bg-[#D99B4E]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C84B43] px-5 py-3.5 font-display text-sm font-bold text-[#F6EDE0] shadow-lg shadow-[#C84B43]/25 hover:bg-[#D95C54] transition cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Place Order • ₹{totals.price}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
