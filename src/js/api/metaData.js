import { Constants, Models } from 'client-api'
import { of } from 'rxjs'
import { catchError, map } from 'rxjs/operators'
import logger from '../logger'
import { store } from '../store'

import { promisifyObservable } from './helpers'
import { voltApi } from './voltApi'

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
                }),
                catchError(() =>
                    of({
                        content: new Models.Vod({
                            id: contentId,
                            title: 'Unknown content',
                        }),
                    }),
                ),
            ),
    )
}

export const getNextLive = ({ channelId, timestamp }) => {
    return promisifyObservable(
        voltApi.metaApi.getLiveAt({ channelIds: [channelId], timestamp }).pipe(
            map(result => {
                if (result[channelId]) {
                    return result[channelId]
                } else {
                    throw Error('content not found')
                }
            }),
            catchError(() =>
                of(null)
            ),
        ),
    )
}

export const getLive = ({ contentId, channelId, startTime, endTime, isDynamicStream }) => {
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
                catchError(() =>
                    of({
                        content: new Models.Live({
                            id: contentId,
                            channelId,
                            startTime,
                            endTime,
                            isFillerProgram: true,
                            title: 'Unknown program',
                        }),
                    }),
                ),
            ),
    ).then(({ content }) => {
        return isDynamicStream
            ? getNextLive({ channelId, timestamp: content.endTime }).then(nextProgram => ({
                  content,
                  nextProgram,
              }))
            : { content }
    })
}

export const getDvr = ({ contentId, startTime, endTime, isOngoing }) => {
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
                catchError(() =>
                    of({
                        content: new Models.Dvr({
                            id: contentId,
                            startTime,
                            endTime,
                            status: isOngoing
                                ? Constants.recordingStatus.ongoing
                                : Constants.recordingStatus.completed,
                            title: 'Unknown content',
                        }),
                    }),
                ),
            ),
    )
}

export const getCurrentContent = () => {
    const {
        contentId,
        contentType,
        proxyChannelId,
        startTime,
        endTime,
        isDynamicStream,
        playbackType,
    } = store

    switch (contentType) {
        case Constants.programType.vod:
            return getVod({ contentId })
        case Constants.programType.live:
            return getLive({ contentId, channelId: proxyChannelId, startTime, endTime, isDynamicStream })
        case Constants.programType.dvr:
            return getDvr({
                contentId,
                startTime,
                endTime,
                isOngoing: playbackType === Constants.playbackType.dvrOngoing,
            })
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
