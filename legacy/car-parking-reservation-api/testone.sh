#!/bin/sh

TEST_FILE=$1

clear && pytest -v -rP -vv -x $TEST_FILE

