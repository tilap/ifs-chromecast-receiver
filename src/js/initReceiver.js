import { Constants } from 'client-api'
import { initApi, getPlaybackUrl, getCurrentContent } from './api'
import { store, setStore } from './store'

import * as tracking from './tracking'

/* global cast */

const MESSAGE_CHANNEL = 'urn:x-cast:com.reactnative.googlecast.voltmobile'

const initReceiver = ({ logger }) => {
    // ---------------------------------------------------------------
    // Player
    // ---------------------------------------------------------------
    const context = cast.framework.CastReceiverContext.getInstance()

    const playerManager = context.getPlayerManager()

    setStore({
        playerManager,
    })

    playerManager.addEventListener(cast.framework.events.EventType.ERROR, data => {
        logger.info('Error', data)
    })

    const playbackConfig = new cast.framework.PlaybackConfig()
    playbackConfig.protectionSystem = cast.framework.ContentProtection.WIDEVINE

    playbackConfig.licenseRequestHandler = requestInfo => {
        requestInfo.withCredentials = false
    }

    playerManager.setMessageInterceptor(cast.framework.messages.MessageType.LOAD, request => {
        // castDebugLogger.info(LOG_TAG, 'Intercepting load request');
        logger.info('Intercepting load request')

        return new Promise(resolve => {
            const { auth, config, ...customData } = request.media.customData

            setStore({ ...customData, mediaId: request.media.contentId })

            initApi({
                config,
                auth,
            })
                .then(() => getCurrentContent())
                .then(({ content, nextProgram }) => {
                    if (!content) {
                        throw new Error('unknow content')
                    }

                    setStore({
                        content,
                        nextProgram,
                    })

                    getPlaybackUrl().then(
                        result => {
                            // DRM
                            playerManager.getPlaybackConfig().licenseUrl = result.licenseUrl

                            setStore({
                                sessionId: result.sessionId,
                            })

                            if (store.playbackType === Constants.playbackType.liveNow) {
                                request.media.streamType = cast.framework.messages.StreamType.LIVE
                            }

                            request.media.contentUrl = result.url

                            // set to true when playback starts
                            setStore({
                                loaded: false,
                            })

                            logger.info('Intercepting LOAD request done')
                            resolve(request)
                        },
                        err => {
                            logger.info('((( ERROR )))', err)
                        },
                    )
                })
        })
    })

    const subscribers = new Map()

    const sendMediaInfoToSubscriber = () => {
        if (subscribers.size === 0) {
            logger.info('sendMediaInfoToSubscriber cancelled (no user connected)')
            return false
        }

        const mediaInfo = playerManager.getMediaInformation()

        if (store.playbackType === Constants.playbackType.liveNow) {
            const liveSeekableRange = playerManager.getLiveSeekableRange()
            mediaInfo.duration = liveSeekableRange.end - liveSeekableRange.start
        }

        const {
            customData: {
                contentType,
                playbackType,
                mediaId,
                isTrailer,
                isRollingBuffer,
                isStartOver,
              },
              tracks,
        } = mediaInfo

        const payload = {
            type: 'CURRENT_MEDIA',
            data: {
                duration: mediaInfo.duration,
                contentType,
                playbackType,
                contentId: store.content ? store.content.id : undefined,
                mediaId,
                isTrailer,
                isRollingBuffer,
                isStartOver,
                tracks,
            },
        }

        Array.from(subscribers.keys()).forEach(subscriber => {
            context.sendCustomMessage(MESSAGE_CHANNEL, subscriber, payload)
            logger.info('sendMediaInfoToSubscriber with data', { subscriber })
        })

        return true
    }

    playerManager.addEventListener(cast.framework.events.EventType.PAUSE, () => {
        tracking.pause()
        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.PLAY, () =>
        sendMediaInfoToSubscriber(),
    )

    playerManager.addEventListener(cast.framework.events.EventType.PLAYING, () => {
        if (store.loaded) {
            return
        }

        setStore({
            loaded: true,
        })

        let seekTime = 0

        if (store.startPosition) {
            seekTime = store.startPosition
        } else {
            if (
                store.playbackType === Constants.playbackType.liveNow &&
                Number.isFinite(store.duration)
            ) {
                seekTime = store.duration
            }
        }

        playerManager.seek(seekTime)
    })

    playerManager.addEventListener(cast.framework.events.EventType.MEDIA_FINISHED, () => {
        setStore({
            loaded: false,
        })

        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.PLAYER_LOAD_COMPLETE, data => {
        if (store.playbackType === Constants.playbackType.liveNow) {
            const liveSeekableRange = playerManager.getLiveSeekableRange()
            const duration = liveSeekableRange.end - liveSeekableRange.start

            if (duration) {
                setStore({
                    duration,
                })
            }
        } else {
          setStore({
            duration: data.media.duration,
          })
        }

        tracking.start()
        sendMediaInfoToSubscriber()
    })

    playerManager.addEventListener(cast.framework.events.EventType.TIME_UPDATE, data => {
        tracking.progress({ position: data.currentMediaTime })
    })

    playerManager.addEventListener(cast.framework.events.EventType.REQUEST_SEEK, data => {
        tracking.seek({ position: data.requestData.currentTime })
    })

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

    context.start({ playbackConfig })
}

export default initReceiver
