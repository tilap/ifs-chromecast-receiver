import throttle from 'lodash.throttle'
import { Constants } from 'client-api'
import { updatePlaybackData } from 'client-helpers'
import logger from './logger'

import { voltApi, getNextLive } from './api'
import { store, setStore } from './store'
import { broadcastContentId } from './messaging'

const { playbackType } = Constants

export const start = () => {
    updatePlaybackData({
        duration: store.duration,
    })

    voltApi.platformApi.playerApi.notifyStartSessionEvent({
        sessionId: store.sessionId,
        timeOffset: store.currentTime,
    }).subscribe()
}


export const pause = () => {
    voltApi.platformApi.playerApi.notifyPauseSessionEvent({
        sessionId: store.sessionId,
        timeOffset: store.currentTime,
    }).subscribe()
}


export const seek = ({ position }) => {
    voltApi.platformApi.playerApi.notifySeekSessionEvent({
        sessionId: store.sessionId,
        timeOffset: position,
        previousTimeOffset: store.currentTime,
    }).subscribe()
}


export const endSession = ({ reason }) => {
    voltApi.platformApi.platformApi.notifyEndSessionEvent({
        sessionId: store.sessionId,
        timeOffset: store.currentTime,
        reason,
    }).subscribe()
}

const checkSwap = () => {
    const { content, nextProgram, currentTime, duration, proxyChannelId } = store

    if(!content || !duration || !nextProgram || !proxyChannelId) {
        return
    }

    const currentTimestamp = ((Date.now() / 1000) - duration) + currentTime
    const endTimeInSecs = content.endTime / 1000
    
    logger.info('- +++++++++++++++++++++++++++++++++++++++++++++++++ -')
    logger.info(' -> currentTimestamp <- ', new Date(currentTimestamp * 1000))
    logger.info(' -> endTime <- ', new Date(endTimeInSecs * 1000))
    logger.info('- +++++++++++++++++++++++++++++++++++++++++++++++++ -')
    
    if(currentTimestamp >= endTimeInSecs) {
        const newEndTime = nextProgram.endTime
        setStore({
            content: nextProgram,
            nextProgram: null,
        })

        logger.info('<><><><><><><><><><><><><><><><><><><><>')
        logger.info('< BROADCAST NEW CONTENT ID')
        logger.info('<><><><><><><><><><><><><><><><><><><><>')
        broadcastContentId()

        getNextLive({ channelId: proxyChannelId, timestamp: newEndTime }).then(newNextProgram => {
            setStore({
                nextProgram: newNextProgram
            })

        })
    }

}

export const progress = throttle(({ position }) => {
    updatePlaybackData({
        position,
    })
    
    setStore({
        currentTime: position,
    })

    if([playbackType.liveNow, playbackType.liveStartOver, playbackType.dvrOngoing].includes(store.playbackType)) {
        checkSwap()
    }
    
    if(!(progress % voltApi.config.bookmarkFrequency) && store.playbackType === playbackType.vod) {
        voltApi.platformApi.programApi.setBookmark({
            titleId: store.mediaId,
            programType: store.contentType,
            bookmark: position
        }).subscribe()
    }
}, 1000)