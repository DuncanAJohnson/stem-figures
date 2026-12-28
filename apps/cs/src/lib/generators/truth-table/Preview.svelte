<script lang="ts">
  // Truth Tables' picture on the directory: a small table with its steps in
  // color and the arrows that show what each one uses.
  import TruthTableFigure from './TruthTableFigure.svelte'
  import { settings as truthTable } from './settings'

  const settings = truthTable.tidy({ ...truthTable.defaults, expr: 'p ∧ ¬q', middle: 'color', values: 'tf' })
</script>

<TruthTableFigure {settings} />
