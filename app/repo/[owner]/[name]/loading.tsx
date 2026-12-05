import SiteNav from '@/app/components/SiteNav'

export default function Loading() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav />
      <main
        className="pv-main mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-5 py-10 sm:py-12"
        aria-busy="true"
      >
        <section className="pv-card p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <p className="pv-eyebrow">Repository</p>
              <div className="pv-skeleton h-8 w-full max-w-sm" />
              <div className="pv-skeleton h-4 w-full max-w-xl" />
              <div className="flex flex-wrap gap-2 pt-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="pv-skeleton h-6 w-20 !rounded-full" />
                ))}
              </div>
            </div>
            <div className="pv-skeleton h-10 w-36 shrink-0 !rounded-[10px]" />
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="pv-card p-4">
              <div className="pv-skeleton h-7 w-20" />
              <div className="pv-skeleton mt-2 h-3.5 w-24" />
            </div>
          ))}
        </section>

        <section
          className="pv-card flex flex-col items-center gap-2 px-6 py-10 text-center"
          role="status"
        >
          <span className="pv-spinner pv-spinner-light" aria-hidden="true" />
          <p className="mt-2 text-[15px] font-medium text-white">Reading public repository data</p>
          <p className="pv-muted text-[13px]">
            Loading contributors, merged pull requests, and language breakdown.
          </p>
        </section>

        <section className="pv-card overflow-hidden">
          <div className="border-b border-[#1c222c] px-5 py-4 sm:px-6">
            <div className="pv-skeleton h-5 w-40" />
          </div>
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-[#1c222c] px-5 py-3.5 last:border-b-0 sm:px-6"
            >
              <div className="pv-skeleton h-4 w-6" />
              <div className="pv-skeleton h-10 w-10 shrink-0 !rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="pv-skeleton h-4 w-1/3" />
                <div className="pv-skeleton h-3 w-1/2" />
              </div>
              <div className="pv-skeleton h-6 w-16 !rounded-full" />
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
