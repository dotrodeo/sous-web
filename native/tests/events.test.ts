import { describe, expect, it, vi } from 'vitest'
import { createEventParser, followEvents, type EventStreamOptions } from '../src/lib/events'

describe('createEventParser', () => {
    it('reads events split anywhere, and skips heartbeats', () => {
        const stream = 'retry: 10000\n\n: ping\n\ndata: {"a":1}\r\n\r\ndata:x\ndata: y\n\n'
        for (const size of [1, 7, stream.length]) {
            const seen: string[] = []
            const feed = createEventParser((data) => seen.push(data))
            for (let i = 0; i < stream.length; i += size) feed(stream.slice(i, i + size))
            expect(seen).toEqual(['{"a":1}', 'x\ny'])
        }
    })
})

describe('followEvents', () => {
    const encode = (text: string) => new TextEncoder().encode(text)
    /** A response that sends the text, then ends or stays open until aborted. */
    const stream = (text: string, signal?: AbortSignal) =>
        new Response(
            new ReadableStream({
                start(controller) {
                    controller.enqueue(encode(text))
                    if (!signal) controller.close()
                    else signal.addEventListener('abort', () => controller.error(new Error('gone')))
                },
            }),
        )

    it('reconnects with a fresh token after refusals, drops and silence', async () => {
        const controller = new AbortController()
        let tokens = 0
        const onEvent = vi.fn()
        const onOpen = vi.fn()
        const fetch = vi
            .fn<EventStreamOptions['fetch']>()
            .mockResolvedValueOnce(new Response('', { status: 401 }))
            .mockRejectedValueOnce(new Error('no network'))
            .mockResolvedValueOnce(stream('data: {"type":"user_update"}\n\ndata: junk\n\n'))
            // Goes quiet; dropped after silenceMs.
            .mockImplementationOnce(async (_url, { signal }) => stream(': hi\n\n', signal))
            .mockImplementation(async (_url, { signal }) => {
                controller.abort()
                return stream('data: {"type":"pantry_update"}\n\n', signal)
            })
        await followEvents({
            url: 'https://api.test/events/7',
            getToken: async () => `t${++tokens}`,
            fetch,
            signal: controller.signal,
            onEvent,
            onOpen,
            silenceMs: 20,
            retryMs: 1,
        })
        expect(fetch.mock.calls.map(([, init]) => init.headers.Authorization)).toEqual(
            [1, 2, 3, 4, 5].map((n) => `Bearer t${n}`),
        )
        expect(onOpen.mock.calls.length).toBeGreaterThanOrEqual(2)
        expect(onEvent.mock.calls[0]).toEqual([{ type: 'user_update' }])
    })
})
