// The iPhone status bar in the installed app (#58). iOS 27 paints it the colour of
// the fixed `.status-strip` (index.html), since a page can no longer draw under it
// without iOS adding a frosted blur. So the strip says which colour the status bar
// should be: brand yellow while a page's yellow header (`.blob`) still reaches the
// top of the screen, so the two read as one shape, and the page colour once it has
// scrolled away. Sets html[data-top-edge="brand" | "canvas"].

export function trackTopEdge(): void {
    const root = document.documentElement
    let frame = 0

    const update = () => {
        frame = 0
        const blob = document.querySelector('.blob')
        const top = blob ? blob.getBoundingClientRect().bottom > 0 : false
        const edge = top ? 'brand' : 'canvas'
        if (root.dataset.topEdge !== edge) root.dataset.topEdge = edge
    }
    const schedule = () => {
        if (!frame) frame = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    // Page changes add or remove the header without scrolling.
    new MutationObserver(schedule).observe(document.getElementById('root') ?? document.body, {
        childList: true,
        subtree: true,
    })
    update()
}
