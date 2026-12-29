export function renderSkeletonCards(count = 3, colsClass = 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3') {
  return `
    <div class="grid ${colsClass} gap-4 col-span-full">
      ${Array.from({ length: count })
        .map(
          () => `
        <div class="card space-y-3 animate-pulse">
          <div class="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70"></div>
          <div class="pt-3 flex gap-2">
            <div class="h-8 flex-1 rounded-xl bg-slate-100 dark:bg-slate-800"></div>
            <div class="h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800"></div>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;
}