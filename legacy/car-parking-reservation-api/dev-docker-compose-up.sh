#!/bin/bash

cd ../
docker compose -f 'deployments/dev/docker-compose.yml' up -d --build
