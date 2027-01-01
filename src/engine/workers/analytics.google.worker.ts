let currentGaId: string | null = null
let gaApiSecret: string | null = null
let currentGameId = 'unknown_game'
let isDebugMode = false

export type GoogleWorkerMessage =
  | { type: 'init'; payload: { gaId: string; gaApiSecret: string; gameId?: string; isDebug?: boolean } }
  | { type: 'update_debug'; payload: { isDebug: boolean } }
  | { type: 'track_pageview'; payload: { url: string; title: string; clientId: string; gameId?: string } }
  | {
      type: 'track_event'
      payload: { action: string; params?: Record<string, string | number | boolean>; clientId: string }
    }

self.onmessage = (event: MessageEvent<GoogleWorkerMessage>) => {
  const msg = event.data
  if (!msg) return

  switch (msg.type) {
    case 'init':
      if (msg.payload?.gaId) {
        currentGaId = msg.payload.gaId
        gaApiSecret = msg.payload.gaApiSecret
        if (msg.payload.gameId) {
          currentGameId = msg.payload.gameId
        }
        isDebugMode = Boolean(msg.payload.isDebug)
      }
      break

    case 'update_debug':
      if (msg.payload) {
        isDebugMode = Boolean(msg.payload.isDebug)
      }
      break

    case 'track_pageview': {
      if (!currentGaId) return
      const gameId = msg.payload.gameId || currentGameId
      const pageViewParams: Record<string, string | number> = {
        page_location: msg.payload.url,
        page_title: msg.payload.title,
        game_id: gameId,
        engagement_time_msec: 100,
      }
      if (isDebugMode) pageViewParams.debug_mode = 1

      sendGA4Event({
        client_id: msg.payload.clientId,
        events: [{ name: 'page_view', params: pageViewParams }],
      })
      break
    }

    case 'track_event': {
      if (!currentGaId) return
      const { action, params, clientId } = msg.payload
      const customEventParams: Record<string, string | number | boolean> = {
        game_id: currentGameId,
        engagement_time_msec: 100,
        ...params,
        traffic_type: 'Reactive 3D Engine',
      }
      if (isDebugMode) customEventParams.debug_mode = 1

      sendGA4Event({
        client_id: clientId,
        events: [{ name: action, params: customEventParams }],
      })
      break
    }

  }
}

function sendGA4Event(bodyObject: Record<string, unknown>): void {
  if (!currentGaId || !gaApiSecret) return

  const url = new URL('https://www.google-analytics.com/mp/collect')
  url.searchParams.set('measurement_id', currentGaId)
  url.searchParams.set('api_secret', gaApiSecret)

  const endpoint = url.toString();
  const jsonBody = JSON.stringify(bodyObject);

  // Используем Blob, чтобы гарантировать отправку чистого текста без искажений браузера
  const blob = new Blob([jsonBody], { type: 'text/plain;charset=UTF-8' });

  fetch(endpoint, {
    method: 'POST',
    mode: 'no-cors',
    body: blob,
  })
  .then(() => console.log('✅ Событие отправлено из воркера (статус скрыт no-cors)'))
  .catch(err => console.error('❌ Ошибка отправки из воркера:', err));
}
