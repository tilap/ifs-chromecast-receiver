# Cast server

IFS internal code to quickly work on cast receiver. This project will probably be upgraded/replaced with a real react app later.

## Currently

The code in this repo is just a basic html/js rsync with internal development server on https://castrev.ifeelsmart.net/

To make it easy to work with it:

- the code can be deployed in many dist forlder
- each folder is linked to a chromecast app, so developpers can work in parallel
- makefile make it easy (see below)

## Deploy

Makefile bring code push on the good server location. Type make help or read below.

| Command                   | App id   | url                                           |
|---------------------------|----------|-----------------------------------------------|
| `make deploy-partner`     | 898547F7 | https://castrev.ifeelsmart.net/dev-partner/   |
| `make deploy-jasmine`     | 33503A09 | https://castrev.ifeelsmart.net/dev-jasmine/   |
| `make deploy-raiponce`    | B9F72D21 | https://castrev.ifeelsmart.net/dev-raiponce/  |
| `make deploy-qa-partner`  | B0F0E127 | https://castrev.ifeelsmart.net/qa-partner/    |
