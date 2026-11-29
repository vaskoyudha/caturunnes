import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { RUNDOWN_ITEMS, TIMELINE_ITEMS } from '../data/tournamentData';

/**
 * Chunky neo-brutalist downward arrow head SVG that caps each vertical flow segment
 * between timeline steps so the sequence reads unmistakably top-to-bottom.
 */
function DownFlowArrowHead({
  fill,
}: {
  fill: string;
}) {
  return (
    <svg
      width="20"
      height="14"
      viewBox="0 0 20 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 -mt-[1px]"
      aria-hidden="true"
    >
      <path
        d="M2.5 2H17.5L10 12L2.5 2Z"
        fill={fill}
        stroke="#161616"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Small crisp rightward pointer connecting each numbered node on the flow spine
 * directly into its milestone card.
 */
function BranchPointer({ fill }: { fill: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path d="M0 7H7" stroke="#161616" strokeWidth="2.5" />
      <path
        d="M5.5 2.5L12 7L5.5 11.5V2.5Z"
        fill={fill}
        stroke="#161616"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TimelineSection() {
  const [scheduleTab, setScheduleTab] = useState<'timeline' | 'rundown'>('timeline');
  const [activeTimelineIdx, setActiveTimelineIdx] = useState<number>(0);
  const [activeRundownIdx, setActiveRundownIdx] = useState<number>(0);

  const activeTimeline = TIMELINE_ITEMS[activeTimelineIdx] ?? TIMELINE_ITEMS[0];

  const handleStepChange = (delta: number) => {
    setActiveTimelineIdx((prev) =>
      Math.max(0, Math.min(TIMELINE_ITEMS.length - 1, prev + delta))
    );
  };

  return (
    <div className="space-y-4">
      {/* Header Row: Tilted Poster Plaque + Interactive Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="-rotate-1 rounded-xl border-[3px] border-[#161616] bg-[#FFD426] px-4 py-1.5 shadow-[4px_4px_0_#161616]">
          <h2 className="font-poster text-base sm:text-lg text-[#161616]">
            TIMELINE
          </h2>
        </div>

        <div
          className="inline-flex rounded-lg border-2 border-[#161616] bg-white p-0.5"
          role="tablist"
          aria-label="Pilih tampilan jadwal"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scheduleTab === 'timeline'}
            onClick={() => setScheduleTab('timeline')}
            className={`rounded-md px-2.5 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              scheduleTab === 'timeline'
                ? 'bg-[#161616] text-white'
                : 'text-[#161616]/75 hover:text-[#161616]'
            }`}
          >
            Linimasa
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scheduleTab === 'rundown'}
            onClick={() => setScheduleTab('rundown')}
            className={`rounded-md px-2.5 py-1 text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              scheduleTab === 'rundown'
                ? 'bg-[#161616] text-white'
                : 'text-[#161616]/75 hover:text-[#161616]'
            }`}
          >
            Hari-H
          </button>
        </div>
      </div>

      {scheduleTab === 'timeline' ? (
        <div>
          {/* Connected Arrow-Flow Timeline */}
          <ol className="relative" aria-label="Alur linimasa kompetisi">
            {TIMELINE_ITEMS.map((item, idx) => {
              const isSelected = idx === activeTimelineIdx;
              const isPassed = idx < activeTimelineIdx;
              const isLast = idx === TIMELINE_ITEMS.length - 1;

              const nodeBg = isSelected
                ? 'bg-[#FFD426] text-[#161616]'
                : isPassed
                ? 'bg-[#41CC2B] text-[#161616]'
                : 'bg-white text-[#161616]';

              const arrowFill = isPassed
                ? '#41CC2B'
                : isSelected
                ? '#FFD426'
                : '#FFFFFF';

              const stemColor = isPassed
                ? 'bg-[#41CC2B] border-[#161616]'
                : isSelected
                ? 'bg-[#FFD426] border-[#161616]'
                : 'bg-[#EAE2CC] border-[#161616]/70';

              return (
                <li key={item.id} className="flex items-stretch">
                  {/* Left Arrow-Flow Rail */}
                  <div className="flex w-10 shrink-0 flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setActiveTimelineIdx(idx)}
                      aria-label={`Pilih tahap ${idx + 1}: ${item.title}`}
                      className={`poster-btn mt-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[2.5px] border-[#161616] font-mono text-xs font-extrabold shadow-[2px_2px_0_#161616] cursor-pointer ${nodeBg}`}
                    >
                      {isPassed ? (
                        <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                      ) : (
                        `0${idx + 1}`
                      )}
                    </button>

                    {!isLast && (
                      <div className="flex flex-1 flex-col items-center py-0.5">
                        <div
                          className={`w-[5px] flex-1 min-h-[28px] border-x-[1.5px] transition-colors duration-200 ${stemColor}`}
                        />
                        <DownFlowArrowHead fill={arrowFill} />
                      </div>
                    )}
                  </div>

                  {/* Horizontal Pointer into Card */}
                  <div className="mt-[23px] flex shrink-0 items-start pr-1">
                    <BranchPointer
                      fill={isSelected ? '#41CC2B' : isPassed ? '#41CC2B' : '#FFFFFF'}
                    />
                  </div>

                  {/* Milestone Card */}
                  <div className={`min-w-0 flex-1 ${isLast ? 'pb-1' : 'pb-3.5'}`}>
                    <button
                      type="button"
                      onClick={() => setActiveTimelineIdx(idx)}
                      className={`poster-btn w-full text-left rounded-2xl border-[2.5px] border-[#161616] px-3.5 py-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#41CC2B] text-[#161616] shadow-[4px_4px_0_#161616]'
                          : isPassed
                          ? 'bg-[#E9F9E5] text-[#161616] shadow-[2px_2px_0_#161616]'
                          : 'bg-white text-[#161616] hover:bg-[#F8F5EC] shadow-[2px_2px_0_#161616]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-[11px] font-extrabold leading-tight">
                          {item.dateLabel}
                        </span>
                        <span className="text-[11px] font-extrabold opacity-80 whitespace-nowrap shrink-0">
                          {item.status === 'aktif'
                            ? 'Dibuka'
                            : item.status === 'hari-h'
                            ? 'Hari-H'
                            : 'Terjadwal'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-extrabold leading-snug">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs font-medium leading-relaxed opacity-85">
                        {item.description}
                      </p>
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Interactive Step-by-Step Detail Bar */}
          <div className="mt-3 rounded-2xl border-[2.5px] border-[#161616] bg-white p-3.5 shadow-[3px_3px_0_#161616]">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#161616]/15">
              <span className="font-mono text-[11px] font-extrabold text-[#1560DB] tabular-nums">
                TAHAP 0{activeTimelineIdx + 1} / 0{TIMELINE_ITEMS.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepChange(-1)}
                  disabled={activeTimelineIdx === 0}
                  aria-label="Tahap sebelumnya"
                  className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#161616] bg-[#F4EFE0] text-[#161616] disabled:opacity-35 hover:bg-[#FFD426] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepChange(1)}
                  disabled={activeTimelineIdx === TIMELINE_ITEMS.length - 1}
                  aria-label="Tahap berikutnya"
                  className="flex h-7 w-7 items-center justify-center rounded-md border-2 border-[#161616] bg-[#FFD426] text-[#161616] disabled:opacity-35 hover:bg-[#41CC2B] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs font-extrabold text-[#161616]">
              {activeTimeline.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#161616]/80">
              {activeTimeline.detailNote}
            </p>
          </div>
        </div>
      ) : (
        /* Hari-H Rundown with matching Arrow Flow */
        <ol className="relative" aria-label="Susunan acara Hari-H">
          {RUNDOWN_ITEMS.map((item, idx) => {
            const isSelected = idx === activeRundownIdx;
            const isPassed = idx < activeRundownIdx;
            const isLast = idx === RUNDOWN_ITEMS.length - 1;

            const nodeBg = isSelected
              ? 'bg-[#E84118] text-white'
              : isPassed
              ? 'bg-[#FFD426] text-[#161616]'
              : 'bg-white text-[#161616]';

            const arrowFill = isPassed
              ? '#FFD426'
              : isSelected
              ? '#E84118'
              : '#FFFFFF';

            const stemColor = isPassed
              ? 'bg-[#FFD426] border-[#161616]'
              : isSelected
              ? 'bg-[#E84118] border-[#161616]'
              : 'bg-[#EAE2CC] border-[#161616]/70';

            return (
              <li key={item.time} className="flex items-stretch">
                {/* Left Arrow-Flow Rail */}
                <div className="flex w-9 shrink-0 flex-col items-center">
                  <button
                    type="button"
                    onClick={() => setActiveRundownIdx(idx)}
                    aria-label={`Pilih sesi ${idx + 1}: ${item.session}`}
                    className={`poster-btn mt-2.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#161616] font-mono text-[11px] font-extrabold shadow-[2px_2px_0_#161616] cursor-pointer ${nodeBg}`}
                  >
                    0{idx + 1}
                  </button>

                  {!isLast && (
                    <div className="flex flex-1 flex-col items-center py-0.5">
                      <div
                        className={`w-[4px] flex-1 min-h-[20px] border-x border-[#161616]/80 transition-colors duration-200 ${stemColor}`}
                      />
                      <DownFlowArrowHead fill={arrowFill} />
                    </div>
                  )}
                </div>

                {/* Horizontal Pointer */}
                <div className="mt-[19px] flex shrink-0 items-start pr-1">
                  <BranchPointer
                    fill={isSelected ? '#FFD426' : isPassed ? '#FFD426' : '#FFFFFF'}
                  />
                </div>

                {/* Rundown Card */}
                <div className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-2.5'}`}>
                  <button
                    type="button"
                    onClick={() => setActiveRundownIdx(idx)}
                    className={`w-full text-left rounded-xl border-[2.5px] border-[#161616] px-3 py-2.5 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#FFD426] text-[#161616] shadow-[3px_3px_0_#161616]'
                        : 'bg-white text-[#161616] hover:bg-[#F8F5EC] shadow-[2px_2px_0_#161616]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono tabular-nums text-[11px] font-extrabold text-[#1560DB] whitespace-nowrap">
                        {item.time} WIB
                      </span>
                      <span className="text-[11px] font-bold text-[#161616]/70 truncate">
                        {item.area}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-extrabold leading-snug text-[#161616]">
                      {item.session}
                    </p>
                    {isSelected && (
                      <p className="mt-1.5 pt-1.5 border-t border-[#161616]/20 text-xs font-medium text-[#161616]/85">
                        {item.note}
                      </p>
                    )}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
