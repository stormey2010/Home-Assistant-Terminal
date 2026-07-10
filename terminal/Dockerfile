FROM alpine:3.22

ARG BUILD_ARCH
ARG BUILD_VERSION
ARG TARGETARCH
ARG CLI_VERSION=5.2.0

LABEL \
    io.hass.name="Terminal" \
    io.hass.description="A simple terminal for Home Assistant." \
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

COPY app /app
COPY run.sh /run.sh
RUN chmod a+x /run.sh

EXPOSE 8099
CMD ["/run.sh"]
