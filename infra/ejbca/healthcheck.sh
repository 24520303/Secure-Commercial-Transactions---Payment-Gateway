#!/bin/sh
curl -sk https://localhost:8443/ejbca/publicweb/healthcheck/ejbcahealth | grep -q "ALLOK" || exit 1