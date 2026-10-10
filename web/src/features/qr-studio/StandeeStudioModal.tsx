import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCampaign, Business } from '../../types';
import { 
  Printer, 
  X, 
  Sparkles, 
  Star, 
  Palette, 
  Layout 
} from 'lucide-react';

interface StandeeStudioModalProps {
  campaign: QrCampaign;
  business: Business;
  onClose: () => void;
}

type StandeeFormat = 'TABLE_TENT' | 'ACRYLIC_STAND' | 'WINDOW_STICKER' | 'BILL_SLIP';

export const StandeeStudioModal: React.FC<StandeeStudioModalProps> = ({ campaign, business, onClose }) => {
  const [format, setFormat] = useState<StandeeFormat>('ACRYLIC_STAND');
  const [accentColor, setAccentColor] = useState('#4f46e5');
  const [headline, setHeadline] = useState('Loved your visit today?');
  const [subHeadline, setSubHeadline] = useState('Scan with your phone camera to share a quick 30-second review!');

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print Standee - ${business.name}</title>
          <style>
            @page { size: auto; margin: 15mm; }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              margin: 0;
              padding: 0;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 90vh;
              background: #fff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .standee {
              width: ${format === 'BILL_SLIP' ? '85mm' : format === 'TABLE_TENT' ? '148mm' : '130mm'};
              border: 3px solid ${accentColor};
              border-radius: 24px;
              padding: 30px;
              text-align: center;
              box-sizing: border-box;
            }
            .badge {
              display: inline-block;
              background: ${accentColor};
              color: white;
              padding: 6px 16px;
              border-radius: 999px;
              font-size: 13px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              margin-bottom: 15px;
            }
            .stars {
              color: #f59e0b;
              font-size: 24px;
              margin-bottom: 10px;
            }
            h1 {
              font-size: 26px;
              font-weight: 900;
              color: #0f172a;
              margin: 0 0 10px 0;
            }
            p {
              font-size: 14px;
              color: #475569;
              margin: 0 0 25px 0;
              line-height: 1.4;
            }
            .qr-box {
              background: white;
              padding: 16px;
              display: inline-block;
              border: 2px dashed #cbd5e1;
              border-radius: 20px;
            }
            .qr-box svg {
              width: 180px;
              height: 180px;
              display: block;
              margin: 0 auto;
            }
            .location-tag {
              font-size: 13px;
              font-weight: 700;
              color: ${accentColor};
              margin-top: 15px;
            }
            .footer {
              font-size: 11px;
              color: #94a3b8;
              margin-top: 20px;
              border-top: 1px solid #f1f5f9;
              padding-top: 10px;
            }
          </style>
        </head>
        <body>
          <div class="standee">
            <div class="badge">${business.name}</div>
            <div class="stars">★★★★★</div>
            <h1>${headline}</h1>
            <p>${subHeadline}</p>
            <div class="qr-box">
              ${document.getElementById('standee-qr')?.innerHTML || ''}
            </div>
            ${campaign.locationTag ? `<div class="location-tag">📍 ${campaign.locationTag}</div>` : ''}
            <div class="footer">Takes less than 30 seconds • No app download required</div>
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-50 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-4xl w-full p-5 sm:p-8 shadow-2xl animate-in zoom-in-95 my-auto max-h-[95vh] flex flex-col">
        {/* Modal Top */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Standee Studio & Print Designer</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Customize and print table tents, acrylic counter stands, or window stickers.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Studio Body: Controls on left, Live Canvas on right */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 overflow-y-auto flex-1">
          {/* Controls */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
                <Layout className="w-3.5 h-3.5 text-indigo-600" />
                <span>Standee Format</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'ACRYLIC_STAND', label: 'Acrylic Stand (A5)' },
                  { id: 'TABLE_TENT', label: 'Table Tent Fold' },
                  { id: 'WINDOW_STICKER', label: 'Window Sticker' },
                  { id: 'BILL_SLIP', label: 'Bill Slip / Insert' },
                ].map(fmt => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setFormat(fmt.id as StandeeFormat)}
                    className={`p-2.5 rounded-xl text-xs font-bold border text-left transition ${
                      format === fmt.id
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 ring-2 ring-indigo-200'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center space-x-1.5">
                <Palette className="w-3.5 h-3.5 text-indigo-600" />
                <span>Brand Accent Color</span>
              </label>
              <div className="flex items-center space-x-2">
                {['#4f46e5', '#2563eb', '#059669', '#d97706', '#dc2626', '#0f172a'].map(color => (
                  <button
                    key={color}
                    onClick={() => setAccentColor(color)}
                    style={{ backgroundColor: color }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      accentColor === color ? 'border-white ring-2 ring-slate-900 scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-7 h-7 rounded-lg cursor-pointer border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Catchy Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Call to Action Subtitle</label>
              <textarea
                rows={2}
                value={subHeadline}
                onChange={(e) => setSubHeadline(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
              />
            </div>

            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 flex items-start space-x-2">
              <Star className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                Tip: Place these standees where customers wait for 1-2 minutes (e.g. after asking for the bill, or waiting at billing counter).
              </span>
            </div>
          </div>

          {/* Live Preview Canvas */}
          <div className="bg-slate-100 p-6 rounded-2xl flex items-center justify-center">
            <div
              className="bg-white rounded-2xl p-6 text-center max-w-xs w-full shadow-lg border-2 transition-all"
              style={{ borderColor: accentColor }}
            >
              <div
                className="inline-block text-white text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider mb-2.5"
                style={{ backgroundColor: accentColor }}
              >
                {business.name}
              </div>

              <div className="text-amber-400 text-lg mb-1 tracking-widest">★★★★★</div>
              <h4 className="text-base font-black text-slate-900 leading-tight mb-1">{headline}</h4>
              <p className="text-[11px] text-slate-500 mb-4">{subHeadline}</p>

              <div className="bg-white p-3 rounded-xl inline-block border border-slate-200 shadow-xs mb-3">
                <div id="standee-qr">
                  <QRCodeSVG
                    value={campaign.qrPayloadUrl}
                    size={130}
                    level="H"
                    fgColor="#0f172a"
                    includeMargin={false}
                  />
                </div>
              </div>

              {campaign.locationTag && (
                <div className="text-xs font-bold" style={{ color: accentColor }}>
                  📍 {campaign.locationTag}
                </div>
              )}

              <div className="text-[10px] text-slate-400 pt-3 border-t border-slate-100 mt-3">
                30s quick review • No app required
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-5 mt-4 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            Format: <strong>{format}</strong> • Ready for standard color printers
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onClose}
              className="text-xs font-bold text-slate-600 hover:text-slate-800 px-4 py-2"
            >
              Cancel
            </button>
            <button
              onClick={handlePrint}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-indigo-100 transition flex items-center space-x-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Standee / Save PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
