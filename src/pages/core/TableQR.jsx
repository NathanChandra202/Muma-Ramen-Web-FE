import { useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { QrCode, Download, Printer, Plus, Trash2, Layers, Hash, Globe } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { useSettings } from '../../contexts/SettingsContext';
import { showToast, getImageUrl } from '../../components/utils';

function buildTableUrl(baseUrl, tableNumber) {
  const normalized = (baseUrl || window.location.origin).trim().replace(/\/+$/, '');
  const encodedTable = encodeURIComponent(String(tableNumber).trim());
  if (normalized.endsWith('/order') || normalized.endsWith('/order/menu')) {
    return `${normalized}?table=${encodedTable}`;
  }
  return `${normalized}/order?table=${encodedTable}`;
}

export default function TableQR() {
  const brandSettings = useSettings();
  const storeName = brandSettings?.store_name || 'Bakmie Sa Wan';
  const primaryColor = brandSettings?.primary_color || '#C8102E';
  const logoSrc = getImageUrl(brandSettings?.store_logo, brandSettings?.logoVersion);

  const [baseUrl, setBaseUrl] = useState(() => window.location.origin);
  const [mode, setMode] = useState('bulk'); // 'bulk' | 'single'
  const [startTable, setStartTable] = useState('1');
  const [endTable, setEndTable] = useState('12');
  const [singleTable, setSingleTable] = useState('');
  const [tables, setTables] = useState(() => Array.from({ length: 12 }, (_, idx) => String(idx + 1)));

  const canvasRefs = useRef({});

  const handleGenerateBulk = (e) => {
    e.preventDefault();
    const start = parseInt(startTable, 10);
    const end = parseInt(endTable, 10);

    if (Number.isNaN(start) || Number.isNaN(end) || start < 1 || end < start) {
      showToast('Masukkan rentang nomor meja yang valid (contoh: 1 sampai 20).', 'warning');
      return;
    }

    if (end - start + 1 > 200) {
      showToast('Maksimal generate massal adalah 200 meja sekaligus.', 'warning');
      return;
    }

    const generated = Array.from({ length: end - start + 1 }, (_, i) => String(start + i));
    setTables(generated);
    showToast(`Berhasil generate ${generated.length} QR Code meja.`, 'success');
  };

  const handleAddSingle = (e) => {
    e.preventDefault();
    const trimmed = singleTable.trim();
    if (!trimmed) {
      showToast('Mohon masukkan nomor atau nama meja.', 'warning');
      return;
    }

    if (tables.includes(trimmed)) {
      showToast(`Meja "${trimmed}" sudah ada di daftar.`, 'warning');
      return;
    }

    setTables((prev) => [...prev, trimmed]);
    setSingleTable('');
    showToast(`QR Meja ${trimmed} ditambahkan.`, 'success');
  };

  const handleRemoveTable = (table) => {
    setTables((prev) => prev.filter((t) => t !== table));
  };

  const handleDownloadPng = (table) => {
    const qrCanvas = canvasRefs.current[table]?.querySelector('canvas');
    if (!qrCanvas) {
      showToast('Gagal menyiapkan gambar QR.', 'error');
      return;
    }

    // Compose a clean branded table card PNG on an offscreen canvas
    const width = 640;
    const height = 840;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = width;
    exportCanvas.height = height;
    const ctx = exportCanvas.getContext('2d');

    // Card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Top brand header band
    const accentColor = /^#[0-9A-Fa-f]{6}$/.test(primaryColor) ? primaryColor : '#C8102E';
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, width, 130);

    // Store name
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(storeName, width / 2, 78);

    // Table number label
    ctx.fillStyle = '#111827';
    ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`MEJA ${table}`, width / 2, 205);

    // QR frame
    const qrSize = 400;
    const qrX = (width - qrSize) / 2;
    const qrY = 245;
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 20, qrY - 20, qrSize + 40, qrSize + 40);
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // Call to action
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Scan untuk Memesan', width / 2, 725);

    // Sub-URL hint
    ctx.fillStyle = '#6B7280';
    ctx.font = '18px monospace';
    const targetUrl = buildTableUrl(baseUrl, table);
    const shortUrl = targetUrl.length > 48 ? `${targetUrl.slice(0, 45)}...` : targetUrl;
    ctx.fillText(shortUrl, width / 2, 775);

    const link = document.createElement('a');
    link.download = `qr-meja-${String(table).replace(/\s+/g, '-').toLowerCase()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  const handlePrintAll = () => {
    if (tables.length === 0) {
      showToast('Daftar meja masih kosong.', 'warning');
      return;
    }
    window.print();
  };

  return (
    <AdminLayout title="QR Code Meja">
      {/* Controls & Form (hidden when printing) */}
      <div className="print:hidden space-y-6 mb-8">
        <div className="glass p-6 rounded-2xl border border-border shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-bold text-text flex items-center gap-2">
                <QrCode className="text-primary" size={24} />
                Generator QR Code Meja
              </h2>
              <p className="text-sm text-text-muted mt-1">
                Buat QR Code untuk setiap meja agar nomor meja terisi otomatis saat pelanggan memesan.
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintAll}
              disabled={tables.length === 0}
              className="px-5 py-2.5 bg-primary hover:bg-secondary text-white font-bold rounded-xl transition shadow-md shadow-primary/25 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Printer size={18} />
              Cetak Semua ({tables.length})
            </button>
          </div>

          {/* Base URL Input */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-text-muted mb-2 uppercase tracking-wider">
              Base URL Web Order
            </label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
              <input
                type="url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://domain-order.com"
                className="w-full bg-background border border-border rounded-xl pl-11 pr-4 py-3 text-text focus:outline-none focus:border-primary transition font-mono text-sm"
              />
            </div>
            <p className="mt-1.5 text-xs text-text-muted">
              Format URL QR: <code className="text-primary font-semibold">{buildTableUrl(baseUrl, tables[0] || '1')}</code>
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="flex gap-2 p-1 bg-background border border-border rounded-xl w-fit mb-5">
            <button
              type="button"
              onClick={() => setMode('bulk')}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
                mode === 'bulk' ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              <Layers size={16} />
              Generate Massal
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition ${
                mode === 'single' ? 'bg-primary text-white shadow-sm' : 'text-text-muted hover:text-text'
              }`}
            >
              <Hash size={16} />
              Tambah Satuan
            </button>
          </div>

          {mode === 'bulk' ? (
            <form onSubmit={handleGenerateBulk} className="flex flex-col sm:flex-row items-end gap-4">
              <div className="w-full sm:w-44">
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wider">
                  Dari Meja
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={startTable}
                  onChange={(e) => setStartTable(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-text focus:outline-none focus:border-primary transition"
                />
              </div>
              <div className="w-full sm:w-44">
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wider">
                  Sampai Meja
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={endTable}
                  onChange={(e) => setEndTable(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-text focus:outline-none focus:border-primary transition"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-secondary text-white font-bold rounded-xl transition shadow-md flex items-center justify-center gap-2"
              >
                <QrCode size={18} />
                Generate QR
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddSingle} className="flex flex-col sm:flex-row items-end gap-4">
              <div className="w-full sm:w-72">
                <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wider">
                  Nomor / Nama Meja
                </label>
                <input
                  type="text"
                  required
                  value={singleTable}
                  onChange={(e) => setSingleTable(e.target.value)}
                  placeholder="Contoh: 5 atau VIP-1"
                  className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-text focus:outline-none focus:border-primary transition"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-2.5 bg-primary hover:bg-secondary text-white font-bold rounded-xl transition shadow-md flex items-center justify-center gap-2"
              >
                <Plus size={18} />
                Tambah Meja
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Printable QR Cards Grid */}
      {tables.length === 0 ? (
        <div className="glass rounded-2xl border border-border p-16 text-center text-text-muted print:hidden">
          <QrCode size={48} className="mx-auto mb-4 opacity-20" />
          <p className="font-semibold">Belum ada QR meja yang dibuat.</p>
          <p className="text-xs mt-1">Gunakan form di atas untuk generate QR meja satuan atau massal.</p>
        </div>
      ) : (
        <div className="qr-print-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {tables.map((table) => {
            const qrUrl = buildTableUrl(baseUrl, table);
            return (
              <div
                key={table}
                className="qr-print-card bg-white text-gray-900 rounded-2xl border border-border shadow-sm overflow-hidden flex flex-col"
              >
                {/* Brand Header */}
                <div className="bg-primary text-white px-4 py-3.5 flex items-center justify-center gap-2.5">
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt={storeName}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                      className="h-7 w-7 rounded-md object-cover bg-white p-0.5 shrink-0"
                    />
                  )}
                  <span className="font-extrabold tracking-tight text-base truncate">{storeName}</span>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col items-center text-center">
                  <span className="text-xs uppercase tracking-widest font-bold text-gray-400">Nomor Meja</span>
                  <h3 className="text-2xl font-black text-gray-900 mt-0.5 mb-4">MEJA {table}</h3>

                  <div
                    ref={(el) => { canvasRefs.current[table] = el; }}
                    className="p-3 bg-white rounded-xl border-2 border-gray-100 shadow-inner"
                  >
                    <QRCodeCanvas
                      value={qrUrl}
                      size={172}
                      level="M"
                      bgColor="#FFFFFF"
                      fgColor="#111827"
                    />
                  </div>

                  <p className="mt-4 text-sm font-extrabold text-primary">Scan untuk Memesan</p>
                  <p className="mt-1 text-[10px] font-mono text-gray-400 break-all line-clamp-1" title={qrUrl}>
                    {qrUrl}
                  </p>
                </div>

                {/* Actions (hidden when printing) */}
                <div className="print:hidden px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(table)}
                    className="flex-1 py-2 px-3 bg-primary hover:bg-secondary text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5"
                  >
                    <Download size={14} />
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveTable(table)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                    title="Hapus kartu meja"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
