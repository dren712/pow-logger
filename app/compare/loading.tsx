import SiteNav from '@/app/components/SiteNav'

export default function Loading() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main
        className="pv-main mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 py-10 sm:py-12"
        aria-busy="true"
      >
        <header>
          <p className="pv-eyebrow">Head-to-head</p>
          <h1 className="mt-2.5 text-[30px] font-bold leading-tight tracking-[-0.03em] text-white sm:text-[36px]">
            Compare two builders
          </h1>
          <p className="pv-muted mt-2 max-w-2xl text-[15px] leading-relaxed" role="status">
            Loading head-to-head GitHub comparison.
          </p>
        </header>

        <section className="pv-card p-5 sm:p-6">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <div className="pv-skeleton h-[46px] w-full !rounded-[10px]" />
            <div className="pv-skeleton h-[46px] w-full !rounded-[10px]" />
            <div className="pv-skeleton h-[46px] w-full sm:w-28 !rounded-[10px]" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="pv-skeleton h-7 w-32 !rounded-full" />
            ))}
          </div>
        </section>

        <section className="pv-card flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-col gap-2">
            <div className="pv-skeleton h-3 w-28" />
            <div className="pv-skeleton h-5 w-56" />
            <div className="pv-skeleton h-3.5 w-44" />
          </div>
          <div className="flex gap-2">
            <div className="pv-skeleton h-9 w-24 !rounded-[10px]" />
            <div className="pv-skeleton h-9 w-20 !rounded-[10px]" />
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="pv-card flex flex-col justify-between p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <div className="pv-skeleton h-16 w-16 shrink-0 !rounded-2xl" />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="pv-skeleton h-5 w-3/4" />
                    <div className="pv-skeleton h-4 w-1/2" />
                    <div className="pv-skeleton h-3 w-2/3" />
                  </div>
                </div>
                <div className="pv-skeleton h-[76px] w-[76px] shrink-0 !rounded-full" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#1c222c] pt-4">
                <div className="pv-skeleton h-9 !rounded-[10px]" />
                <div className="pv-skeleton h-9 !rounded-[10px]" />
              </div>
            </div>
          ))}
        </section>

        <section className="pv-card overflow-hidden">
          <div className="border-b border-[#1c222c] px-5 py-4 sm:px-6">
            <div className="pv-skeleton h-5 w-44" />
            <div className="pv-skeleton mt-2 h-3.5 w-64" />
          </div>
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="border-b border-[#1c222c] px-5 py-4 last:border-b-0 sm:px-6"
            >
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
                <div className="pv-skeleton h-6 w-16" />
                <div className="flex flex-col items-center gap-1.5">
                  <div className="pv-skeleton h-4 w-28" />
                  <div className="pv-skeleton h-3 w-20" />
                </div>
                <div className="pv-skeleton ml-auto h-6 w-16" />
              </div>
              <div className="pv-skeleton mt-3 h-1.5 w-full !rounded-full" />
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
