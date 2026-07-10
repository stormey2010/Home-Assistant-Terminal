FROM node:22-alpine AS terminal_assets
WORKDIR /assets
RUN npm install --omit=dev \
    @xterm/xterm@5.5.0 \
    @xterm/addon-fit@0.10.0 \
    @xterm/addon-web-links@0.11.0

FROM ghcr.io/home-assistant/base:latest

ARG BUILD_ARCH
ARG BUILD_VERSION
ARG TARGETARCH
ARG CLI_VERSION=5.2.0

LABEL \
    io.hass.name="Better Terminal" \
    io.hass.description="A clean terminal with easy clipboard controls." \
    io.hass.type="app" \
    io.hass.arch="${BUILD_ARCH}" \
    io.hass.version="${BUILD_VERSION}"

RUN apk add --no-cache \
    bash \
    curl \
    git \
    jq \
    nano \
    ncurses \
    python3 \
    py3-aiohttp \
    vim

RUN case "${TARGETARCH}" in \
        amd64) cli_arch="amd64" ;; \
        arm64) cli_arch="aarch64" ;; \
        *) echo "Unsupported architecture: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
    && curl -fsSL \
        "https://github.com/home-assistant/cli/releases/download/${CLI_VERSION}/ha_${cli_arch}" \
        -o /usr/local/bin/ha \
    && chmod a+x /usr/local/bin/ha \
    && /usr/local/bin/ha help >/dev/null

WORKDIR /app

COPY --from=terminal_assets /assets/node_modules/@xterm/xterm/lib/xterm.js /app/static/xterm.js
COPY --from=terminal_assets /assets/node_modules/@xterm/xterm/css/xterm.css /app/static/xterm.css
COPY --from=terminal_assets /assets/node_modules/@xterm/addon-fit/lib/addon-fit.js /app/static/addon-fit.js
COPY --from=terminal_assets /assets/node_modules/@xterm/addon-web-links/lib/addon-web-links.js /app/static/addon-web-links.js

COPY app /app
COPY run.sh /run.sh
RUN chmod a+x /run.sh

EXPOSE 8099
CMD ["/run.sh"]
