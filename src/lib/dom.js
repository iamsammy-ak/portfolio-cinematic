// Small helpers for building markup from the content module.

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapes a value for use in HTML text or a quoted attribute. */
export const esc = value => String(value).replace(/[&<>"']/g, ch => ENTITIES[ch])

/** Joins the results of mapping a list through a template. */
export const each = (list, fn) => list.map(fn).join('')

/** A URL inside the build, whatever folder it is served from. */
export const asset = path => `${import.meta.env.BASE_URL}${path}`

/**
 * The standing figure: a graded base layer and a rim-light layer, stacked.
 * `alt` is only given where the figure is the subject of the frame.
 */
export function figure(variant, { alt = '', depth = 0.5, push = 0.05 } = {}) {
  const hidden = alt ? '' : ' aria-hidden="true"'
  return `
    <div class="figure figure--${variant}" data-depth="${depth}" data-push="${push}"${hidden}>
      <div class="figure__in">
        <picture>
          <source media="(max-width: 700px)" srcset="${asset('img/figure-base-860.webp')}" />
          <img class="figure__base" src="${asset('img/figure-base-1480.webp')}" width="648" height="1480" alt="${esc(alt)}" decoding="async" draggable="false" />
        </picture>
        <picture>
          <source media="(max-width: 700px)" srcset="${asset('img/figure-rim-860.webp')}" />
          <img class="figure__rim" src="${asset('img/figure-rim-1480.webp')}" width="648" height="1480" alt="" decoding="async" draggable="false" />
        </picture>
      </div>
    </div>`
}

/** The heading block every act opens with: slate line, title, optional caption. */
export function actHead(act, { caption = '', level = 2, extra = '' } = {}) {
  return `
    <div class="acthead ${extra}">
      <p class="slate" data-in style="--d:var(--t-type)"><span class="slate__act">Act ${act.numeral}</span><span class="slate__of">of VI</span></p>
      <h${level} class="title" id="act-${act.n}-title" tabindex="-1" data-in style="--d:var(--t-type)">${esc(act.title)}</h${level}>
      ${caption ? `<p class="caption acthead__caption" data-in style="--d:var(--t-type)">${caption}</p>` : ''}
    </div>`
}
