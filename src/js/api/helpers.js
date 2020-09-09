export const promisifyObservable = observable => {
    return new Promise((resolve, reject) => {
        observable.subscribe(resolve, reject)
    })
}