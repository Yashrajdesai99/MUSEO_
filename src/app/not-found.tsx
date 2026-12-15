import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="w-full min-h-screen flex flex-col items-center justify-center px-5 sm:px-8 py-28 bg-[#0A0A0A] text-[#EDE9E0]">
      <div className="max-w-lg w-full border border-white/15 bg-[#171717]/40 p-8 sm:p-10">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#FFD400] flex items-center gap-2 mb-5">
          <span className="w-1.5 h-1.5 bg-[#FFD400]" />
          <span>Error 404 · Uncataloged Stratum</span>
        </span>
        <h1 className="font-sans text-4xl sm:text-5xl font-extrabold uppercase tracking-[-0.04em] leading-[0.95] text-[#EDE9E0] mb-4">
          Record not found.
        </h1>
        <p className="font-sans text-sm sm:text-base text-[#EDE9E0]/65 leading-relaxed mb-8">
          The specimen or geological coordinates you requested do not exist in the permanent archival register.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center min-h-[48px] px-6 bg-[#FFD400] text-[#0A0A0A] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:bg-[#EDE9E0] transition-colors"
          >
            Return to entrance
          </Link>
          <Link
            href="/museum"
            className="inline-flex items-center justify-center min-h-[48px] px-6 border border-white/25 text-[#EDE9E0] font-mono text-xs font-bold uppercase tracking-[0.18em] hover:border-[#FFD400] hover:text-[#FFD400] transition-colors"
          >
            Browse archive
          </Link>
        </div>
      </div>
    </main>
  );
}
