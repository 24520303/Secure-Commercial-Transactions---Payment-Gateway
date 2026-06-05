FROM httpd:2.4-alpine

# Override httpd.conf (bật SSL + headers module, include vhost)
COPY conf/httpd.conf /usr/local/apache2/conf/httpd.conf

# Copy VirtualHost config
COPY conf/site.conf /usr/local/apache2/conf/extra/sctapg-vhost.conf

EXPOSE 80 443