<script lang="ts">
  // Binary Trees' picture on the directory: a search tree with the path to one
  // value shaded.
  import TreeFigure from './TreeFigure.svelte'
  import { settings as binaryTree } from './settings'

  const settings = binaryTree.tidy({ ...binaryTree.defaults, values: '45, 20, 60, 10, 30, 75', shade: ['n0', 'n1', 'n4'] })
</script>

<TreeFigure {settings} />
