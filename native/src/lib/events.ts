// soupi's live updates, read from a streaming fetch. The web app's library for this
// needs a browser, and React Native has no EventSource.
import type { GetToken } from '@shared/api'
import type { SSEEvent } from '@shared/householdEvents'

/** Splits a stream of text into the data of each Server-Sent Event. */
export function createEventParser(onData: (data: string) => void) {
    let buffer = ''
    let data: string[] = []
    return (text: string) => {
        buffer += text
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const raw of lines) {
            const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
            if (line === '') {
                if (data.length > 0) onData(data.join('\n'))
                data = []
            } else if (line.startsWith('data:')) {
                data.push(line.slice(line[5] === ' ' ? 6 : 5))
            }
            // Comments (soupi's heartbeats) and other fields don't matter here.
        }
    }
}

interface StreamResponse {
    ok: boolean
    status: number
    body: ReadableStream<Uint8Array> | null
}

export interface EventStreamOptions {
    url: string
    getToken: GetToken
    fetch: (
        url: string,
        init: { headers: Record<string, string>; signal: AbortSignal },
    ) => Promise<StreamResponse>
    signal: AbortSignal
    onEvent: (event: SSEEvent) => void
    /** The stream is open. Anything may have changed while it wasn't. */
    onOpen: () => void
    /** Reconnect after this long with nothing at all. soupi sends something every 25 s. */
    silenceMs?: number
    retryMs?: number
}

const MAX_RETRY_MS = 30_000

/** Keeps the household's event stream open until the signal aborts. */
export async function followEvents(options: EventStreamOptions): Promise<void> {
    const { signal, retryMs = 2000 } = options
    let failures = 0
    while (!signal.aborted) {
        const opened = await readStream(options).catch(() => false)
        failures = opened ? 0 : failures + 1
        await pause(Math.min(retryMs * 2 ** Math.max(0, failures - 1), MAX_RETRY_MS), signal)
    }
}

/** Reads one connection to its end. Resolves to whether it opened at all. */
async function readStream(options: EventStreamOptions): Promise<boolean> {
    const { url, getToken, fetch, signal, onEvent, onOpen, silenceMs = 60_000 } = options
    const connection = new AbortController()
    const stop = () => connection.abort()
    signal.addEventListener('abort', stop)
    let silence = setTimeout(stop, silenceMs)
    let opened = false
    try {
        const token = await getToken()
        if (!token || connection.signal.aborted) return false
        const res = await fetch(url, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
            signal: connection.signal,
        })
        if (!res.ok || !res.body) return false
        opened = true
        onOpen()
        const parse = createEventParser((data) => {
            const event = parseEvent(data)
            if (event) onEvent(event)
        })
        const decoder = new TextDecoder()
        const reader = res.body.getReader()
        // A read in progress doesn't always notice the abort by itself.
        const cancel = () => void reader.cancel().catch(() => {})
        if (connection.signal.aborted) cancel()
        else connection.signal.addEventListener('abort', cancel)
        while (true) {
            const { done, value } = await reader.read()
            if (done) return true
            clearTimeout(silence)
            silence = setTimeout(stop, silenceMs)
            parse(decoder.decode(value, { stream: true }))
        }
    } catch {
        return opened
    } finally {
        clearTimeout(silence)
        signal.removeEventListener('abort', stop)
        connection.abort()
    }
}

function parseEvent(data: string): SSEEvent | null {
    try {
        return JSON.parse(data) as SSEEvent
    } catch {
        return null
    }
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
        if (signal.aborted) return resolve()
        const done = () => {
            clearTimeout(timer)
            signal.removeEventListener('abort', done)
            resolve()
        }
        const timer = setTimeout(done, ms)
        signal.addEventListener('abort', done)
    })
}
