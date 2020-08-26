# Cast receiver

## Install

```sh
git clone ...
yarn install
```

## Usage

## Development

Start the webpack in dev mode with js hot reload. If change is done in html, reload manually:

```sh
yarn run dev:partner
```

## Build & deploy

Build output to /dist.

When building, you have to choose a client (partner for example). The /dist folder will contain the client specific output (we dont output every client at once).

```sh
yarn run build:partner
```

The output bundle is the one to distribute to client.

For dev purpose, you can deploy on IFeelSmart server with [Makefile](./docs/Deploy-at-IFS.md)
