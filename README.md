# Cast receiver

## Install

```sh
git clone ssh://git@git.ifeelsmart.net:7999/volt/chromecast-receiver-poc.git
yarn install
```

## Usage

## Development

Start the webpack in dev mode with js hot reload.

```sh
yarn run dev:partner
```

If change is done in html you need to reload manually.

## Build

When building, you have to choose a client (partner for example). The whole app is output in the `dist` folder. (we don't build every client ).

```sh
yarn run build:partner
```

Environement variables:

| name              | required | default                   | note                                           |
|-------------------|----------|---------------------------|------------------------------------------------|
| CLIENT            | yes      |                           | `partner` or ?                                 |
| BUILD_VERSION     | no       | version from package.json | Only for UI                                    |
| WITH_DEV_TOOLS    | no       |                           | `1`, `yes` or `true` to enable debug on screen |

Examples:

```WITH_DEV_TOOLS=1 BUILD_VERSION=1.2.3 CLIENT=partner yarn run build && make deploy-partner```

Will bundle the app with devtools for Partner and display a version 1.2.3.

## Deploy

For dev purpose, you can deploy on IFeelSmart server with [Makefile](./docs/Deploy-at-IFS.md) to push the build folder content to
an IFS server (with google chromecast app targetting them).
