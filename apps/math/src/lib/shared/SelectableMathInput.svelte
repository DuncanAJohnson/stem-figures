<script lang="ts">
  // Kept so existing imports still work: MathInput itself now lets a teacher
  // highlight a value with the mouse and type over it.
  import MathInput from './MathInput.svelte'

  let { value = $bindable(''), ...rest }: { value?: string; [attribute: string]: unknown } = $props()
</script>

<MathInput bind:value {...rest} />
