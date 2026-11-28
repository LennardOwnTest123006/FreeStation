#!/bin/bash
# Stille am Anfang/Ende entfernen, lange Pausen innen kürzen
for f in "$@"; do b=$(basename $f); ffmpeg -v error -y -i $f -af "silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_duration=0.28:stop_threshold=-42dB:stop_silence=0.16,areverse,silenceremove=start_periods=1:start_threshold=-42dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=7" vo_t/$b; echo $b $(ffprobe -v error -show_entries format=duration -of csv=p=0 vo_t/$b); done
