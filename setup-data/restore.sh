#!/bin/bash
# Run by the mongo image on the first start only.
if [ -f /docker-entrypoint-initdb.d/apar.archive.gz ]; then
  mongorestore --quiet --gzip --archive=/docker-entrypoint-initdb.d/apar.archive.gz
fi
