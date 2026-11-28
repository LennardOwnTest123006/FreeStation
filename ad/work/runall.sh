#!/bin/bash
# führt Szenen mit 3 parallelen Arbeitern aus
cd /home/user/FreeStation/ad/work
export NODE_USE_ENV_PROXY=1
run() { for s in "$@"; do xvfb-run -a -s "-screen 0 1920x1080x24" node render.js $s > logs/$s.log 2>&1; done; }
mkdir -p logs
run boot home hero play_vektor play_hop &
run play_snake play_2048 play_prism play_orbit quick store &
run account pc tv setup osk media lang about &
wait
echo ALLE_FERTIG > logs/done.txt
