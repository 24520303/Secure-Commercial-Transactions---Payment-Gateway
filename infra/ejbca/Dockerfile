FROM keyfactor/ejbca-ce:latest

COPY healthcheck.sh /usr/local/bin/healthcheck.sh
RUN chmod +x /usr/local/bin/healthcheck.sh || true

EXPOSE 9000 8443