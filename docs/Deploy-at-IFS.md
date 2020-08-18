# Deploy on IFS internal server

We currently have a [server on IFS](https://castrev.ifeelsmart.net) network to host static files. We have different chromecast app to let developper work at the same time.

Makefile brings code from `/dist/` and push it in the right server location depending on the app.

Type make help or read below.

| Command                   | App id   | url                                           |
|---------------------------|----------|-----------------------------------------------|
| `make deploy-partner`     | 898547F7 | https://castrev.ifeelsmart.net/dev-partner/   |
| `make deploy-jasmine`     | 33503A09 | https://castrev.ifeelsmart.net/dev-jasmine/   |
| `make deploy-raiponce`    | B9F72D21 | https://castrev.ifeelsmart.net/dev-raiponce/  |
| `make deploy-qa-partner`  | B0F0E127 | https://castrev.ifeelsmart.net/qa-partner/    |
