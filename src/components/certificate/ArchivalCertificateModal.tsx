'use client';

import React, { useState, useEffect } from 'react';
import { MuseumEntity } from '@/types/museum';
import { useGlobalSound } from '@/hooks/useGlobalSound';

interface ArchivalCertificateModalProps {
  entity: MuseumEntity;
  isOpen: boolean;
  onClose: () => void;
  snapshotDataUrl?: string | null;
}

export function ArchivalCertificateModal({
  entity,
  isOpen,
  onClose,
  snapshotDataUrl,
}: ArchivalCertificateModalProps) {
  const { playClick, playStamp, playChime } = useGlobalSound();
  const [isMinting, setIsMinting] = useState(false);
  const [certSerial, setCertSerial] = useState('');
  const [downloadReady, setDownloadReady] = useState(false);

  useEffect(() => {
    if (isOpen) {
      playStamp();
      const randHex = Math.floor(Math.random() * 0xffffff)
        .toString(16)
        .toUpperCase()
        .padStart(6, '0');
      setCertSerial(`MUSEO-${entity.id.toUpperCase().slice(0, 8)}-${randHex}`);
      setDownloadReady(false);
    }
  }, [isOpen, entity.id, playStamp]);

  if (!isOpen) return null;

  const ageLabel =
    entity.yearsAgo >= 1_000_000_000
      ? `${(entity.yearsAgo / 1_000_000_000).toFixed(2)} Billion Years Ago`
      : entity.yearsAgo >= 1_000_000
      ? `${(entity.yearsAgo / 1_000_000).toFixed(1)} Million Years Ago`
      : `${entity.yearsAgo.toLocaleString()} Years Ago`;

  const handleDownloadPNG = async () => {
    setIsMinting(true);
    playClick();

    try {
      const width = 1600;
      const height = 900;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Load the actual ornate old white parchment plate (watermark-free)
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      const loadedBg = await new Promise<boolean>((resolve) => {
        bgImg.onload = () => resolve(true);
        bgImg.onerror = () => resolve(false);
        bgImg.src = '/textures/paper/old-white-plate.webp';
      });

      if (loadedBg) {
        ctx.drawImage(bgImg, 0, 0, width, height);
      } else {
        ctx.fillStyle = '#E2D9C5';
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Crisp centered header inside the ornate filigree border
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5A4420';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('MUSEO // PERMANENT ARCHIVE OF DEEP TIME', width / 2, 162);

      ctx.fillStyle = '#181410';
      ctx.font = 'bold 46px Georgia, serif';
      ctx.fillText('Certificate of Archival Provenance', width / 2, 218);

      ctx.strokeStyle = 'rgba(138, 108, 48, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(310, 244);
      ctx.lineTo(width - 310, 244);
      ctx.stroke();

      // 3. Left specimen snapshot framed in antique gold
      const imgX = 240;
      const imgY = 285;
      const imgW = 340;
      const imgH = 340;

      ctx.fillStyle = '#141311';
      ctx.fillRect(imgX, imgY, imgW, imgH);
      ctx.strokeStyle = '#9A7835';
      ctx.lineWidth = 3;
      ctx.strokeRect(imgX, imgY, imgW, imgH);

      if (snapshotDataUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise<void>((resolve) => {
          img.onload = () => {
            ctx.drawImage(img, imgX + 10, imgY + 10, imgW - 20, imgH - 20);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = snapshotDataUrl;
        });
      } else {
        ctx.fillStyle = '#C9A452';
        ctx.font = 'bold 16px monospace';
        ctx.fillText('VERIFIED 3D RECORD', imgX + imgW / 2, imgY + imgH / 2 - 6);
        ctx.fillStyle = '#EDE9E0';
        ctx.font = '14px monospace';
        ctx.fillText(entity.id.toUpperCase(), imgX + imgW / 2, imgY + imgH / 2 + 20);
      }

      // 4. Right provenance ledger
      const textX = 635;
      let curY = 320;
      ctx.textAlign = 'left';

      ctx.fillStyle = '#6E5528';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`REGISTRY ID · ${certSerial}`, textX, curY);

      curY += 44;
      ctx.fillStyle = '#181410';
      ctx.font = 'bold 38px Georgia, serif';
      ctx.fillText(entity.name.slice(0, 34), textX, curY);

      curY += 28;
      ctx.fillStyle = '#7A5B22';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`${entity.periodLabel.toUpperCase()}  ·  ${entity.category.toUpperCase()}`, textX, curY);

      curY += 42;
      const drawRow = (label: string, val: string) => {
        ctx.fillStyle = '#6B5E48';
        ctx.font = 'bold 12px monospace';
        ctx.fillText(label.toUpperCase(), textX, curY);
        ctx.fillStyle = '#181410';
        ctx.font = 'bold 17px Georgia, serif';
        ctx.fillText(val.slice(0, 42), textX + 200, curY);
        curY += 38;
      };

      drawRow('Chronology', ageLabel);
      drawRow('Discovery', entity.placeOfDiscovery || entity.currentLocation || 'Accredited site');
      drawRow('Material', entity.material || 'Fossilized Mineral Matrix');
      drawRow('Repository', entity.currentLocation);
      drawRow('Status', 'Class-A Verified Specimen');

      // 5. Signatures (clear of bottom-left wax seal!)
      const sigY = 708;
      ctx.strokeStyle = 'rgba(24, 20, 16, 0.55)';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(635, sigY);
      ctx.lineTo(935, sigY);
      ctx.stroke();
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillStyle = '#1F1B14';
      ctx.fillText('Dr. Aris Hayes', 655, sigY - 12);
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#5E513A';
      ctx.fillText('CHIEF PALEONTOLOGIST', 635, sigY + 20);

      ctx.beginPath();
      ctx.moveTo(995, sigY);
      ctx.lineTo(1295, sigY);
      ctx.stroke();
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillStyle = '#1F1B14';
      ctx.fillText('Elena Rostova', 1015, sigY - 12);
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#5E513A';
      ctx.fillText('HEAD OF CONSERVATION', 995, sigY + 20);

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `MUSEO_CERTIFICATE_${entity.id.toUpperCase()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      playChime();
      setDownloadReady(true);
    } catch (err) {
      console.error('Failed to generate archival certificate:', err);
    } finally {
      setIsMinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100000] bg-[#0A0A0A]/92 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-[#0A0A0A] text-[#EDE9E0] border border-[#C4A254]/70 my-auto overflow-hidden">
        {/* Top Control Rail */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0A0A0A] border-b border-white/15">
          <div className="flex items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD400]">
            <span className="w-1.5 h-1.5 bg-[#FFD400]" />
            <span>Official Archival Certificate</span>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              onClose();
            }}
            className="w-8 h-8 border border-white/25 hover:bg-[#FFD400] hover:text-[#0A0A0A] hover:border-[#FFD400] text-[#EDE9E0] font-mono text-xs font-bold transition-colors cursor-pointer"
            title="Close"
          >
            ×
          </button>
        </div>

        {/* Ornate Old White Parchment Certificate Body (User's real parchment & wax seal) */}
        <div className="relative w-full p-4 sm:p-6 bg-[#141210]">
          <div
            className="relative w-full overflow-hidden bg-cover bg-center border border-[#8A6C30]/50 px-8 sm:px-16 md:px-24 py-10 sm:py-14 text-[#181410]"
            style={{
              backgroundImage: "url('/textures/paper/old-white-plate.webp')",
            }}
          >
            <div className="relative z-10 text-center mb-6 sm:mb-8">
              <div className="inline-block px-3 py-1 border border-[#8A6C30]/60 bg-[#0A0A0A]/88 text-[#FFD400] font-mono text-[10px] font-bold uppercase tracking-[0.18em] mb-3 tabular-nums">
                {certSerial}
              </div>
              <h2 className="font-sans text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.035em] text-[#181410]">
                Certificate of Provenance
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#5C4924] mt-1.5">
                Museo Curatorial Directorate · Permanent Archive
              </p>
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5">
                <div className="w-full aspect-square bg-[#0A0A0A] border border-[#8A6C30]/70 paper-frame-dark relative overflow-hidden flex items-center justify-center">
                  {snapshotDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={snapshotDataUrl}
                      alt={entity.name}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <div className="text-center p-4 font-mono">
                      <span className="block text-[10px] text-[#FFD400] uppercase tracking-[0.2em] font-bold mb-1">
                        Verified Record
                      </span>
                      <span className="block text-[11px] text-[#EDE9E0]/65 uppercase tracking-[0.14em] break-all">
                        {entity.id}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="md:col-span-7 font-mono text-xs">
                <h3 className="font-sans text-xl sm:text-2xl font-extrabold uppercase tracking-[-0.03em] text-[#181410] mb-1">
                  {entity.name}
                </h3>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#6E5528] font-bold mb-4">
                  {entity.periodLabel} · {entity.category}
                </p>

                <dl className="divide-y divide-[#181410]/15 border-t border-b border-[#181410]/20 text-[11px]">
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#5C4E38] uppercase tracking-[0.14em]">Chronology</dt>
                    <dd className="font-bold text-[#181410] text-right tabular-nums">{ageLabel}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#5C4E38] uppercase tracking-[0.14em]">Discovery</dt>
                    <dd className="font-bold text-[#181410] text-right truncate">
                      {entity.placeOfDiscovery || entity.currentLocation}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#5C4E38] uppercase tracking-[0.14em]">Material</dt>
                    <dd className="font-bold text-[#181410] text-right truncate">
                      {entity.material || 'Mineralized Matrix'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-[#5C4E38] uppercase tracking-[0.14em]">Repository</dt>
                    <dd className="font-bold text-[#181410] text-right truncate">{entity.currentLocation}</dd>
                  </div>
                </dl>

                <div className="grid grid-cols-2 gap-6 mt-6 pt-2 text-left">
                  <div>
                    <div className="font-serif italic text-base text-[#181410] border-b border-[#181410]/45 pb-1">
                      Dr. Aris Hayes
                    </div>
                    <span className="text-[9px] text-[#5C4E38] uppercase tracking-[0.16em] mt-1 block">
                      Chief Paleontologist
                    </span>
                  </div>
                  <div>
                    <div className="font-serif italic text-base text-[#181410] border-b border-[#181410]/45 pb-1">
                      Elena Rostova
                    </div>
                    <span className="text-[9px] text-[#5C4E38] uppercase tracking-[0.16em] mt-1 block">
                      Head of Conservation
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-5 py-4 bg-[#0A0A0A] border-t border-white/15 flex flex-wrap items-center justify-between gap-4 font-mono">
          <div className="text-[10px] uppercase tracking-[0.16em] text-[#EDE9E0]/60">
            {downloadReady ? 'Certificate saved as 1600px PNG' : 'Printed on archival parchment plate'}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                playClick();
                window.print();
              }}
              className="min-h-[40px] px-4 border border-white/25 hover:border-[#FFD400] hover:text-[#FFD400] text-[#EDE9E0] text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              Print
            </button>
            <button
              type="button"
              onClick={handleDownloadPNG}
              disabled={isMinting}
              className="min-h-[40px] px-5 bg-[#FFD400] hover:bg-[#EDE9E0] text-[#0A0A0A] text-[10px] font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
            >
              {isMinting ? 'Rendering...' : 'Download PNG'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
