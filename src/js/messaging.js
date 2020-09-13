import logger from './logger'
import { store, setPcLock, setStore } from './store'

const MEDIA_INFO_BROADCAST_INTERVAL = 5000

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
        pcLock,
        loaded,
    } = store

    if(!loaded) return

    const mediaInfo = playerManager.getMediaInformation()

    const { tracks } = mediaInfo || {}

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
        pcLock,
    }

    if (subscriber) {
        sendMessage({ type, data, subscriber })
    } else {
        broadcastMessage({ type, data })
    }
}

export const broadcastContentId = () => {
    const { content, mediaId } = store

    if (!content) return

    broadcastMessage({
        type: 'CURRENT_CONTENT',
        data: { contentId: content.id, mediaId },
    })
}

export const requestPcUnlock = ({ contentId, title }) => {
    setPcLock({
        isLocked: true,
        contentId,
        title,
    })

    sendMediaInfoToSubscriber()
}

export const broadcastCurrentPosition = () => {
    broadcastMessage({
        type: 'CURRENT_POSITION',
        data: {
            currentTime: store.currentTime,
            duration: store.duration,
        }
    })
}

const handleSeek = (position) => {
    const { playerManager, isDynamicStream } = store
    if(!playerManager) return

    if(isDynamicStream) {
        const liveSeekableRange = playerManager.getLiveSeekableRange()
        playerManager.seek(position + liveSeekableRange.start)
    } else {
        playerManager.seek(position)
    }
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

        const { type = '', data: payload = {} } = data

        switch (type) {
            case 'GET_CURRENT_MEDIA': {
                logger.info('Handle GET_CURRENT_MEDIA')
                sendMediaInfoToSubscriber(senderId)
                break
            }
            case 'SEEK_REQUEST': {
                handleSeek(payload.position)
                break
            }
            case 'SET_PC_LEVEL': {
                setStore({ pcLevel: payload.pcLevel })
                break
            }
            case 'SELECT_AUDIO_TRACK': {
                logger.info('< SELECT_AUDIO_TRACK >', payload)
                const audioTracksManager = store.playerManager.getAudioTracksManager()
                // Set the first matching language audio track to be active
                audioTracksManager.setActiveByLanguage(payload.language)

                logger.info('<> ACTIVE <>', audioTracksManager.getActiveTrack())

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
    }, MEDIA_INFO_BROADCAST_INTERVAL)
}