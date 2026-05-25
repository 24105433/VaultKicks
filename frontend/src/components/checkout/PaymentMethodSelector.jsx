import { useEffect, useState } from 'react';

/**
 * SECURITY NOTE: This component collects fake card/wallet credentials for UI realism only.
 * These values are NEVER sent to the backend. The submit handler in CheckoutPage.jsx
 * sends ONLY the `method` enum value (CREDIT_CARD / PAYMAYA / GCASH) to the server.
 * No card numbers, CVVs, or PINs leave the frontend.
 *
 * If you change this component, do NOT add any code path that POSTs the form fields.
 */

const METHODS = [
  { id: 'CREDIT_CARD', label: 'Credit Card' },
  { id: 'PAYMAYA', label: 'PayMaya' },
  { id: 'GCASH', label: 'GCash' },
];

const MOBILE_PREFIX = '+63 9';

function digitsOnly(value) {
  return value.replace(/\D/g, '');
}

function formatCardNumber(raw) {
  const digits = digitsOnly(raw).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

function formatExpiry(raw) {
  const digits = digitsOnly(raw).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function formatPhilippineMobile(raw) {
  let digits = digitsOnly(raw);
  if (digits.startsWith('63')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  if (digits.startsWith('9')) digits = digits.slice(1);
  digits = digits.slice(0, 9);

  let result = MOBILE_PREFIX;
  if (digits.length > 0) result += digits.slice(0, 2);
  if (digits.length > 2) result += ` ${digits.slice(2, 5)}`;
  if (digits.length > 5) result += ` ${digits.slice(5, 9)}`;
  return result;
}

function isCreditCardValid({ cardNumber, cardholder, expiry, cvv }) {
  return (
    digitsOnly(cardNumber).length === 16
    && cardholder.trim().length > 0
    && expiry.length === 5
    && cvv.length >= 3
    && cvv.length <= 4
  );
}

function isWalletValid({ mobile, pin }) {
  let digits = digitsOnly(mobile);
  if (digits.startsWith('63')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.length === 10 && digits.startsWith('9') && pin.length === 4;
}

function CreditCardForm({ cardNumber, setCardNumber, cardholder, setCardholder, expiry, setExpiry, cvv, setCvv }) {
  return (
    <div className="space-y-3 pt-3 border-t border-cream-border mt-3">
      <div>
        <label htmlFor="pm-card-number" className="block text-sm font-medium text-ink mb-1">
          Card number
        </label>
        <input
          id="pm-card-number"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="xxxx xxxx xxxx xxxx"
          value={cardNumber}
          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
          className="input-field"
        />
      </div>
      <div>
        <label htmlFor="pm-cardholder" className="block text-sm font-medium text-ink mb-1">
          Cardholder name
        </label>
        <input
          id="pm-cardholder"
          type="text"
          autoComplete="off"
          value={cardholder}
          onChange={(e) => setCardholder(e.target.value)}
          className="input-field"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="pm-expiry" className="block text-sm font-medium text-ink mb-1">
            Expiry
          </label>
          <input
            id="pm-expiry"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="MM/YY"
            value={expiry}
            onChange={(e) => setExpiry(formatExpiry(e.target.value))}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="pm-cvv" className="block text-sm font-medium text-ink mb-1">
            CVV
          </label>
          <input
            id="pm-cvv"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={cvv}
            onChange={(e) => setCvv(digitsOnly(e.target.value).slice(0, 4))}
            className="input-field"
          />
        </div>
      </div>
    </div>
  );
}

function WalletForm({ methodLabel, mobile, setMobile, pin, setPin, pinLabel }) {
  return (
    <div className="space-y-3 pt-3 border-t border-cream-border mt-3">
      <div>
        <label htmlFor={`pm-${methodLabel}-mobile`} className="block text-sm font-medium text-ink mb-1">
          Mobile number
        </label>
        <input
          id={`pm-${methodLabel}-mobile`}
          type="text"
          inputMode="tel"
          autoComplete="off"
          placeholder="+63 9XX XXX XXXX"
          value={mobile}
          onChange={(e) => setMobile(formatPhilippineMobile(e.target.value))}
          onFocus={(e) => {
            if (!e.target.value) setMobile(MOBILE_PREFIX);
          }}
          className="input-field"
        />
      </div>
      <div>
        <label htmlFor={`pm-${methodLabel}-pin`} className="block text-sm font-medium text-ink mb-1">
          {pinLabel}
        </label>
        <input
          id={`pm-${methodLabel}-pin`}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(e) => setPin(digitsOnly(e.target.value).slice(0, 4))}
          className="input-field"
        />
      </div>
    </div>
  );
}

export default function PaymentMethodSelector({ value, onChange, onValidityChange }) {
  const [cardNumber, setCardNumber] = useState('');
  const [cardholder, setCardholder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const [paymayaMobile, setPaymayaMobile] = useState('');
  const [paymayaPin, setPaymayaPin] = useState('');

  const [gcashMobile, setGcashMobile] = useState('');
  const [gcashPin, setGcashPin] = useState('');

  useEffect(() => {
    if (!value) {
      onValidityChange(false);
      return;
    }
    if (value === 'CREDIT_CARD') {
      onValidityChange(isCreditCardValid({ cardNumber, cardholder, expiry, cvv }));
      return;
    }
    if (value === 'PAYMAYA') {
      onValidityChange(isWalletValid({ mobile: paymayaMobile, pin: paymayaPin }));
      return;
    }
    if (value === 'GCASH') {
      onValidityChange(isWalletValid({ mobile: gcashMobile, pin: gcashPin }));
    }
  }, [
    value,
    cardNumber,
    cardholder,
    expiry,
    cvv,
    paymayaMobile,
    paymayaPin,
    gcashMobile,
    gcashPin,
    onValidityChange,
  ]);

  return (
    <div className="divide-y divide-cream-border border border-cream-border rounded-lg overflow-hidden" data-testid="payment-method-selector">
      {METHODS.map((method) => {
        const isSelected = value === method.id;
        return (
          <div key={method.id} className="bg-white">
            <button
              type="button"
              aria-pressed={isSelected}
              aria-label={method.label}
              onClick={() => onChange(method.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                isSelected
                  ? 'border-teal bg-teal-soft'
                  : 'border-cream-border bg-white hover:border-ink-soft'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                  isSelected ? 'border-teal' : 'border-ink-soft'
                }`}
                aria-hidden
              >
                {isSelected && <span className="w-2 h-2 rounded-full bg-teal" />}
              </span>
              <span className="text-sm font-medium text-ink">{method.label}</span>
            </button>
            {isSelected && method.id === 'CREDIT_CARD' && (
              <div className="px-4 pb-4 bg-teal-soft/40">
                <CreditCardForm
                  cardNumber={cardNumber}
                  setCardNumber={setCardNumber}
                  cardholder={cardholder}
                  setCardholder={setCardholder}
                  expiry={expiry}
                  setExpiry={setExpiry}
                  cvv={cvv}
                  setCvv={setCvv}
                />
              </div>
            )}
            {isSelected && method.id === 'PAYMAYA' && (
              <div className="px-4 pb-4 bg-teal-soft/40">
                <WalletForm
                  methodLabel="paymaya"
                  mobile={paymayaMobile}
                  setMobile={setPaymayaMobile}
                  pin={paymayaPin}
                  setPin={setPaymayaPin}
                  pinLabel="PIN"
                />
              </div>
            )}
            {isSelected && method.id === 'GCASH' && (
              <div className="px-4 pb-4 bg-teal-soft/40">
                <WalletForm
                  methodLabel="gcash"
                  mobile={gcashMobile}
                  setMobile={setGcashMobile}
                  pin={gcashPin}
                  setPin={setGcashPin}
                  pinLabel="MPIN"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}