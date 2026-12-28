<script lang="ts">
  // A Magnetic Force on a Wire figure, inside the shared frame that adds the
  // chart title and the answer key: the pieces from ./figure.ts, drawn in
  // order, back to front, then the labels. Forces are the shared vector
  // arrows; the current and the field have their own small arrowheads. On
  // slides the field is teal, the current amber and the forces purple; in
  // black and white the × and •, the arrowheads and the labels tell them apart.
  import FigureFrame from '$shared/FigureFrame.svelte'
  import DimensionLine from '$lib/shared/DimensionLine.svelte'
  import FigureLabel from '$lib/shared/FigureLabel.svelte'
  import Support from '$lib/shared/Support.svelte'
  import VectorArrow from '$lib/shared/VectorArrow.svelte'
  import { SANS, palette } from '$lib/shared/figure'
  import { LABEL_SIZE } from '$lib/shared/layout'
  import { arrow, VECTOR_WIDTH } from '$lib/shared/vector'
  import { answerLines } from './force'
  import { buildFigure, describe, type Fill, type Look, type Role } from './figure'
  import type { MagneticSettings } from './settings'

  let { settings, svg = $bindable() }: { settings: MagneticSettings; svg?: SVGSVGElement } = $props()

  const fig = $derived(buildFigure(settings))
  const p = $derived(palette(settings.color))
  const baseline = LABEL_SIZE * 0.35

  const colorOf = $derived<Record<Role, string>>({
    ink: p.ink,
    current: settings.color ? p.wire : p.ink,
    field: p.field,
    force: p.vector,
  })
  const fills = $derived<Record<Fill, string>>({
    surface: p.surface,
    object: p.object,
    north: p.north,
    south: p.south,
    white: '#fff',
  })
  const looks = $derived<Record<Look, { stroke: string; width: number; dash?: string }>>({
    wire: { stroke: p.ink, width: 4 },
    rail: { stroke: p.ink, width: 5 },
    thread: { stroke: p.ink, width: 1.8 },
    ref: { stroke: p.ink, width: 1.3, dash: '6 4' },
    arc: { stroke: p.ink, width: 1.5 },
    field: { stroke: p.field, width: 1.4 },
    outline: { stroke: p.ink, width: 2 },
  })
  const vectors = $derived(fig.pieces.flatMap((piece) => (piece.t === 'vector' ? [arrow(piece.v)] : [])))
  /** A field mark's half size: a × is two strokes, a • a dot. */
  const MARK = 6
</script>

<FigureFrame
  bind:svg
  width={fig.width}
  height={fig.height}
  label={describe(settings)}
  title={settings.titleMode === 'text' ? settings.title : ''}
  answerKey={settings.answerKey ? answerLines(settings).join('\n') : ''}
>
  {#each fig.pieces as piece}
    {#if piece.t === 'line'}
      {@const look = looks[piece.look]}
      <line
        x1={piece.s.x1}
        y1={piece.s.y1}
        x2={piece.s.x2}
        y2={piece.s.y2}
        stroke={look.stroke}
        stroke-width={look.width}
        stroke-dasharray={look.dash}
        stroke-linecap={look.dash ? 'butt' : 'round'}
      />
    {:else if piece.t === 'path'}
      {@const look = looks[piece.look]}
      <path d={piece.d} fill="none" stroke={look.stroke} stroke-width={look.width} />
    {:else if piece.t === 'poly'}
      <polygon points={piece.points.map((c) => `${c.x},${c.y}`).join(' ')} fill={fills[piece.fill]} stroke={p.ink} stroke-width="2" stroke-linejoin="round" />
      {#if piece.shade}
        <!-- The top and side of a magnet, a little lighter than its front, so it reads as a block. -->
        <polygon points={piece.points.map((c) => `${c.x},${c.y}`).join(' ')} fill="#fff" opacity="0.3" />
      {/if}
    {:else if piece.t === 'endOn'}
      {@const color = colorOf[piece.role]}
      <circle cx={piece.at.x} cy={piece.at.y} r={piece.r} fill={fills[piece.fill]} stroke={piece.role === 'force' ? color : p.ink} stroke-width={piece.r > 5 ? 2.5 : 0} />
      {#if piece.r <= 5}<circle cx={piece.at.x} cy={piece.at.y} r={piece.r} fill={p.ink} />{/if}
      {#if piece.mark === 'dot'}
        <circle cx={piece.at.x} cy={piece.at.y} r={piece.r * 0.3} fill={color} />
      {:else if piece.mark === 'cross'}
        {@const d = piece.r * 0.55}
        <g stroke={color} stroke-width="2.5" stroke-linecap="round">
          <line x1={piece.at.x - d} y1={piece.at.y - d} x2={piece.at.x + d} y2={piece.at.y + d} />
          <line x1={piece.at.x - d} y1={piece.at.y + d} x2={piece.at.x + d} y2={piece.at.y - d} />
        </g>
      {/if}
    {:else if piece.t === 'fieldMark'}
      {#if piece.mark === 'dot'}
        <circle cx={piece.at.x} cy={piece.at.y} r="3.6" fill={p.field} />
      {:else}
        <g stroke={p.field} stroke-width="2" stroke-linecap="round">
          <line x1={piece.at.x - MARK} y1={piece.at.y - MARK} x2={piece.at.x + MARK} y2={piece.at.y + MARK} />
          <line x1={piece.at.x - MARK} y1={piece.at.y + MARK} x2={piece.at.x + MARK} y2={piece.at.y - MARK} />
        </g>
      {/if}
    {:else if piece.t === 'head'}
      <polygon
        points="0,0 {-piece.size},{-piece.size * 0.45} {-piece.size},{piece.size * 0.45}"
        fill={colorOf[piece.role]}
        transform="translate({piece.at.x} {piece.at.y}) rotate({piece.angle})"
      />
    {:else if piece.t === 'vector'}
      <VectorArrow v={piece.v} color={p.vector} halo={false} />
    {:else if piece.t === 'halos'}
      {#each vectors as a}
        <line x1={a.shaft.x1} y1={a.shaft.y1} x2={a.shaft.x2} y2={a.shaft.y2} stroke="#fff" stroke-width={VECTOR_WIDTH + 5} stroke-linecap="round" />
        <polygon points={a.head.map((c) => `${c.x},${c.y}`).join(' ')} fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round" />
      {/each}
    {:else if piece.t === 'sign'}
      <!-- Drawn as strokes, so it sits exactly where it's put in every font. -->
      <g stroke={p.ink} stroke-width="2.5" stroke-linecap="round">
        <line x1={piece.at.x - 7} y1={piece.at.y} x2={piece.at.x + 7} y2={piece.at.y} />
        {#if piece.plus}<line x1={piece.at.x} y1={piece.at.y - 7} x2={piece.at.x} y2={piece.at.y + 7} />{/if}
      </g>
    {:else if piece.t === 'letter'}
      <text x={piece.at.x} y={piece.at.y} text-anchor="middle" font-family={SANS} font-size="34" font-weight="bold" fill={p[piece.fill]}>{piece.text}</text>
    {:else if piece.t === 'support'}
      <Support support={piece.support} ink={p.ink} />
    {:else if piece.t === 'dim'}
      <DimensionLine m={piece.s} color={p.ink} />
    {/if}
  {/each}

  {#each fig.labels as l}
    <FigureLabel label={l.label} x={l.at.x} y={l.at.y + baseline} size={LABEL_SIZE} color={colorOf[l.role]} italic={l.italic} />
  {/each}
</FigureFrame>
