import throttle from 'lodash.throttle'
import { Constants } from 'client-api'
import { updatePlaybackData } from 'client-helpers'
import logger from './logger'

import { voltApi, getNextLive } from './api'
import { store, setStore } from './store'
import { broadcastContentId, requestPcUnlock, broadcastCurrentPosition } from './messaging'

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

const checkSwap = (currentTime) => {
    const { content, nextProgram, duration, proxyChannelId, pcLevel, playerManager } = store

    if(!content || !duration || !proxyChannelId) {
        return
    }

    const currentTimestamp = ((Date.now() / 1000) - duration) + currentTime
    const endTimeInSecs = content.endTime / 1000
    
    if(currentTimestamp >= endTimeInSecs) {
        setStore({
            content: nextProgram,
            nextProgram: null,
        })

        broadcastContentId()
    
        if(!nextProgram || nextProgram.isRestricted(pcLevel)) {
            playerManager.stop()
            requestPcUnlock({ contentId: nextProgram ? nextProgram.id : null, title: nextProgram ? nextProgram.title : '' })
        } else {
            const newEndTime = nextProgram.endTime
    
            getNextLive({ channelId: proxyChannelId, timestamp: newEndTime }).then(newNextProgram => {
                setStore({
                    nextProgram: newNextProgram
                })
            })
        }

    }
}

export const progress = throttle(({ position }) => {
    updatePlaybackData({
        position,
    })
    
    if(store.isDynamicStream) {
        const liveSeekableRange = store.playerManager.getLiveSeekableRange()
        // logger.info('liveSeekableRange : ',liveSeekableRange)
        // logger.info('position: ', position)

        position = position - liveSeekableRange.start

        setStore({
            duration: liveSeekableRange.end - liveSeekableRange.start
        })

        checkSwap(position)
    }

    setStore({
        currentTime: position,
    })

    broadcastCurrentPosition()
    
    if(!(progress % voltApi.config.bookmarkFrequency) && store.playbackType === playbackType.vod) {
        voltApi.platformApi.programApi.setBookmark({
            titleId: store.mediaId,
            programType: store.contentType,
            bookmark: position
        }).subscribe()
    }
}, 1000)