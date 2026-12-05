import SiteNav from '@/app/components/SiteNav'

export default function Loading() {
  return (
    <div className="pv flex flex-1 flex-col">
      <SiteNav cta={false} />
      <main
        className="pv-main mx-auto w-full max-w-3xl flex-1 px-5 py-12"
        aria-busy="true"
      >
        <div className="pv-skeleton h-4 w-32" />
        <article className="pv-card mt-6 p-6 sm:p-10">
          <p className="pv-eyebrow">PROVN · Year in review</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-white">
            2026 in merged PRs
          </h1>
          <div className="pv-skeleton mt-3 h-7 w-40" />
          <div className="pv-skeleton mt-5 h-6 w-20 !rounded-full" />

          <div className="my-8 grid grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2">
                <div className="pv-skeleton h-8 w-28" />
                <div className="pv-skeleton h-4 w-36" />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2.5 py-2" role="status">
            <span className="pv-spinner pv-spinner-light" aria-hidden="true" />
            <p className="pv-muted text-[13px]">Reading 2026 merged pull requests…</p>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <div className="pv-skeleton h-3 w-full" />
            <div className="pv-skeleton h-3 w-4/5" />
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <div className="pv-skeleton h-9 w-28 !rounded-[10px]" />
            <div className="pv-skeleton h-9 w-28 !rounded-[10px]" />
            <div className="pv-skeleton h-9 w-24 !rounded-[10px]" />
          </div>
        </article>
      </main>
    </div>
  )
}
