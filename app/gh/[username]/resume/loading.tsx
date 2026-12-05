import SiteNav from '@/app/components/SiteNav'

export default function Loading() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav cta={false} />
      <div className="no-print border-b border-white/5">
        <div className="mx-auto flex w-full max-w-[820px] flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="pv-skeleton h-5 w-28" />
          <div className="flex items-center gap-2">
            <div className="pv-skeleton h-8 w-24 !rounded-[10px]" />
            <div className="pv-skeleton h-8 w-24 !rounded-[10px]" />
          </div>
        </div>
      </div>

      <main className="pv-main flex-1 px-4 py-8 sm:py-12" aria-busy="true">
        <article className="pv-card mx-auto w-full max-w-[820px] p-7 sm:p-14">
          <div className="flex items-start justify-between gap-5 sm:gap-6">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <div className="pv-skeleton h-8 w-56" />
              <div className="pv-skeleton h-4 w-full max-w-md" />
              <div className="flex flex-wrap gap-3 pt-1">
                <div className="pv-skeleton h-3.5 w-24" />
                <div className="pv-skeleton h-3.5 w-32" />
                <div className="pv-skeleton h-3.5 w-28" />
              </div>
              <div className="pv-skeleton mt-1 h-4 w-64" />
            </div>
            <div className="pv-skeleton h-14 w-14 shrink-0 !rounded-full sm:h-[72px] sm:w-[72px]" />
          </div>

          <div className="mt-6 flex items-center gap-2.5 border-y border-[#1c222c] py-3.5" role="status">
            <span className="pv-spinner pv-spinner-light" aria-hidden="true" />
            <p className="pv-muted text-[13px]">Building verified GitHub résumé…</p>
          </div>

          <section className="mt-7">
            <div className="pv-skeleton h-3 w-20" />
            <div className="mt-3 flex flex-col gap-2">
              <div className="pv-skeleton h-4 w-full" />
              <div className="pv-skeleton h-4 w-5/6" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-lg border border-[#1c222c] bg-[#080a0e] p-3">
                  <div className="pv-skeleton h-6 w-14" />
                  <div className="pv-skeleton mt-2 h-3 w-24" />
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <div className="pv-skeleton h-3 w-44" />
            <div className="mt-4 flex flex-col gap-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="pv-skeleton h-4 w-44" />
                    <div className="pv-skeleton h-3.5 w-28" />
                  </div>
                  <div className="pv-skeleton h-3.5 w-11/12" />
                  <div className="pv-skeleton h-3.5 w-3/4" />
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <div className="pv-skeleton h-3 w-24" />
            <div className="mt-4 flex flex-col gap-4">
              {[0, 1].map((i) => (
                <div key={i} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-4">
                    <div className="pv-skeleton h-4 w-36" />
                    <div className="pv-skeleton h-3.5 w-24" />
                  </div>
                  <div className="pv-skeleton h-3.5 w-5/6" />
                </div>
              ))}
            </div>
          </section>
        </article>
      </main>
    </div>
  )
}
