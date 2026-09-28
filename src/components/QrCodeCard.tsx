import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCampaign } from '../types';
import { Download, Copy, Printer, Check } from 'lucide-react';

interface QrCodeCardProps {
  campaign: QrCampaign;
  businessName: string;
  category: string;
}

export const QrCodeCard: React.FC<QrCodeCardProps> = ({ campaign, businessName, category }) => {
  const [copied, setCopied] = React.useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleCopyLink = async () => {
    try {
      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(campaign.qrPayloadUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = campaign.qrPayloadUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      // Fallback
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print QR - ${campaign.name}</title>
          <style>
            body {
              font-family: system-ui, -apple-system, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
              margin: 0;
              background-color: #f8fafc;
            }
            .card {
              background: white;
              border: 2px solid #e2e8f0;
              border-radius: 24px;
              padding: 40px;
              text-align: center;
              max-width: 380px;
              box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
            }
            .badge {
              display: inline-block;
              background: #eef2ff;
              color: #4f46e5;
              padding: 6px 14px;
              border-radius: 999px;
              font-size: 12px;
              font-weight: 700;
              text-transform: uppercase;
              letter-spacing: 0.05em;
              margin-bottom: 12px;
            }
            h1 {
              font-size: 24px;
              color: #0f172a;
              margin: 0 0 8px 0;
            }
            p {
              color: #64748b;
              font-size: 14px;
              margin: 0 0 24px 0;
            }
            .qr-wrapper {
              background: white;
              padding: 16px;
              border-radius: 16px;
              display: inline-block;
              border: 1px solid #cbd5e1;
            }
            .footer-text {
              margin-top: 20px;
              font-size: 12px;
              color: #94a3b8;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="badge">${category}</div>
            <h1>${businessName}</h1>
            <p>Scan with your phone to share your genuine experience in 30 seconds</p>
            <div class="qr-wrapper">
              ${cardRef.current?.querySelector('svg')?.outerHTML || ''}
            </div>
            <div class="footer-text">
              Campaign: ${campaign.name} (${campaign.code})
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleDownloadSvg = () => {
    const svgElement = cardRef.current?.querySelector('svg');
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `${businessName.toLowerCase().replace(/\s+/g, '_')}_qr_${campaign.code}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  return (
    <div
      ref={cardRef}
      className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-6 flex flex-col items-center shadow-xs hover:shadow-md transition text-center"
    >
      <div className="w-full flex items-center justify-between mb-3 sm:mb-4">
        <span className="text-[11px] sm:text-xs font-semibold px-2 sm:px-2.5 py-0.5 sm:py-1 bg-indigo-50 text-indigo-700 rounded-full">
          {campaign.code}
        </span>
        <span className="text-[11px] sm:text-xs text-slate-400 font-medium truncate max-w-[120px]">
          {campaign.locationTag || 'General'}
        </span>
      </div>

      <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1 break-words max-w-full">{campaign.name}</h3>
      <p className="text-xs text-slate-500 mb-3 sm:mb-4 truncate max-w-full">{businessName}</p>

      {/* Styled QR Code Box */}
      <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl sm:rounded-2xl mb-3 sm:mb-4 shadow-inner flex items-center justify-center max-w-full">
        <QRCodeSVG
          value={campaign.qrPayloadUrl}
          size={160}
          level="H"
          includeMargin={true}
          className="max-w-[160px] h-auto aspect-square"
        />
      </div>

      {/* Analytics mini row */}
      <div className="grid grid-cols-3 gap-1 sm:gap-2 w-full py-2 mb-3 sm:mb-4 border-y border-slate-100 text-xs">
        <div>
          <div className="font-bold text-slate-800 text-xs sm:text-sm">{campaign.scansCount}</div>
          <div className="text-slate-400 text-[10px]">Scans</div>
        </div>
        <div>
          <div className="font-bold text-slate-800 text-xs sm:text-sm">{campaign.reviewsGenerated}</div>
          <div className="text-slate-400 text-[10px]">Drafts</div>
        </div>
        <div>
          <div className="font-bold text-slate-800 text-xs sm:text-sm">{campaign.googleClicks}</div>
          <div className="text-slate-400 text-[10px]">Google</div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-1.5 sm:gap-2 w-full">
        <button
          onClick={handleCopyLink}
          className="flex-1 flex items-center justify-center space-x-1 text-[11px] sm:text-xs font-medium py-2 px-1 sm:px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition whitespace-nowrap"
          title="Copy customer review link"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Link'}</span>
        </button>

        <button
          onClick={handleDownloadSvg}
          className="flex-1 flex items-center justify-center space-x-1 text-[11px] sm:text-xs font-medium py-2 px-1 sm:px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition whitespace-nowrap"
          title="Download vector SVG"
        >
          <Download className="w-3.5 h-3.5" />
          <span>SVG</span>
        </button>

        <button
          onClick={handlePrint}
          className="flex-1 flex items-center justify-center space-x-1 text-[11px] sm:text-xs font-medium py-2 px-1 sm:px-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition whitespace-nowrap"
          title="Print QR Standee template"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print</span>
        </button>
      </div>
    </div>
  );
};
