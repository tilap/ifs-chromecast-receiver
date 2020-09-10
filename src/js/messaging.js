import logger from './logger'
import { store } from './store'

let mediaInfoBroadcastInterval

export const MESSAGE_CHANNEL = 'urn:x-cast:com.reactnative.googlecast.voltmobile'
export const subscribers = new Map()

export const broadcastMessage = ({ type, data }) => {
    const { context } = store

    if (!context || !type || subscribers.size === 0) return

    Array.from(subscribers.keys()).forEach(subscriber => {
        context.sendCustomMessage(MESSAGE_CHANNEL, subscriber, { type, data })
    })
}

export const sendMessage = ({ type, data, subscriber }) => {
    const { context } = store

    if (!context || !type || subscriber) return

    context.sendCustomMessage(MESSAGE_CHANNEL, subscriber, { type, data })
}

export const sendMediaInfoToSubscriber = subscriber => {
    const {
        playerManager,
        playbackType,
        contentId,
        mediaId,
        isTrailer,
        isRollingBuffer,
        isStartOver,
        contentType,
        duration,
        loaded
    } = store

    if(!loaded) return

    const mediaInfo = playerManager.getMediaInformation()

    const { tracks } = mediaInfo

    const type = 'CURRENT_MEDIA'
    const data = {
        duration,
        contentType,
        playbackType,
        contentId,
        mediaId,
        isTrailer,
        isRollingBuffer,
        isStartOver,
        tracks,
    }

    if (subscriber) {
        sendMessage({ type, data, subscriber })
    } else {
        broadcastMessage({ type, data })
    }
}

export const broadcastContentId = () => {
    const { content, mediaId, loaded } = store

    if (!content || !loaded) return

    broadcastMessage({
        type: 'CURRENT_CONTENT',
        data: { contentId: content.id, mediaId },
    })
}

export const attachMessageListeners = () => {
    const { context } = store

    context.addEventListener(
        cast.framework.system.EventType.SENDER_CONNECTED,
        // type, target, g, defaultPrevented, data, senderId, userAgent
        ({ senderId }) => {
            logger.info('[chromecast] Sender connected', senderId)
            subscribers.set(senderId, Date.now())
            sendMediaInfoToSubscriber()
        },
    )

    context.addEventListener(
        cast.framework.system.EventType.SENDER_DISCONNECTED,
        ({ senderId }) => {
            logger.info('remove senderId', senderId)
            subscribers.delete(senderId)
        },
    )

    context.addCustomMessageListener(MESSAGE_CHANNEL, ({ data, senderId }) => {
        logger.info('received message', data)

        const { type = '' } = data

        switch (type) {
            case 'GET_CURRENT_MEDIA': {
                logger.info('Handle GET_CURRENT_MEDIA')
                sendMediaInfoToSubscriber(senderId)
                break
            }
            default:
                logger.info('Message not handled', { data, senderId, type })
        }
    })
}

export const initPeriodicMediaInfoBroadcast = () => {
    if(mediaInfoBroadcastInterval) {
        clearInterval(mediaInfoBroadcastInterval)
    }

    mediaInfoBroadcastInterval = setInterval(() => {
        sendMediaInfoToSubscriber()
    }, 5000)
}