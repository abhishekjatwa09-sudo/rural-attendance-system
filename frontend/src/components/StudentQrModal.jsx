import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Printer, X, Download } from 'lucide-react';

export default function StudentQrModal({ student, onClose }) {
  if (!student) return null;
  const qrValue = student.qrPayload || `SIH25012:STU:${student.studentUid}`;

  const handleDownload = () => {
    const canvas = document.getElementById('student-qr-canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${student.studentUid}-${student.fullName.replace(/\s+/g, '_')}-QR.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
        <div className="flex items-center justify-between mb-4 no-print">
          <h3 className="text-lg font-bold text-slate-900">Student QR ID Card</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="border-2 border-dashed border-brand-600 rounded-2xl p-6 text-center bg-brand-50/40">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
            GramShiksha Rural School • SIH25012
          </p>
          <h4 className="text-xl font-bold text-slate-900 mt-1">{student.fullName}</h4>
          <p className="text-sm text-slate-600">
            {student.className} - Sec {student.section} • Roll No: <strong>{student.rollNumber}</strong>
          </p>

          <div className="my-5 inline-flex p-4 bg-white rounded-2xl shadow-sm border border-slate-200">
            <QRCodeSVG value={qrValue} size={180} level="M" includeMargin />
          </div>

          <div className="hidden">
            <QRCodeCanvas id="student-qr-canvas" value={qrValue} size={300} level="M" includeMargin />
          </div>

          <p className="text-xs font-mono text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200 inline-block">
            {qrValue}
          </p>
        </div>

        <div className="flex gap-3 mt-5 no-print">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium text-sm hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 text-white font-medium text-sm hover:bg-brand-700"
          >
            <Printer className="w-4 h-4" />
            Print ID Card
          </button>
        </div>
      </div>
    </div>
  );
}
