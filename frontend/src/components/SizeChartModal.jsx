import Modal from './Modal.jsx';

const SIZE_DATA = [
  { us: '6', eu: '38.5', uk: '5.5', cm: '24' },
  { us: '6.5', eu: '39', uk: '6', cm: '24.5' },
  { us: '7', eu: '40', uk: '6.5', cm: '25' },
  { us: '7.5', eu: '40.5', uk: '7', cm: '25.5' },
  { us: '8', eu: '41', uk: '7.5', cm: '26' },
  { us: '8.5', eu: '42', uk: '8', cm: '26.5' },
  { us: '9', eu: '42.5', uk: '8.5', cm: '27' },
  { us: '9.5', eu: '43', uk: '9', cm: '27.5' },
  { us: '10', eu: '44', uk: '9.5', cm: '28' },
  { us: '10.5', eu: '44.5', uk: '10', cm: '28.5' },
  { us: '11', eu: '45', uk: '10.5', cm: '29' },
  { us: '11.5', eu: '45.5', uk: '11', cm: '29.5' },
  { us: '12', eu: '46', uk: '11.5', cm: '30' },
  { us: '12.5', eu: '47', uk: '12', cm: '30.5' },
  { us: '13', eu: '47.5', uk: '12.5', cm: '31' },
  { us: '13.5', eu: '48', uk: '13', cm: '31.5' },
  { us: '14', eu: '48.5', uk: '13.5', cm: '32' },
];

export default function SizeChartModal({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Size guide">
      <div className="space-y-4">
        <p className="text-sm text-ink-soft">
          Men&apos;s sneaker size conversions. All sizes shown in US, European (EU), United Kingdom
          (UK), and centimeters (CM).
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-cream-dark border-b border-cream-border">
                <th className="text-left py-2 px-3 font-medium text-ink uppercase text-xs tracking-wider">
                  US
                </th>
                <th className="text-left py-2 px-3 font-medium text-ink uppercase text-xs tracking-wider">
                  EU
                </th>
                <th className="text-left py-2 px-3 font-medium text-ink uppercase text-xs tracking-wider">
                  UK
                </th>
                <th className="text-left py-2 px-3 font-medium text-ink uppercase text-xs tracking-wider">
                  CM
                </th>
              </tr>
            </thead>
            <tbody>
              {SIZE_DATA.map((row) => (
                <tr key={row.us} className="border-b border-cream-border last:border-b-0">
                  <td className="py-2 px-3 text-ink font-medium">US {row.us}</td>
                  <td className="py-2 px-3 text-ink-soft">{row.eu}</td>
                  <td className="py-2 px-3 text-ink-soft">{row.uk}</td>
                  <td className="py-2 px-3 text-ink-soft">{row.cm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-ink-faint italic">
          Sizes are approximate. We recommend trying on a similar style if possible.
        </p>
      </div>
    </Modal>
  );
}
