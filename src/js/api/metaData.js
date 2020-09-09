import { map } from 'rxjs/operators'
import { Constants } from 'client-api'
import { voltApi } from './voltApi'
import logger from '../logger'
import { store } from '../store'

import { promisifyObservable } from './helpers'

const getVod = ({ contentId }) => {
    return promisifyObservable(
        voltApi.metaApi
            .getPrograms(
                {
                    ids: [contentId],
                    isPlatform: true,
                    isVod: true,
                },
                logger,
            )
            .pipe(
                map(result => {
                    if (result[0]) {
                        return { content: result[0] }
                    } else {
                        throw Error('content not found')
                    }
                })
            ),
    )
}

export const getNextLive = ({ channelId, timestamp }) => {
    return promisifyObservable(
        voltApi.metaApi.getLiveAt({ channelIds: [channelId], timestamp }).pipe(
            map(result => {
                return result[channelId]
            }),
        ),
    )
}

export const getLive = ({ contentId, channelId }) => {
    return promisifyObservable(
        voltApi.metaApi
            .getPrograms({
                ids: [contentId],
                isPlatform: true,
                isVod: false,
            })
            .pipe(
                map(result => {
                    if (result[0]) {
                        return { content: result[0] }
                    } else {
                        throw Error('content not found')
                    }
                }),
            ),
    ).then(({ content }) => {
        return getNextLive({ channelId, timestamp: content.endTime }).then(
            nextProgram => ({
                content,
                nextProgram,
            })
        )
    })
}

export const getDvr = ({ contentId }) => {
    return promisifyObservable(
        voltApi.platformApi.recordingsApi
            .getRecordingsData({
                ids: [contentId],
                isSeries: false,
            })
            .pipe(
                map(result => {
                    if (result[0]) {
                        return { content: result[0] }
                    } else {
                        throw Error('content not found')
                    }
                }),
            ),
    )
}

export const getCurrentContent = () => {
    const { contentId, contentType, proxyChannelId } = store

    switch (contentType) {
        case Constants.programType.vod:
            return getVod({ contentId })
        case Constants.programType.live:
            return getLive({ contentId, channelId: proxyChannelId })
        case Constants.programType.dvr:
            return getDvr({ contentId })
        default:
            return Promise.reject()
    }
}

export const getChannelRollingBuffer = () => {
    const { platformChannelId } = store

    return promisifyObservable(
        voltApi.platformApi.channelApi.getRollingBuffer(
            platformChannelId,
            Constants.platform.chrome,
        ),
    )
}
