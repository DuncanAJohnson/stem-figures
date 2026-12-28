// Tab types in the boxes a figure's text goes in, instead of moving on to the
// next control. Put it on each one: {@attach typesTab()}. So nobody is stuck
// in a box without a mouse, Escape and then Tab moves on, and Shift+Tab still
// moves back unless the box has its own use for it.

import type { Attachment } from 'svelte/attachments'

type Box = HTMLTextAreaElement | HTMLInputElement

/** `ontab` does something other than type a tab, and takes Shift+Tab (`back`) too. */
export function typesTab(ontab?: (back: boolean) => void): Attachment<Box> {
  return (box) => {
    let leaving = false
    const onkeydown = (e: KeyboardEvent) => {
      if (e.key === 'Shift') return
      if (e.key !== 'Tab') return void (leaving = e.key === 'Escape')
      if (leaving || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || (e.shiftKey && !ontab)) return
      e.preventDefault()
      if (ontab) ontab(e.shiftKey)
      // Typed the way a key would be, so the browser's own undo has it.
      else document.execCommand('insertText', false, '\t')
    }
    const onblur = () => (leaving = false)
    box.setAttribute('aria-description', 'Tab types in this box. To move on, press Escape and then Tab.')
    box.addEventListener('keydown', onkeydown as EventListener)
    box.addEventListener('blur', onblur)
    return () => {
      box.removeEventListener('keydown', onkeydown as EventListener)
      box.removeEventListener('blur', onblur)
    }
  }
}
