#!/bin/bash

export NODE_ENV=production

eas build --platform android --profile production --local

# eas build --platform android --profile development --local
# eas build --platform android --profile production --local
